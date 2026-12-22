// No dependencies. Regressions for invisibility, daily deals and free rewards.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const read=f=>fs.readFileSync(require('node:path').join(__dirname,'..',f),'utf8');
const css=read('raid.css');
for(const name of ['rTake','rFly','rJump','rDrive']){
 const key=css.split('@keyframes '+name+'{')[1].split('\n')[0];
 const opacity=[];
 for(const [,positions,attrs] of key.matchAll(/([\d%,]+)\{([^{}]+)\}/g)){
  const m=attrs.match(/opacity:([.\d]+)/);if(!m)continue;
  positions.split(',').forEach(p=>opacity.push([parseFloat(p),+m[1]]))
 }
 const visible=opacity.filter(([,v])=>v===1).map(([p])=>p);
 assert(visible.length>=2 && Math.min(...visible)<=35 && Math.max(...visible)>=75,name+' must actually be visible mid-shot')
}
const store=new Map(),key='harbor.plunder.v1';
let day='2026-05-01',roll=0,blocked=false;
class Clock extends Date{toLocaleDateString(){return day} static now(){return Date.parse(day+'T12:00:00Z')}}
function load(){
 const game={Date:Clock,Math:Object.assign(Object.create(Math),{random:()=>roll}),islandStats:{wins:12},coins:1200,xp:0,upd(){},
  addEventListener(){},localStorage:{getItem:k=>store.get(k)??null,setItem(k,v){if(blocked)throw Error('unavailable');store.set(k,v)}},
  seasonLevel:()=>6,seasonAward:n=>game.xp+=n,__addCoins:n=>game.coins+=n};
 game.window=game;
 game.Fleet={list:Array.from({length:40},(_,id)=>({id,cat:id>>2,v:id%4})),cats:[],use:[],slots:[],owned:o=>game.Plunder.owns(o.id),invalidate(){}};
 vm.runInNewContext(read('plunder.js'),game);return game
}
const g=load(),p=g.Plunder,today=p.dayDeal();
assert.equal(p.quote([today.id]).price,99);
assert(!p.buy([today.id],98));assert(p.buy([today.id],99));assert.equal(g.coins,1101);
assert.equal(load().Plunder.dayDeal().id,today.id);assert(!p.buy([today.id],99));
let date=2;
for(const [v,category] of [[.15,'coins'],[.42,'xp'],[.71,'cosmetic'],[.97,'token']]){
 day='2026-05-0'+date++;roll=v;
 const app=load(),P=app.Plunder,coins=app.coins,tokens=P.available(),count=P.d.owned.length;
 const gift=P.dailyChest();assert(gift);assert.equal(app.coins,coins+gift.coins);
 assert.equal(gift.coins,v<.3?250:100);assert.equal(app.xp,category==='xp'?250:0);
 assert.equal(P.d.owned.length,count+Number(category==='cosmetic'));
 assert.equal(load().Plunder.available(),tokens+Number(category==='token'));
 assert.equal(P.dailyChest(),null);assert.equal(load().Plunder.dailyChest(),null);
 assert.equal(app.islandStats.wins,12)
}
day='2026-05-07';const app=load(),z=app.Plunder,before=JSON.stringify(z.d);
blocked=true;assert.equal(z.dailyChest(),null);assert.equal(app.coins,1200);assert.equal(JSON.stringify(z.d),before);
blocked=false;store.set('ptg_lobby_daily_v1',JSON.stringify({day}));assert.equal(load().Plunder.dailyChest(),null);
day='2026-05-08';const complete=load().Plunder;
complete.d.owned=complete.catalog.map(o=>o.id);roll=.7;
assert.equal(complete.dailyChest().token,1);assert(!complete.dayDeal());
assert(JSON.parse(store.get(key)).gift.day===day);
console.log('Four visible shot animations, 99-coin item, bonus types, duplicate prevention and migration passed');
