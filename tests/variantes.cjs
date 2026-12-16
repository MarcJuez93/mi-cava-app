const assert = require('node:assert/strict');
const vm = require('node:vm');
const {readFileSync} = require('node:fs');
const {randomUUID} = require('node:crypto');
const {join} = require('node:path');
const source = readFileSync(join(__dirname,'..','index.html'),'utf8').match(/<script>([\s\S]*?)<\/script>/)[1];
const backing = new Map();
const prompts = [];
let approve = true;
const boot = () => {
  const elements = new Map();
  const el = id => {
    if (!elements.has(id)) elements.set(id,{
      value:'', style:{}, files:[], addEventListener(){}, querySelectorAll(){return []},
      showModal(){this.open=true},close(){this.open=false},removeAttribute(){},
      reset(){for(const k of ['photoName','photoVintage','photoGrape','photoRegion','score','occasion','tasteNotes','next'])el(k).value='';el('photoQty').value='1'},
      replaceChildren(o){this.options=[o];this.value=o.value},add(o){this.options.push(o)},reportValidity(){return true}
    });
    return elements.get(id);
  };
  const ctx = vm.createContext({
    document:{getElementById:el,querySelectorAll:()=>[],addEventListener(){},body:{append(){}},createElement:()=>({click(){},remove(){}})},
    localStorage:{getItem:k=>backing.get(k),setItem:(k,v)=>backing.set(k,v)},
    window:{addEventListener(){}}, navigator:{}, location:{protocol:'file:'}, crypto:{randomUUID},
    confirm:m=>{prompts.push(m);return approve},alert:m=>{throw Error(m)},URL,Blob, console, setTimeout(){},clearTimeout(){},
    Option:class {constructor(text,value){Object.assign(this,{text,value})}}
  });
  vm.runInContext(source,ctx);
  return {el,ctx};
};
(async ()=>{
  let {el,ctx}=boot();
  const saved=()=>JSON.parse(backing.get('mi-cava-v1'));
  const submit=()=>el('photoNewForm').onsubmit({preventDefault(){}});
  const paste=(line,mode='add')=>{
    el(mode==='add'?'photoAdd':'photoConsume').onclick();
    el('photoText').value='Prueba Andina\n2024\n'+line+'\nMendoza';
    el('photoMatch').onclick();
  };
  paste('MALBEC');submit();
  let malbec=saved().wines[0];
  paste('CABERNET FRANC');
  assert.equal(el('photoCandidates').value,'','a conflicting OCR cepa must not select the only existing record');
  assert.equal(el('photoGrape').value,'CABERNET FRANC');submit();
  assert.deepEqual(saved().wines.map(w=>w.qty),[1,1]);
  const cab=saved().wines[1];
  assert.notEqual(cab.id,malbec.id);
  paste('ANCELLOTTA / MALBEC');
  assert.equal(el('photoName').value,'Prueba Andina');
  assert.equal(el('photoGrape').value,'ANCELLOTTA / MALBEC');submit();
  const cut=saved().wines[2];
  assert.equal(cut.grape,'ANCELLOTTA / MALBEC');
  paste('MALBEC');assert.equal(el('photoCandidates').value,'');
  assert(el('photoCandidates').options.some(o=>o.value===cab.id&&o.text.includes('CABERNET FRANC · Mendoza')));
  approve=false;submit();assert.equal(saved().wines.length,3);assert(el('photoDialog').open);
  approve=true;
  el('photoCandidates').value=cab.id;el('photoUse').onclick();
  assert.match(prompts.at(-1),/CABERNET FRANC · Mendoza/);
  assert.deepEqual(saved().wines.map(w=>w.qty),[1,2,1]);
  paste('ANCELLOTTA / MALBEC','consume');
  assert.equal(el('photoCandidates').value,'');el('photoCandidates').value=cut.id;el('photoUse').onclick();
  assert.match(el('tasteName').textContent,/ANCELLOTTA \/ MALBEC/);
  el('tasteForm').onsubmit({preventDefault(){}});
  assert.deepEqual(saved().wines.map(w=>w.qty),[1,2,0]);
  assert.equal(saved().tastings[0].wineId,cut.id);
  paste('CABERNET FRANC');
  el('photoText').value='Prueba Andina\n2024\nCabernet Franc\nMalbec';
  el('photoMatch').onclick();assert.equal(el('photoGrape').value,'');
  approve=false;submit();assert.equal(saved().wines.length,3);
  approve=true;
  ({el,ctx}=boot());
  let backup;
  ctx.URL={createObjectURL:b=>(backup=b,'blob:test'),revokeObjectURL(){}};
  el('backup').onclick();
  const before=JSON.parse(await backup.text());
  assert.equal(before.wines[1].id,cab.id);
  assert.deepEqual(before,saved());
  el('file').files=[{text:()=>backup.text()}];await el('file').onchange();
  assert.deepEqual(saved(),before);
  console.log('PASS: same-name and vintage variants, blend OCR text, explicit stock increment, exact consumption ID, backup/export/import.');
})().catch(e=>{console.error(e);process.exitCode=1});
