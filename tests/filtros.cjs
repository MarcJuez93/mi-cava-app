const assert = require('node:assert/strict');
const vm = require('node:vm');
const {readFileSync} = require('node:fs');
const {join} = require('node:path');
const source = readFileSync(join(__dirname,'..','index.html'),'utf8').match(/<script>([\s\S]*?)<\/script>/)[1];
const elements = new Map();
const el = id => {
  if (!elements.has(id)) elements.set(id, {
    value:({filter:'stock',sort:'name'}[id] || ''), innerHTML:'', events:{},
    addEventListener(event,fn){this.events[event]=fn;}, querySelectorAll(){return []}
  });
  return elements.get(id);
};
const demo = {
  version:1, tastings:[], settings:{}, wines:[
    {id:'a',name:'Bote Malbec',vintage:2022,qty:1,grape:'Malbec',region:'Neuquén'},
    {id:'b',name:'Corte Ficticio',vintage:2022,qty:2,grape:'Ancellotta / Malbec',region:'Salta'},
    {id:'c',name:'Otro Malbec',vintage:2022,qty:0,grape:'MALBEC',region:'Mendoza'},
    {id:'d',name:'Rincón Alto',vintage:2022,qty:3,grape:'',region:'Neuquén'},
    {id:'e',name:'Piedra Blanca',vintage:2023,qty:1,grape:'Torrontés',region:'La Rioja'},
    {id:'f',name:'Ficha Prueba',vintage:2021,qty:0,grape:'<Data>',region:''}
  ]
};
const original = JSON.stringify(demo);
const ctx = vm.createContext({
  window:{addEventListener(){}}, document:{getElementById:el,addEventListener(){},querySelectorAll:()=>[]},
  localStorage:{getItem:()=>original,setItem:()=>{throw Error('A filter must not write to storage');}},
  navigator:{}, location:{protocol:'file:'}, console, URL, Blob
});
vm.runInContext(source,ctx);
const names=()=>[...el('rows').innerHTML.matchAll(/<td><strong>([^<]+)<\/strong>/g)].map(m=>m[1]);
const change=(id,value,event='change')=>{el(id).value=value;el(id).events[event]();};
assert.deepEqual(names(),['Bote Malbec','Corte Ficticio','Piedra Blanca','Rincón Alto']);
const options=el('grapeFilter').innerHTML;
assert.equal((options.match(/value="grape:malbec"/g)||[]).length,1);
assert.match(options,/Torrontés/);
assert.match(options,/Sin cepa indicada/);
assert.match(options,/&lt;Data&gt;/);
change('grapeFilter','grape:malbec');
assert.deepEqual(names(),['Bote Malbec']);
change('filter','zero');
assert.deepEqual(names(),['Otro Malbec']);
change('filter','all');
assert.deepEqual(names(),['Bote Malbec','Otro Malbec']);
change('search','neuquen','input');
assert.deepEqual(names(),['Bote Malbec']);
change('search','torrontes','input');
assert.deepEqual(names(),[]);
assert.equal(el('noRows').hidden,false);
change('grapeFilter','');
assert.deepEqual(names(),['Piedra Blanca']);
change('search','','input');
change('grapeFilter','grape:ancellotta malbec');
assert.deepEqual(names(),['Corte Ficticio']);
change('grapeFilter','missing');
assert.deepEqual(names(),['Rincón Alto']);
vm.runInContext("state.wines=state.wines.filter(w=>w.id!=='d');render()",ctx);
assert.equal(el('grapeFilter').value,'');
assert.equal(vm.runInContext("state.tastings.length",ctx),0);
assert(original.includes('Torrontés'));
console.log('PASS: exact Cepa/corte and stock filtering, accent-insensitive search, escapes user data, and recovers a disappeared selection without writing.');
