const assert = require('node:assert/strict');
const vm = require('node:vm');
const {readFileSync} = require('node:fs');
const {join} = require('node:path');
const html = readFileSync(join(__dirname,'..','index.html'),'utf8');
const script = html.match(/<script>([\s\S]*?)<\/script>/)[1];
assert.match(html, /id="openTodayTitle">Qué abro hoy</);
const els = new Map();
function el(id) {
  if(!els.has(id)) els.set(id,{
    value:({filter:'stock',sort:'name'}[id]||''),innerHTML:'',addEventListener(){},querySelectorAll(){return []},
    reset(){},showModal(){this.open=true},close(){this.open=false}
  });
  return els.get(id);
}
const w=(id,fields={})=>({id,name:'Prueba '+id,qty:1,vintage:2022,grape:'Malbec',region:'Mendoza',...fields});
const fixtures=[
  w('futura',{planned:'2026-12-31',from:2020,to:2026}),
  w('agotada',{planned:'2026-12-08',qty:0}),
  w('sin-datos'),
  w('parcial',{from:2021}),
  w('pasada',{from:2020,to:2025}),
  w('ventana-larga',{from:2021,to:2029}),
  w('ventana-activa',{name:'Prueba <Corte>',from:2020,to:2026}),
  w('hoy',{planned:'2026-12-16'}),
  w('vencida',{planned:'2026-12-07'})
];
const fixed = new Date(2026,11,16,12);
class FakeDate extends Date { constructor(...args){super(...(args.length?args:[+fixed]));} }
let backing=JSON.stringify({version:1,wines:fixtures,tastings:[],settings:{}});
const handlers = {};
const ctx=vm.createContext({
  document:{getElementById:el,addEventListener:(k,fn)=>{handlers[k]=fn;},querySelectorAll:()=>[]},
  window:{addEventListener(){}}, navigator:{}, location:{protocol:'file:'}, URL, Blob, Date:FakeDate,
  localStorage:{getItem:()=>backing,setItem:(_k,v)=>{backing=v;}},
});
vm.runInContext(script,ctx);
const rows=()=>el('openTodayRows').innerHTML;
const ids=()=>[...rows().matchAll(/data-id="([^"]+)"/g)].map(m=>m[1]);
assert.deepEqual(ids(),['vencida','hoy','ventana-activa']);
assert.match(rows(),/La habías agendado para el 07\/12\/2026/);
assert.match(rows(),/La agendaste para hoy/);
assert.match(rows(),/En la ventana que cargaste: 2020 a 2026/);
assert.match(rows(),/Prueba &lt;Corte&gt;/);
handlers.click({target:{closest:()=>({dataset:{act:'open',id:'ventana-activa'}})}});
assert(el('tasteDialog').open);
assert.match(el('tasteName').textContent,/Prueba <Corte> · 2022 · Malbec/);
el('tasteForm').onsubmit({preventDefault(){}});
assert.equal(JSON.parse(backing).tastings[0].wineId,'ventana-activa');
assert.equal(JSON.parse(backing).wines.find(w=>w.id==='ventana-activa').qty,0);
assert.deepEqual(ids(),['vencida','hoy','ventana-larga']);
vm.runInContext("renderOpenToday(state.wines.filter(w=>['sin-datos','parcial','pasada','futura'].includes(w.id)))",ctx);
assert.equal(ids().length,0);
assert.match(rows(),/No tenés aperturas previstas/);
vm.runInContext('renderOpenToday([])',ctx);
assert.match(rows(),/Agregá una botella/);
console.log('PASS: shortlist ranks planned dates, uses only complete active windows, opens the exact wine, respects future plans/stock, and handles empty data.');
