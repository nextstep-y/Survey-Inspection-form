const {app,BrowserWindow}=require('electron'),assert=require('assert/strict'),fs=require('fs');
const coordinates={P1:[456071.718,1674588.176],P2:[456069.852,1674592.271],P3:[456067.987,1674596.367],P4:[456075.813,1674590.041],P5:[456073.948,1674594.137],P6:[456072.083,1674598.232],A:[456071.048,1674586.388],B:[456066.199,1674597.036],C:[456072.752,1674600.020],D:[456077.601,1674589.372]};
app.whenReady().then(async()=>{const w=new BrowserWindow({show:false,width:1500,height:1050,webPreferences:{sandbox:true,partition:'p1012-revc-'+Date.now()}});try{
w.webContents.session.webRequest.onBeforeRequest({urls:['https://*/*','http://*/*']},(_d,cb)=>cb({cancel:true}));await w.loadFile(require('path').resolve(__dirname,'../index.html'));
let coordinateChecks=0;
for(const work of ['Bored Pile','Pile Deviate','Blinding Concrete','Pile cap','Pier Column (1st-Lift)','Pier Column (2nd Lift)','Pier Head','Bearing Plinths','Elastomeric']){
const r=await w.webContents.executeJavaScript(`(()=>{document.getElementById('element').value='${work}';onPierSelect('P-1012');return {p:currentPier,ps:currentArray,rows:[...document.querySelectorAll('#survey-body tr')].map(r=>({n:r.dataset.dn,e:r.dataset.de,z:r.dataset.ez})),drawing:document.getElementById('dwg-display').textContent,note:document.getElementById('bearing-footprint-audit').textContent}})()`);
assert.equal(r.p.rev,'C');assert.equal(r.p.topPier,98.147);assert.equal(r.p.topCap,88.821);assert.equal(r.p.cutoff,86.396);assert.equal(r.p.founding,72.896);assert.ok(r.ps.length);
for(let i=0;i<r.ps.length;i++){const p=r.ps[i],expected=coordinates[p.label];if(expected&&['Bored Pile','Pile Deviate','Pile cap','Blinding Concrete'].includes(work)){
assert.ok(Math.abs(+r.rows[i].e-expected[0])===0,work+' '+p.label+' E');assert.ok(Math.abs(+r.rows[i].n-expected[1])===0,work+' '+p.label+' N');coordinateChecks++;
}}
if(['Bored Pile','Pile Deviate'].includes(work))assert.equal(r.ps.length,6);
if(work==='Blinding Concrete'){assert.ok(r.rows.every(q=>!q.z));assert.ok(r.note.includes('BLINDING ELEVATION NOT VERIFIED'));}
if(['Bored Pile','Pile Deviate','Pile cap','Blinding Concrete'].includes(work))assert.ok(r.drawing.includes('021470 / Rev.C'));
if(['Pier Head','Bearing Plinths'].includes(work))assert.ok(!r.drawing.includes('021470'));
const csv=await w.webContents.executeJavaScript(`(async()=>{let b;const old=URL.createObjectURL,click=HTMLAnchorElement.prototype.click;URL.createObjectURL=x=>{b=x;return 'blob:qa'};HTMLAnchorElement.prototype.click=function(){};try{exportDesign('csv');return await b.text()}finally{URL.createObjectURL=old;HTMLAnchorElement.prototype.click=click}})()`);
csv.split('\n').forEach((s,i)=>{const q=s.split(',');assert.equal(q[0],r.ps[i].label);if(work==='Blinding Concrete')assert.equal(q[3],'');const xy=coordinates[q[0]];
if(xy&&['Bored Pile','Pile Deviate','Pile cap','Blinding Concrete'].includes(work)){
 assert.equal(q[1],xy[0].toFixed(3));assert.equal(q[2],xy[1].toFixed(3));
}else{
 // Table stores four decimal places, CSV rounds the original number to three.
 assert.ok(Math.abs(+q[1]-r.rows[i].e)<=.000551);assert.ok(Math.abs(+q[2]-r.rows[i].n)<=.000551);
}});
await w.webContents.executeJavaScript(`setCanvasViewMode('2d');void 0;`);
if(['Bored Pile','Pile cap'].includes(work))fs.writeFileSync('/tmp/p1012-'+work.replaceAll(' ','-')+'-2d.png',Buffer.from((await w.webContents.executeJavaScript(`document.getElementById('pile-canvas').toDataURL()`)).split(',')[1],'base64'));
if(['Pile cap','Pier Column (1st-Lift)','Pier Head','Bearing Plinths','Elastomeric'].includes(work)){
await w.webContents.executeJavaScript(`setCanvasViewMode('3d');void 0;`);for(let i=0;i<100;i++){if(await w.webContents.executeJavaScript(`document.getElementById('pile-canvas').dataset.modelSource==='Blender'`))break;await new Promise(r=>setTimeout(r,100));}
assert.equal(await w.webContents.executeJavaScript(`document.getElementById('pile-canvas').dataset.modelSource`),'Blender',work);
if(work==='Pile cap')fs.writeFileSync('/tmp/p1012-cap-3d.png',Buffer.from((await w.webContents.executeJavaScript(`document.getElementById('pile-canvas').toDataURL()`)).split(',')[1],'base64'));
}
console.log('PASS P-1012',work,r.ps.length,'points, table/CSV, reference');
}
assert.equal(coordinateChecks,20);
const locked=await w.webContents.executeJavaScript(`(()=>{applyReferenceRecords({'P-1012':{topPier:999,t:{}}});return PIERS_RAW['P-1012'].topPier})()`);assert.equal(locked,98.147);
console.log(JSON.stringify({works:9,coordinateChecks,printedCoordinateToleranceM:0,staleTopBlocked:true,status:'PASS'}));app.exit(0);
}catch(e){console.error(e);app.exit(1)}});
