const {app,BrowserWindow} = require('electron');
const assert = require('node:assert/strict');
const path = require('node:path');
app.whenReady().then(async () => {
  const w = new BrowserWindow({show:false,width:1500,height:1050,webPreferences:{sandbox:true,partition:'rl-'+Date.now()}});
  const run = s => w.webContents.executeJavaScript(s);
  try {
    w.webContents.session.webRequest.onBeforeRequest({urls:['https://*/*','http://*/*']},(_,cb)=>cb({cancel:true}));
    await w.loadFile(path.resolve(__dirname,'../index.html'));
    for (const [work,z] of [['C1',110.8],['B100 Top',106.3],['B100 Soffit',105.3],['B100 Top',106.3]]) {
      const c1 = work === 'C1';
      const mode = c1 ? 'clark-sigcom' : 'clark-station';
      const result = await run(`(async()=>{
        const el=id=>document.getElementById(id);
        if(currentStructureType()!=='${mode}'){el('structure-type').value='${mode}';onStructureTypeChange()}
        el('element').value='${work}';onWorkChange();
        if(${c1}) onPierSelect('X01-X06 / Y01-Y05');
        const rows=[...document.querySelectorAll('#survey-body tr')].map(r=>[+r.dataset.de,+r.dataset.dn,+r.dataset.ez]);
        const info=el('pier-info-grid').textContent.replace(/\\s+/g,' ').trim();
        const source=${c1} ? SIGCOM_C1_COLUMNS.flatMap(c=>c.corners) : CLARK_BEAM_POINTS;
        let blob;
        const old=URL.createObjectURL,click=HTMLAnchorElement.prototype.click;
        URL.createObjectURL=b=>{blob=b;return 'blob:qa'};
        HTMLAnchorElement.prototype.click=function(){};
        try{
          exportDesign('csv');
          return {info,rows,source,pts:currentArray,dwg:el('dwg-display').textContent,csv:await blob?.text()};
        } finally {URL.createObjectURL=old;HTMLAnchorElement.prototype.click=click}
      })()`);
      const {info,rows,source,pts,dwg,csv}=result;
      console.log(work,rows.length,pts.length,dwg,info.slice(0,220));
      assert.equal(rows.length,c1?108:16);
      assert.equal(pts.length,rows.length);
      assert.ok(info.includes(z.toFixed(3)));
      assert.ok(info.includes(c1?'Line of Beam':work));
      assert.ok(dwg.includes(c1?'008167 / Rev.B':'006041-B'));
      const lines=csv.trim().split(/\r?\n/);
      assert.equal(lines.length,rows.length);
      assert.equal(new Set(pts.map(p=>p.label)).size,rows.length);
      pts.forEach((p,i)=>{
        const q=source.find(a=>a.label===p.label);
        assert.deepEqual([p.e,p.n,p.z],[q.e,q.n,z]);
        assert.deepEqual(rows[i],[q.e,q.n,z]);
        assert.equal(lines[i],[p.label,q.e.toFixed(3),q.n.toFixed(3),z.toFixed(3)].join(','));
      });
      if(!c1) assert.ok(await run("!buildClarkStationGridSelection('X02-X03 / Y02') && !buildClarkStationGridSelection('X01-X02 / Y01')"));
    }
    console.log('PASS Clark levels, grid, drawing, E/N, table and CSV');
    app.exit(0);
  } catch(e){console.error(e);app.exit(1)}
});
