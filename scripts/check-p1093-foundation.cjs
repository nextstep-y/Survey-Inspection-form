const fs=require('node:fs'),assert=require('node:assert/strict');
const source=fs.readFileSync('index.html','utf8');
const raw=JSON.parse(source.match(/const PIERS_RAW = (.*);/)[1]);
const overrides=JSON.parse(source.match(/const PIER_COLUMN_DRAWING_OVERRIDES = (\{[\s\S]*?\n\});/)[1]);
for(const p of [raw['P-1093'],{...raw['P-1093'],...overrides['P-1093']}]){assert.equal(p.topCap,103.248);assert.equal(p.cutoff,100.823);assert.equal(p.rev,'B');assert.ok(Math.abs(p.topCap-2.5+0.075-p.cutoff)<1e-9);}
assert.equal(raw['P-1092'].cutoff,100.449);assert.equal(raw['P-1092'].topCap,102.874);
console.log('PASS P1093 raw and effective foundation RL; 75 mm pile embedment; adjacent pier preserved.');
