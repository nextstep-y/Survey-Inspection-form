const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
const ctx={window:{},localStorage:{getItem:()=>null},document:{getElementById:()=>null}};vm.createContext(ctx);
for(const f of ['br115-bottom-data.js','br115-section-data.js','br115-surfaces.js'])vm.runInContext(fs.readFileSync('assets/'+f,'utf8'),ctx);
const api=ctx.window.BR115Surfaces,data=ctx.window.BR115_BOTTOM_DATA;
const eq=(a,b)=>assert.ok(Math.abs(a-b)<1e-9,`${a} != ${b}`);
for(const [name,mm] of [['P1092 -2.5',13.5],['P1092 +2.5',15],['P1093 -2.5',14.5],['P1093 +2.5',15.5],['P2S',13],['P2N',16],['P3S',14],['P3N',16],['70S8',-5]]){
 const section=data.find(s=>s.name===name);assert.ok(section,name);eq(api.precamber(section).mm,mm);
 for(const mode of api.definitions){const result=api.build(section,mode);for(const p of result.points){if(Number.isFinite(p.designZ))eq(p.z,p.designZ+mm/1000);else assert.equal(p.z,null);}assert.equal(section.points[0].precamberMm,undefined);}
}
for(const name of ['ESA1','ESA2','ESB1','ESB2']){const section=data.find(s=>s.name===name);assert.equal(api.precamber(section),null);assert.ok(api.build(section,api.definitions[0]).points.every(p=>p.z===null));}
const s=data.find(s=>s.name==='P3N'),m=api.definitions.find(x=>x.key==='tts');eq(api.build(s,m).points[0].z,119.496);eq(api.build(s,m).points[0].z,api.build(s,m).points[0].z);
console.log('PASS: five surfaces, signed mm conversion, four +/-2.5 offsets, pier-table controls, no double application, pending end mappings, immutable design inputs.');
