// Pass the local, reviewed ishikano-app checkout. Never ship the judge or send text.
import {readFileSync} from "node:fs";
import {pathToFileURL} from "node:url";
import assert from "node:assert/strict";
const app=process.argv[2];
if(!app)throw Error("Specify ishikano-app checkout");
const {checkWritten,checkReply}=await import(pathToFileURL(app+'/server/src/judge.js'));
const {supportUrl}=await import(pathToFileURL(app+'/app/src/safetyRules.js'));
const html=readFileSync(new URL("../../ishikare/index.html",import.meta.url),"utf8");
const people=JSON.parse(html.split('const samples = ')[1].split(';\nconst byNumber')[0]);
assert.equal(people.length,369);
const ts=readFileSync(app+'/app/src/age.ts','utf8');
const logic=ts.slice(ts.indexOf('export const MINIMUM_AGE'),ts.indexOf('export function birthDecades'))+ts.slice(ts.indexOf('export const daysIn'));
const js=logic.split('\n').filter(line=>!line.startsWith("export type")).join('\n')
 .replaceAll("export ","").replaceAll(": number","").replaceAll(": Birth","").replaceAll(": AgeStep","").replaceAll("year!","year");
assert(html.includes(js.trim()),"ageStep must match current app/src/age.ts");
assert(html.includes('href="'+supportUrl+'"'));
const bad=[];
let checks=0;
for(const p of people){
 assert(p.age>=20);
 for(const s of [p.tone,...p.lines.flat()]){
  if(!checkWritten(s).ok || !checkReply(s).ok)bad.push([p.n,s]);
  checks++;
 }
}
assert.deepEqual(bad,[]);
console.log("PASS",checks,"texts and ageStep");
