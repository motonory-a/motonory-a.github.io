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
 const ok=labels.filter(d=>['Rin','2'].includes(view.table('Rin '+d,1))).length;
 const retained=names.filter(n=>view.table(n,1)===n).length;
 console.log(file.split('/').pop(),ok+'/'+labels.length,retained+'/'+names.length);
 if(ok!==labels.length||retained!==names.length)failed++;
 for(const name of ['Blue','1卓','Rin '+labels[0]]){
   assert.equal(view({s:[['A',[]],[name,['Kai']]]}).s[1][0],view.table(name,1));
 }
}
if(failed)process.exitCode=1;
