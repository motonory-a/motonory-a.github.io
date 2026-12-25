// Check the same guest table projection in every producer and reader.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const {report50,extra,keep}=require('./birthday_cases.json');
const labels=[...report50,...extra,'2025-10-24','2026.2.3','令和7年11月4日','7-22','5.3'];
const names=[...keep,'A卓','１卓','Table 101','第3卓','Blue','Z21卓'];
const files=['index.html','find-en.html'].map(f=>__dirname+'/../'+f).concat(process.argv.slice(2));
let failed=0;
for(const file of files){
 const raw=fs.readFileSync(file,'utf8');
 const html=file.endsWith('.js')?JSON.parse(raw.split('export default ')[1].trim().slice(0,-1)):raw;
 const code=html.split('// share-guard:start')[1].split('// share-guard:end')[0];
 const view=vm.runInNewContext(code+';shareView');
 const second=name=>view.tables(['A',name])[1];
 const ok=labels.filter(d=>['Rin','2'].includes(second('Rin '+d))).length;
 for(const n of keep)assert.equal(view.person(n),n);
 // Surnames are preserved for people. A table never gets that exemption.
 const expected=new Map([['四月一日 太郎','太郎'],['八月一日 花','花']]);
 const retained=names.filter(n=>second(n)===(expected.get(n)??n)).length;
 console.log(file.split('/').pop(),ok+'/'+labels.length,retained+'/'+names.length);
 const cases=[
   ['四月一日卓','八月一日卓','103','4','Table 85','二月三日卓','十月五日卓','青空'],
   ['103','1','八月一日卓','四月一日卓','第3卓','青空'],
   ['103','１','Table 2','第3卓','４卓','青空','青空','四月一日卓'],
   ['青空 四月一日','青空','Table 85','８５卓','1',null,''],
   Array(1000).fill('四月一日卓'),
 ];
 const legacy=vm.runInNewContext(code.replace('try{return full()}', 'try{return plain}')+';shareView');
 for(const project of [view,legacy])for(const raw of cases){
   const rows=raw.map((n,i)=>[n,i?[String.fromCharCode(65+i%26)]:[]]);
   const before=JSON.stringify(rows);
   const data=project({s:rows}),out=data.s.map(r=>r[0]);
   assert.equal(JSON.stringify(rows),before);
   assert.equal(JSON.stringify(project(data)),JSON.stringify(data));
   assert.equal(new Set(out.map(n=>n.normalize('NFKC'))).size,raw.length);
   assert(!out.some(n=>!n||n.includes('月')||n==='卓'||n==='103'));
   for(const label of ['Table 85','青空','1','１','4','第3卓'])
     if(raw.includes(label))assert.equal(out[raw.indexOf(label)],label);
   if(raw===cases[2])assert.equal(out[0],'5');
 }
 if(ok!==labels.length||retained!==names.length)failed++;
 for(const name of ['Blue','1卓','Rin '+labels[0]]){
   assert.equal(view({s:[['A',[]],[name,['Kai']]]}).s[1][0],second(name));
 }
}
if(failed)process.exitCode=1;
