// Freeze the chosen view before print layout redraws or drawing downloads.
window.SelectedViewPrint=(()=>{
 const style=document.createElement('style');style.textContent=`
 .selected-view-print-attachment {display:none;}
 @media print {
  @page selectedView {size:A4 landscape;margin:8mm;}
  .selected-view-print-attachment {display:block!important;page:selectedView;break-before:page!important;page-break-before:always!important;}
  .selected-view-print-page {page:selectedView;break-before:page!important;page-break-before:always!important;break-inside:avoid!important;page-break-inside:avoid!important;display:block!important;position:relative;width:100%;height:190mm;box-sizing:border-box;margin:0;padding:0;}
  .selected-view-print-caption {position:absolute;top:0;left:0;width:100%;font:10pt Arial;color:#111;height:10mm;overflow:hidden;}
  .selected-view-print-page img {position:absolute;top:10mm;left:0;display:block!important;width:100%!important;height:178mm!important;object-fit:contain!important;flex:none;margin:0;padding:0;border:0;}
 }
 `;document.head.append(style);
 const clear=()=>document.querySelectorAll('.selected-view-print-attachment').forEach(e=>e.remove());
 window.addEventListener('afterprint',clear);
 async function prepare(pier,work,mode){
  clear();if(!pier)return null;
  const canvas=document.getElementById('pile-canvas');
  if(!canvas?.width||!canvas.height)throw Error('Selected view is unavailable. Please reload.');
  const image=new Image();image.src=canvas.toDataURL('image/png');
  const view=mode==='3d'?'3D':'2D';image.alt=pier+' | '+work+' | '+view+' selected view';
  await image.decode();
  const section=document.createElement('section');section.className='selected-view-print-attachment';section.dataset.viewMode=view;
  const page=document.createElement('div');page.className='selected-view-print-page';
  const caption=document.createElement('div');caption.className='selected-view-print-caption';caption.textContent=image.alt;
  page.append(caption,image);section.append(page);return section;
 }
 return {prepare,clear};
})();
