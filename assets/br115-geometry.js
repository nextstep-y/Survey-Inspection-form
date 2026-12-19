// Phase 1: independent deck-level review. Never write to survey or setting-out data.
(() => {
  const launch = document.getElementById('gc-open');
  const key = 'inspection.br115.geometry.v1';
  const source = '2026-12-15-PHB-Dwg-102-103-PreA.pdf';
  const joints = [...window.BR115_BOTTOM_DATA,
    {name:'PS70',ch:77790,tor:119.370},{name:'PS71',ch:77880,tor:120.090}]
    .sort((a,b)=>(a.ch??Infinity)-(b.ch??Infinity));
  const joint = name => joints.find(j=>j.name===name);
  const deck = j => Number.isFinite(j.tor) ? Math.round((j.tor-.650)*1e6)/1e6 : null;
  // PHB pp.1–2 CTRL PTCL. Preserve printed mm and ELCHK independently.
  const refs = [];
  function series(id, names, el1, stages) {
    const tasks=['Cast pier table','Stress T1–T3','Cast pair 1','Stress T4–T5','Cast pair 2','Stress T6–T7'];
    stages.forEach(([step,mm,el],i)=>{
      const start=(names.length-mm.length)/2;
      refs.push({title:step+' · '+id+' · '+tasks[i],source:source+' p.'+(id==='PS70'?1:2),
        rows:mm.map((v,k)=>({name:names[start+k],base:el1[start+k],mm:v,check:el[k]}))});
    });
  }
  series('PS70',['70S2','70S1','P2S','PS70','P2N','70N1','70N2'],
    [118.558,118.611,118.665,118.720,118.760,118.799,118.838],[
    [201,[10,11,12],[118.675,118.731,118.772]],
    [202,[10,11,12],[118.675,118.731,118.772]],
    [210,[8,9,10,12,13],[118.619,118.674,118.730,118.772,118.812]],
    [211,[8,9,10,12,13],[118.619,118.674,118.730,118.772,118.812]],
    [220,[5,7,9,10,11,12,12],[118.563,118.619,118.674,118.730,118.771,118.811,118.850]],
    [221,[6,8,9,9,11,13,13],[118.564,118.619,118.674,118.729,118.771,118.812,118.851]]
  ]);
  series('PS71',['71S2','71S1','P3S','PS71','P3N','71N1','71N2'],
    [119.322,119.361,119.400,119.440,119.445,119.449,119.454],[
    [301,[10,11,13],[119.410,119.451,119.457]],
    [302,[10,11,13],[119.410,119.451,119.457]],
    [310,[8,10,11,12,13],[119.369,119.410,119.451,119.457,119.462]],
    [311,[9,10,10,12,13],[119.370,119.410,119.450,119.456,119.462]],
    [320,[5,8,9,10,11,12,12],[119.327,119.369,119.409,119.450,119.456,119.461,119.466]],
    [321,[6,8,9,10,11,13,13],[119.328,119.369,119.409,119.450,119.456,119.462,119.467]]
  ]);
  const $ = id=>document.getElementById('gc-'+id);
  const esc = s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const fmt = (x,n=1)=>Number.isFinite(x)?x.toFixed(n):'—';
  const ch = x=>Number.isFinite(x)?(x/1000|0)+'+'+(x%1000).toFixed(3).padStart(7,'0'):'Pending';
  const parse = s=>/^[+-]?(?:\d+\.?\d*|\.\d+)$/.test(s.trim()) && Number.isFinite(+s) ? +s : null;
  let custom=[],readOnly=false,active=6;
  try {
    const data=JSON.parse(localStorage.getItem(key)||'[]');
    if(!Array.isArray(data)||data.some(s=>typeof s.title!=='string'||typeof s.source!=='string'||!Array.isArray(s.rows)||s.rows.some(r=>!joint(r.name)||typeof r.d!=='string'||typeof r.c!=='string'))) throw Error();
    custom=data;
  } catch {readOnly=true;}
  const stage=()=>refs.concat(custom)[active];
  const draft=()=>active<refs.length;
  function message(msg,error=false){
    $('state').textContent=msg;
    $('state').className=error?'error':'';
  }
  function save(){
    try{
      if(readOnly)throw Error();
      localStorage.setItem(key,JSON.stringify(custom));
      message('Saved locally · '+custom.length+' custom stages');
    } catch {message('Local storage unavailable. Export CSV before closing.',true);}
  }
  function rows(){
    return stage().rows.map(r=>{
      const j=joint(r.name),z=deck(j);
      if(draft())return {...r,ch:j.ch,z,line:Math.round((r.check-r.base)*1000),delta:Math.round((r.base-z)*1000000)/1000};
      const d=parse(r.d),c=parse(r.c),line=d===null||c===null||invalid(r.d)||invalid(r.c)?null:d+c;
      return {...r,ch:j.ch,z,line,check:line===null||z===null?null:z+line/1000};
    });
  }
  function plot(data){
    const valid=data.filter(r=>Number.isFinite(r.line)&&r.ch!=null);
    if(!valid.length){$('graph').textContent='Enter both values at a joint with known chainage to plot the control line.';return;}
    const lo=valid[0].ch,hi=valid.at(-1).ch;
    const limit=Math.max(1,Math.ceil(Math.max(...valid.map(r=>Math.abs(r.line)))/2)*2);
    const x=r=>hi===lo?496:65+860*(r.ch-lo)/(hi-lo),y=v=>105-v/limit*75;
    let svg='<svg viewBox="0 0 980 217" role="img" aria-label="Control line in millimetres along chainage"><text x="12" y="15">mm</text>';
    for(const f of [-1,-.5,0,.5,1]){
      const h=y(f*limit);
      svg+='<path d="M53 '+h+'H950" stroke="'+(f?'#dbe5eb':'#698092')+'"/><text x="45" y="'+(h+4)+'" text-anchor="end">'+f*limit+'</text>';
    }
    let prev=null,last=-100;
    for(const r of data){
      if(r.ch==null||!Number.isFinite(r.line)){prev=null;continue;}
      const a=x(r),b=y(r.line);
      if(prev)svg+='<path d="M'+prev+' L'+a+' '+b+'" stroke="#087c76" stroke-width="2.5"/>';
      prev=a+' '+b;
      svg+='<circle cx="'+a+'" cy="'+b+'" r="5" fill="'+(r.delta?'#ba500d':'#087c76')+'"><title>'+esc(r.name)+' · '+ch(r.ch)+' · '+fmt(r.line)+' mm</title></circle>';
      if(a-last>73){
        svg+='<text x="'+a+'" y="'+(b-10)+'" text-anchor="middle">'+fmt(r.line)+'</text><text x="'+a+'" y="204" text-anchor="middle">'+esc(r.name)+'</text>';
        last=a;
      }
    }
    $('graph').innerHTML=svg+'</svg>';
  }
  function refresh(){
    const data=rows();
    if(!draft()) data.forEach((r,i)=>{
      const cells=$('body').rows[i].cells;
      cells[5].textContent=fmt(r.line,2);
      cells[6].textContent=fmt(r.check,5);
    });
    if(!draft())$('body').querySelectorAll('input').forEach(el=>el.setCustomValidity(invalid(el.value)?'Invalid mm value':''));
    $('count').textContent=data.filter(r=>r.check!=null).length+' / '+data.length+' levels';
    plot(data);
  }
  function render(){
    const ref=draft(),s=stage();
    $('stage').innerHTML=refs.concat(custom).map((a,i)=>'<option value="'+i+'">'+(i<refs.length?'PHB · ':'Local · ')+esc(a.title)+'</option>').join('');
    $('stage').value=active;
    $('manual').hidden=ref;
    $('meta').textContent=ref?s.source+' · CTRL PTCL · Draft · provisional joint mapping':'IFC deck = TOR − 0.650 m · '+s.source;
    $('note').textContent=ref?'PHB reference only. Control line = (ELCHK − EL1) × 1000. Orange points flag a base-level difference. Highlighted printed mm differ from the derived line. No extra camber added.':'Review only. Control line = signed stage deflection + independent camber. Up is positive. Enter 0 explicitly. Leave missing values blank. Do not use combined offsets or add form deflection twice.';
    $('head').innerHTML='<tr>'+['Joint','CH','IFC deck m',...(ref?['EL1 m','EL1 − IFC mm','PHB mm','Line mm','ELCHK m']:['Deflection mm','Camber mm','Line mm','Review RL m'])].map(t=>'<th>'+t+'</th>').join('')+'</tr>';
    $('body').innerHTML=rows().map((r,i)=>{
      const input=k=>'<td><input aria-label="'+esc(r.name)+' '+(k==='d'?'deflection':'camber')+'" data-i="'+i+'" data-k="'+k+'" value="'+esc(r[k])+'" placeholder="—"></td>';
      return '<tr><td>'+esc(r.name)+'</td><td>'+ch(r.ch)+'</td><td>'+fmt(r.z,5)+'</td>'+
        (ref?'<td>'+fmt(r.base,3)+'</td><td class="'+(r.delta?'warn':'')+'">'+fmt(r.delta)+'</td><td class="'+(r.mm!==r.line?'warn':'')+'">'+r.mm+'</td>':input('d')+input('c'))+
        '<td class="em">'+fmt(r.line)+'</td><td>'+fmt(r.check,3)+'</td></tr>';
    }).join('');
    $('paste').value='';
    $('body').parentElement.parentElement.scrollTop=0;
    refresh();
    message(ref?'Read only · draft':readOnly?'Local storage unavailable':'Local stage',readOnly&&!ref);
  }
  const dialog=document.createElement('dialog');
  dialog.id='gc';
  dialog.className='no-print';
  dialog.setAttribute('aria-label','BR115 Geometry Control');
  dialog.innerHTML=`
    <header><strong>BR115 Geometry Control</strong><button type="button" id="gc-close">Close ×</button></header>
    <div class="pad">
      <div class="tools"><label class="flex">Construction Stage Deflection<select id="gc-stage"></select></label>
      <button id="gc-new">+ New stage</button><button id="gc-export" class="primary">Export CSV</button></div>
      <div class="tools" id="gc-create" hidden>
        <label>Stage ID / activity<input id="gc-name" maxlength="80" placeholder="Stage name"></label>
        <label class="flex">Source / revision<input id="gc-source" maxlength="180" placeholder="Model or calculation reference"></label>
        <label>Deck joints<select id="gc-scope"><option>All BR115 joints</option><option>Selected in Inspection</option></select></label>
        <button id="gc-add" class="primary">Create</button>
      </div>
      <small id="gc-meta"></small>
      <div class="note" id="gc-note"></div>
      <div id="gc-manual" hidden>
        <details><summary>Paste from Excel · Joint, Deflection (mm), Camber (mm)</summary>
        <small>Three tab-separated columns without headers. Matching rows are replaced, including blanks. Other rows stay unchanged. Use the exact joint names below or 71N-1 for 71N1.</small>
        <textarea id="gc-paste" rows="4" aria-label="Paste joint data"></textarea>
        <button id="gc-apply">Apply rows</button></details>
      </div>
      <div class="tools"><strong id="gc-count"></strong><span id="gc-state" role="status"></span></div>
      <div class="sheet"><strong>Control Line · mm</strong><div class="scroll" id="gc-graph"></div></div>
      <div class="scroll"><table><thead id="gc-head"></thead><tbody id="gc-body"></tbody></table></div>
      <small>Deck centreline only · Review RL = IFC deck + Line / 1000. PHB stages show published ELCHK instead. No changes to Inspection targets or approvals. Local stages are stored in this browser only.</small>
    </div>`;
  document.body.append(dialog);
  launch.onclick=()=>{render();dialog.showModal();};
  $('close').onclick=()=>dialog.close();
  $('stage').onchange=e=>{active=Number(e.target.value);render();};
  $('new').onclick=()=>{$('create').hidden=!$('create').hidden;if(!$('create').hidden)$('name').focus();};
  $('add').onclick=()=>{
    const title=$('name').value.trim(),source=$('source').value.trim();
    if(!title||!source)return message('Enter stage and source / revision.',true);
    if(custom.some(s=>s.title.toLowerCase()===title.toLowerCase()))return message('Use a unique stage name.',true);
    const selected=new Set([...document.querySelectorAll('#br115-work-group [data-joint]:checked')].map(e=>e.dataset.joint));
    const rows=joints.filter(j=>!$('scope').selectedIndex||selected.has(j.name)).map(j=>({name:j.name,d:'',c:''}));
    if(!rows.length)return message('Select joints in Inspection first.',true);
    custom.push({title,source,rows});
    active=refs.length+custom.length-1;
    $('create').hidden=true;
    $('name').value=$('source').value='';
    render();save();
  };
  const invalid=v=>v.trim()!==''&&(parse(v)===null||Math.abs(+v)>1e6);
  $('body').oninput=e=>{
    if(draft())return;
    const {i,k}=e.target.dataset;
    stage().rows[i][k]=e.target.value;
    refresh();save();
    if($('body').querySelector('input:invalid'))message('Invalid number. Use signed decimal mm.',true);
  };
  $('apply').onclick=()=>{
    const changes=new Map();
    const lines=$('paste').value.split(/\r?\n/).filter(v=>v.trim());
    if(!lines.length)return message('Paste rows first.',true);
    for(const [i,str] of lines.entries()){
      const cols=str.split('\t').map(v=>v.trim());
      const name=cols[0].toUpperCase().replace(/^(7[01][NS])-(\d+)$/,'$1$2');
      const r=stage().rows.find(r=>r.name===name);
      if(cols.length!==3||!r||changes.has(r)||cols.slice(1).some(invalid))return message('Row '+(i+1)+' invalid, duplicate or outside stage. No rows applied.',true);
      changes.set(r,{d:cols[1],c:cols[2]});
    }
    changes.forEach((v,r)=>Object.assign(r,v));
    render();save();
  };
  $('export').onclick=()=>{
    const ref=draft(),s=stage();
    const data=rows();
    if(!ref&&data.some(r=>invalid(r.d)||invalid(r.c)))return message('Correct invalid numeric entries before export.',true);
    const body=[['Stage','Source','Status','Joint','CH_m','IFC_deck_m','PHB_EL1_m','EL1_minus_IFC_mm','PHB_printed_mm','Deflection_mm','Camber_mm','Line_mm',ref?'PHB_ELCHK_m':'Review_RL_m'],
      ...data.map(r=>[s.title,s.source,ref?'PHB draft - provisional mapping':'Local review',r.name,r.ch,r.z,r.base,r.delta,r.mm,ref?null:parse(r.d),ref?null:parse(r.c),r.line,r.check==null?null:fmt(r.check,6)])];
    const quote=x=>'"'+String(x??'').replace(/"/g,'""')+'"';
    const csv=body.map(row=>row.map(x=>quote(typeof x==='string'&&/^[=+@-]/.test(x)?"'"+x:x)).join(',')).join('\r\n');
    const a=document.createElement('a');
    a.download='BR115-Review-'+s.title.replace(/[^a-z0-9_-]+/gi,'_')+'.csv';
    a.href=URL.createObjectURL(new Blob(['\uFEFF',csv],{type:'text/csv;charset=utf-8'}));
    a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
  };
})();
