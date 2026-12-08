/* Five survey surfaces. Method: MST-ST-000099 Rev.A, PDF 9-14, ITP 23/25/26.
   Geometry: 120001-C, 120002-C and joint-specific segment dimension drawings.
   The supplied method covers PS70/PS71 pier tables, not every cantilever segment. */
window.BR115Surfaces=(()=>{
 const definitions=[
  {key:'bbs',work:'BR115 Bottom of Bottom Slab',label:'Bottom of Bottom Slab',prefix:'B',file:'Bottom_of_Bottom_Slab',step:1,item:'6.2',page:23,formula:'TOR - 0.650 - H',description:'Soffit of bottom slab: CL and outer edges at ±3.000 m.'},
  {key:'tbs',work:'BR115 Top of Bottom Slab',label:'Top of Bottom Slab',prefix:'U',file:'Top_of_Bottom_Slab',step:1,item:'6.2',page:23,formula:'TOR - 0.650 - H + D',description:'Finished flat floor: CL and flat-slab ends before the 150 mm bottom haunch/chamfer. Not the top of a wall starter.'},
  {key:'web',work:'BR115 Top of Web (Wall)',label:'Top of Web (Wall)',prefix:'W',file:'Top_of_Web_Wall',step:2,item:'7.4',page:25,formula:'TOR - 0.650 - Step 2 offset (PS70/PS71: 0.525 m, user-confirmed provisionally)',description:'End of Concrete Step 2: left/right web centre lines only; no CL point over the box void. PS70/PS71 use the user-confirmed provisional offset of 525 mm below top deck, excluding camber. Other segments require their own construction-joint reference.'},
  {key:'bts',work:'BR115 Bottom of Top Slab',label:'Bottom of Top Slab',prefix:'S',file:'Bottom_of_Top_Slab',step:3,item:'8.2',page:26,formula:'CL: TOR - 0.650 - B; outer wing tips: TOR - 0.650 - 0.250',description:'Soffit of top slab: CL and outer wing tips at ±5.150 m. CL and wing-tip levels differ where B is not 250 mm.'},
  {key:'tts',work:'BR115 Top of Top Slab',label:'Top of Top Slab',prefix:'T',file:'Top_of_Top_Slab',step:3,item:'8.2',page:26,formula:'TOR - 0.650',description:'Finished deck surface: CL and outer edges at ±5.150 m.'}
 ];
 // Final Precamber row, supplied 2026-12-4-PHB-Dwg-Draft-forPierTable-4.pdf.
 // Apply once to our Skeleton design RL; final values already include form deflection.
 const precamberSource='2026-12-4-PHB-Dwg-Draft-forPierTable-4.pdf / FINAL PRECAMBER (mm), DRAFT';
 const finalPrecamber=Object.freeze({P2S:13,P2N:16,P3S:14,P3N:16,
  '70S8':-5,'70S7':-5,'70S6':-4,'70S5':-2,'70S4':0,'70S3':3,'70S2':6,'70S1':8,
  '70N1':13,'70N2':13,'70N3':12,'70N4':12,'70N5':11,'70N6':10,'70N7':10,'70N8':9,
  '71S8':-7,'71S7':-6,'71S6':-5,'71S5':-3,'71S4':0,'71S3':3,'71S2':6,'71S1':9,
  '71N1':13,'71N2':13,'71N3':12,'71N4':12,'71N5':11,'71N6':11,'71N7':11,'71N8':12});
 function precamber(section){
  if(Object.hasOwn(finalPrecamber,section.name))return {mm:finalPrecamber[section.name],interpolated:false};
  // Only verified pier-table bounds; do not extrapolate to unconfirmed end joints.
  for(const [ch,left,centre,right] of [[77790,13,14,16],[77880,14,15,16]]){
   if(Number.isFinite(section.ch)&&Math.abs(section.ch-ch)<=5){const x=section.ch-ch;return {mm:x<0?centre+(centre-left)*x/5:centre+(right-centre)*x/5,interpolated:x!==0};}
  }
  return null;
 }
 const aliases={'BR115 Bottom Slab':'bbs','BR115 Top of Slab':'tts'};
 let wallTargets={};try{wallTargets=JSON.parse(localStorage.getItem('br115-step2-targets')||'{}');}catch(_){}
 const definition=work=>definitions.find(d=>d.work===work||d.key===aliases[work]);
 const current=()=>definition(document.getElementById('element')?.value)||definitions[0];
 const isPierTable=name=>/^(PS70[SN]|PS71[SN]|P[23][SN]|P109[23] [+-]2\.5)$/.test(name);
 function methodInfo(sections){
  const mode=current(),names=(sections||[]).map(s=>s.name),table=names.some(isPierTable),outside=names.some(n=>!isPierTable(n));
  return {reference:table?'NSCR-ITD-N03-ZWD-MST-ST-000099 Rev.A / Appendix 2 (ITP)':'MST-ST-000099 Rev.A: pier-table scope only',item:table?'Item '+mode.item+(outside?' (pier-table joints only)':''):'— (outside supplied pier-table method scope)',scope:'Concrete Step '+mode.step+'; MST-ST-000099 Rev.A, PDF '+mode.page+' (ITP). Applies to PS70 / PS71 pier tables only.'};
 }
 function wallTarget(name){
  const d=wallTargets[name];
  if(d&&Number.isFinite(d.offset)&&d.offset>=0&&typeof d.ref==='string'&&d.ref.trim())return d;
  return isPierTable(name)?{offset:.525,ref:'User-confirmed provisionally 2026-11-19: 120006-C / 120007-C and formwork web/haunch interface (250+275 mm); excludes camber',provisional:true}:null;
 }
 function setWallTarget(name,offset,ref){if(offset===''&&!ref.trim())delete wallTargets[name];else{const n=Number(offset);if(offset===''||!Number.isFinite(n)||n<0||!ref.trim())throw Error('Enter a non-negative offset and drawing / revision reference.');const section=BR115_BOTTOM_DATA.find(s=>s.name===name);if(!section||n>=section.h)throw Error('The Step 2 interface must be above the bottom of the box girder.');wallTargets[name]={offset:n,ref:ref.trim()};}localStorage.setItem('br115-step2-targets',JSON.stringify(wallTargets));}
 function build(section,mode=current()){
  if(!section.points.length)return {...section,points:[],pending:'Joint chainage is not confirmed.'};
  const c=section.points.find(p=>p.os===0),r=section.points.find(p=>p.os===3),top=section.tor-.650,bottom=top-section.h;
  const dims=window.BR115_SECTION_DATA?.[section.name];const base=c.label.replace(/-C$/,'').replace(/^B/,mode.prefix);
  const at=(side,os,z,reason='')=>({label:base+'-'+side,role:side,os,ch:section.ch,n:c.n+(r.n-c.n)*os/3,e:c.e+(r.e-c.e)*os/3,z,visualZ:mode.key==='web'?top-.525:z,levelStatus:reason||'Nominal design; excludes camber',source:mode.key==='web'?wallTarget(section.name)?.ref||'Step 2 construction-joint dimension pending':'120001-C / 120002-C; '+section.name});
  let points=[],pending='';
  if(mode.key==='bbs')points=section.points.map(p=>({...p,role:p.os<0?'L':p.os>0?'R':'C',ch:section.ch}));
  if(mode.key==='tts')points=[at('L',-5.15,top),at('C',0,top),at('R',5.15,top)];
  if(mode.key==='tbs'){
   if(dims){const os=3-dims.w-.150;points=[at('L',-os,bottom+dims.d),at('C',0,bottom+dims.d),at('R',os,bottom+dims.d)];}
   else{pending='D / W section dimensions are not verified at this extra offset section; only CL plan position is available.';points=[at('C',0,null,pending)];}
  }
  if(mode.key==='bts'){
   points=[at('L',-5.15,top-.250),at('C',0,dims?top-dims.b:null,dims?'':'B thickness not verified at this extra offset section'),at('R',5.15,top-.250)];
   if(!dims)pending='CL soffit RL is pending B thickness; outer wing-tip levels use the 250 mm detail.';
  }
  if(mode.key==='web'){
   const target=wallTarget(section.name);
   if(dims){const os=3-dims.w/2,z=target?top-target.offset:null;points=[at('L',-os,z,target?(target.provisional?'User-confirmed provisional Step 2 interface; excludes camber':'User-entered Step 2 interface; excludes camber'):'Step 2 construction-joint RL pending'),at('R',os,z,target?(target.provisional?'User-confirmed provisional Step 2 interface; excludes camber':'User-entered Step 2 interface; excludes camber'):'Step 2 construction-joint RL pending')];}
   else pending='Web thickness / centre-line offset is not verified at this extra offset section.';
   if(!target)pending+=(pending?' ':'')+'The 525 mm web/haunch dimension is geometry, not a verified Step 2 construction-joint elevation.';
  }
  let warning=['bbs','tbs'].includes(mode.key)?section.warning:'';
  if(mode.key==='tbs'&&/^P2[SN]$/.test(section.name))warning+=(warning?' ':'')+'D: 120002-C schedule = 911 mm; 120006-C Half Section B shows 912 mm. Retain the schedule pending clarification.';
  const correction=precamber(section);
  points=points.map(p=>{const designZ=p.z,known=Number.isFinite(designZ)&&correction;return {...p,designZ,precamberMm:correction?.mm??null,z:known?designZ+correction.mm/1000:null,visualZ:Number.isFinite(p.visualZ)&&correction?p.visualZ+correction.mm/1000:p.visualZ,levelStatus:known?'Skeleton design + Final Precamber'+(correction.interpolated?' (linear interpolation)':''):(p.levelStatus||'')+'; target pending',source:(p.source||'120002-C')+'; '+precamberSource};});
  if(!correction)pending+=(pending?' ':'')+'Final Precamber mapping / CH is not confirmed; compensated RL withheld.';
  return {...section,points,pending,warning,precamberMm:correction?.mm??null,precamberInterpolated:correction?.interpolated??false};
 }
 return{definitions,definition,current,isPierTable,methodInfo,build,wallTarget,setWallTarget,precamber,precamberSource,finalPrecamber};
})();
