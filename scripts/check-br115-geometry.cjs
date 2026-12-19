const {app,BrowserWindow}=require('electron');
const path=require('path'),fs=require('fs'),assert=require('node:assert/strict');
app.whenReady().then(async()=>{
 try{
  const w=new BrowserWindow({show:false,width:1400,height:980,webPreferences:{partition:'geometry-test'}});
  const wc=w.webContents;
  const site='https://nextstep-y.github.io/Survey-Inspection-form/';
  const live=process.env.GC_LIVE==='1';
  wc.session.webRequest.onBeforeRequest({urls:['https://*/*','http://*/*']},(req,cb)=>cb({cancel:!live||!req.url.startsWith(site)||req.method!=='GET'}));
  const run=fn=>wc.executeJavaScript('('+fn.toString()+')()');
  const start=async()=>{
    if(live)await w.loadURL(site);
    else await w.loadFile(path.resolve(__dirname,'../index.html'));
    await run(()=>{
      window.g=id=>document.getElementById('gc-'+id);
      if(g('open').offsetWidth)throw Error('Unexpected launcher outside BR115');
      document.getElementById('structure-type').value='br115';onStructureTypeChange();
      if(!g('open').offsetWidth)throw Error('Launcher hidden');
      g('open').click();
      window.switchStage=i=>{g('stage').selectedIndex=i;g('stage').onchange({target:g('stage')})};
    });
  };
  await start();
  assert.deepEqual(await run(()=>[g('stage').length,...Array.from(g('body').rows[2].cells,c=>c.textContent)]),[12,'P3N','77+885.000','119.48000','119.445','-35.0','13','12.0','119.457']);
  await new Promise(resolve=>setTimeout(resolve,360));
  if(process.env.GC_PREVIEW)fs.writeFileSync(process.env.GC_PREVIEW,(await wc.capturePage()).toPNG());
  await run(async()=>{
    const check=(x,msg)=>{if(!x)throw Error(msg)};
    const initial=JSON.stringify(currentArray);
    for(let i=0;i<12;i++){
      switchStage(i);
      check(g('graph').querySelectorAll('circle').length===[3,3,5,5,7,7][i%6],'stage points');
      check(!g('body').querySelector('input'),'locked');
    }
    g('new').click();g('name').value='test';g('source').value='fixture';g('add').click();
    const paste=v=>{g('paste').value=v;g('apply').click()};
    paste('P3N\t-4\t12\n71N-1\t0\t0\nP3S\t1\t\nESB2\t3\t2');
    const row=n=>[...g('body').rows].find(r=>r.cells[0].textContent===n).cells;
    check(row('P3N')[6].textContent==='119.48800','signed RL');
    check(row('71N1')[5].textContent==='0.00'&&row('P3S')[5].textContent==='—'&&row('ESB2')[6].textContent==='—','blank or pending CH');
    paste('P3N\t3\t1\nP3N\t1\t0');check(row('P3N')[5].textContent==='8.00','duplicate');
    paste('P3N\t3\t1\nunknown\t1\t0');check(row('P3N')[5].textContent==='8.00','unknown');
    const field=row('P3N')[3].firstChild;
    field.value='-4.5';field.dispatchEvent(new Event('input',{bubbles:true}));
    let blob;URL.createObjectURL=b=>{blob=b;return 'blob:mock'};HTMLAnchorElement.prototype.click=()=>{};
    g('export').click();check((await blob.text()).includes('119.487500'),'CSV');
    g('close').click();check(JSON.stringify(currentArray)===initial,'survey isolation');
  });
  await start();
  assert.equal(await run(()=>{switchStage(12);return g('body').innerText.includes('119.48750')}),true);
  w.setContentSize(390,844);
  await new Promise(resolve=>setTimeout(resolve,250));
  await run(()=>{
    switchStage(6);
    const modal=document.getElementById('gc');
    if(modal.scrollWidth>modal.clientWidth+1||modal.getBoundingClientRect().right>innerWidth+1)throw Error('Dialog overflow');
    if(!g('graph').querySelector('svg').clientWidth)throw Error('Missing graph');
    g('close').click();g('open').click();
    g('new').click();g('name').value='selection';g('source').value='test only';g('scope').selectedIndex=1;g('add').click();
    if(g('body').rows.length!==document.querySelectorAll('#br115-work-group [data-joint]:checked').length)throw Error('Joint filter');
  });
  if(process.env.GC_MOBILE)fs.writeFileSync(process.env.GC_MOBILE,(await wc.capturePage()).toPNG());
  console.log(live?site:'Local','PASS 390px and selected joints');
  console.log('PASS BR115 reference, signed controls, import validation, export, persistence, survey isolation');
  app.exit(0);
 }catch(err){console.error(err);app.exit(1)}
});
