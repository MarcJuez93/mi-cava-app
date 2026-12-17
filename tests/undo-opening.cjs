const fs=require('node:fs'); const h=fs.readFileSync(process.argv[2]||'index.html','utf8');
const vm=require('node:vm'),A=require('node:assert/strict');
const els={}, box={}, listeners={};
const el=id=>els[id]??=( {value:'',dataset:{}, querySelectorAll:()=>[],addEventListener(){},showModal(){},focus(){},close(){},reset(){},style:{},options:[]} );
const env={A,document:{getElementById:el,querySelectorAll:()=>[],addEventListener:(k,v)=>listeners[k]=v},window:{addEventListener(){}},localStorage:{getItem:k=>box[k]??null,setItem:(k,v)=>box[k]=v},navigator:{},location:{protocol:'file:'},console,confirm:()=>true,alert:(m)=>{throw Error(m)}};
const code=h.match(/<script>([\s\S]*?)<\/script>/)[1];
const test=`
const mal={...blank,id:'mal',name:'VITA',grape:'Malbec',qty:1,planned:'2090-01-01'};
const cab={...blank,id:'cab',name:'VITA',grape:'Cabernet Franc',qty:2,planned:'2092-01-01'};
state=validate({version:1,wines:[mal,cab],tastings:[{id:'older',wineId:'mal',name:'VITA',date:'2026-01-01'}]});
opening='mal'; $('date').value='2026-12-17'; $('next').value=''; $('tasteForm').onsubmit({preventDefault(){}});
A.equal(state.wines[0].qty,0); A.equal(state.wines[0].planned,''); A.equal(state.wines[1].qty,2);
state=validate(JSON.parse(localStorage.getItem(KEY)));
const u=state.tastings.at(-1); A.ok(openingUndoButton(u).includes('Deshacer apertura'));
undoOpening(u.id);undoOpening(u.id);
A.equal(state.wines[0].qty,1); A.equal(state.wines[0].planned,'2090-01-01'); A.equal(state.wines[1].qty,2);
A.equal(state.tastings.length,1);A.equal(state.tastings[0].id,'older');
opening='mal'; $('next').value='2091-01-01'; $('tasteForm').onsubmit({preventDefault(){}});
const newer=state.tastings.at(-1); const w=state.wines[0];
openEdit(w);
$('planned').value='2093-01-01'; $('wineForm').onsubmit({preventDefault(){}});
openEdit(state.wines[0]); $('planned').value='2091-01-01'; $('wineForm').onsubmit({preventDefault(){}});
undoOpening(newer.id);
A.equal(state.wines[0].qty,1);A.equal(state.wines[0].planned,'2091-01-01');
console.log('Passed: last bottle, exact variant, tasting retention, persisted undo, double undo, independent date edit away and back');
`;
vm.runInNewContext(code+'\n'+test,env);

