const fs=require('fs'),path=require('path'),vm=require('vm');
const root=path.resolve(__dirname,'..'),c={window:{}};
vm.runInNewContext(fs.readFileSync(path.join(root,'assets/column-drawing-pages.js'),'utf8'),c);
const records=c.window.COLUMN_DRAWING_PAGES.records;
const inventory=JSON.parse(fs.readFileSync(path.join(root,'output/column-drawing-print/inventory.json'),'utf8'));
function levels(text,label){let at=0,values=[];while((at=text.indexOf(label,at))>=0){const chunk=text.slice(at+label.length,at+label.length+500),next=chunk.search(/RL'[ABC]'|PIER HEIGHT/),area=next>0?chunk.slice(0,next):chunk;values.push(...[...area.matchAll(/\b(\d{2,3}\.\d{3})\b/g)].map(m=>Number(m[1])));at+=label.length;}return [...new Set(values)];}
function heights(text){const lines=text.split(/\r?\n/),values=[];for(let i=0;i<lines.length;i++){const labels=[...lines[i].matchAll(/PIER HEIGHT/g)].map(m=>m.index);if(!labels.length)continue;for(const line of lines.slice(i+1,i+8))for(const m of line.matchAll(/(?<![\d.])\d{4,5}(?![\d.])/g)){if(labels.some(x=>Math.abs(x-m.index)<=12))values.push(Number(m[0]));}}return [...new Set(values)].filter(n=>n>0&&n<30000);}
const oldDir=path.join(root,'tmp/pdfs/pier-column-text'),oldFiles=fs.readdirSync(oldDir),parsed=new Map();
const out={},audit=[];
for(const [id,refs]of Object.entries(records)){
 const candidates=[];
 for(const ref of refs){
  // A complete exact-revision elevation sheet supplies all three dimensions.
  // Companion reinforcement sheets do not need to be downloaded to derive its level.
  if(candidates.length)break;
  const files=inventory.filter(f=>!f.issue&&ref.dwg.endsWith(f.code)&&f.rev===ref.rev);
  for(const file of files){const old=oldFiles.find(f=>new RegExp('ST-'+file.code+'-(?:Rev\\.?\\s*)?'+file.rev+'\\.txt$','i').test(f));const p=old?path.join(oldDir,old):path.join(root,'output/column-drawing-print/text',path.basename(file.file,'.pdf')+'.txt');if(!fs.existsSync(p))continue;
   if(!parsed.has(p)){console.log('Read',file.file);const text=fs.readFileSync(p,'utf8');parsed.set(p,{a:levels(text,"RL'A' TOP OF PIER"),b:levels(text,"RL'B' TOP OF PILE CAP"),h:heights(text)});}
   const {a,b,h}=parsed.get(p);
   if(!a.length&&!b.length&&!h.length)continue;
   const row={source:file.file,a,b,h};
   if(a.length===1&&b.length===1&&h.length===1){const depth=+(a[0]-b[0]-h[0]/1000).toFixed(3);if(depth>0&&depth<6){row.depth=depth;candidates.push({depth,source:file.file,drawingTopPier:a[0],drawingTopCap:b[0],columnHeightMm:h[0]});}}
   audit.push({pier:id,...row});
  }
 }
 const unique=[...new Set(candidates.map(r=>r.depth))];
 if(unique.length===1)out[id]=candidates[0];
}
const visual=JSON.parse(fs.readFileSync(path.join(root,'docs/column-top-visual-controls.json'),'utf8'));
for(const r of visual.records)for(const id of r.piers){const {piers,...control}=r;out[id]={...control,reviewed:visual.reviewed,method:'Visual dimension / explicit Column RL'};}
fs.writeFileSync(path.join(root,'assets/column-top-controls.js'),'// Exact drawing revisions; derived shaft heights plus separately recorded visual dimension checks.\nwindow.COLUMN_TOP_CONTROLS='+JSON.stringify(out)+';\n');
fs.writeFileSync(path.join(root,'docs/column-top-source-audit.json'),JSON.stringify({built:'2026-12-01',sourceFiles:inventory.length,confirmed:Object.keys(out).length,unresolved:Object.keys(records).filter(id=>!out[id]),details:audit},null,2));
console.log('Controls',Object.keys(out).length,'including explicit L/R drawing identities;',Object.keys(records).filter(id=>out[id]).length,'of',Object.keys(records).length,'registered Piers');
