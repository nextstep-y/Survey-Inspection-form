const {app,BrowserWindow}=require('electron'),assert=require('assert/strict'),fs=require('fs'),path=require('path');
app.whenReady().then(async()=>{try{
 const w=new BrowserWindow({show:false,width:1500,height:1100});
 w.webContents.session.webRequest.onBeforeRequest({urls:['https://*/*','http://*/*']},(_,cb)=>cb({cancel:true}));
 await w.loadFile(path.resolve(__dirname,'../index.html'));
 await w.webContents.executeJavaScript(`document.getElementById('structure-type').value='br115';onStructureTypeChange();document.getElementById('br115-attach-drawings').checked=false;document.getElementById('br115-attach-drawings').dispatchEvent(new Event('change'));`);
 for(const mode of ['2d','3d']){
  const result=await w.webContents.executeJavaScript(`(async()=>{
   setCanvasViewMode('${mode}');const snapshot=document.getElementById('pile-canvas').toDataURL('image/png');
   window.print=()=>{};window.alert=m=>{throw Error(m)};await printDoc();await new Promise(r=>setTimeout(r,100));
   const pages=[...document.querySelectorAll('.selected-view-print-page')];
   return {pages:pages.length,same:pages[0]?.querySelector('img').src===snapshot,caption:pages[0]?.textContent,mode:document.querySelector('.selected-view-print-attachment')?.dataset.viewMode};
  })()`);
  assert.equal(result.pages,1);assert.equal(result.same,true);assert.equal(result.mode,mode.toUpperCase());
  fs.writeFileSync('/tmp/br115-selected-view-'+mode+'.pdf',await w.webContents.printToPDF({landscape:true,printBackground:true,preferCSSPageSize:true}));
  console.log('PASS frozen selected view',mode,result);
  await new Promise(r=>setTimeout(r,2300));
  assert.equal(await w.webContents.executeJavaScript(`document.querySelectorAll('.selected-view-print-attachment').length`),0);
 }
 const repeated=await w.webContents.executeJavaScript(`(async()=>{const a=await SelectedViewPrint.prepare('BR115','test','3d');document.body.append(a);const b=await SelectedViewPrint.prepare('BR115','test','2d');document.body.append(b);const n=document.querySelectorAll('.selected-view-print-page').length;dispatchEvent(new Event('afterprint'));return {n,left:document.querySelectorAll('.selected-view-print-page').length};})()`);
 assert.deepEqual(repeated,{n:1,left:0});console.log('PASS repeat print and afterprint cleanup');app.exit(0);
 }catch(e){console.error(e);app.exit(1);}});
