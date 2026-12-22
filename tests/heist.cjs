// Run with node tests/heist.cjs. No network, package manager or user saves required.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const source=fs.readFileSync(require('node:path').join(__dirname,'../plunder.js'),'utf8');
let now=Date.UTC(2026,5,1,23,55),callbacks,writes=true;
class Clock extends Date{
 constructor(...a){super(...(a.length?a:[now]))}
 static now(){return now}
}
const store=new Map();
function session(){
 const w={Date:Clock,islandStats:{wins:6},coins:6000,upd(){},localStorage:{
  getItem:k=>store.get(k),setItem(k,v){if(!writes)throw Error('Full');store.set(k,v)}
 },addEventListener(){},sdkReady:{then(fn){fn({adv:{showRewardedVideo(o){callbacks=o.callbacks}}});return {catch(){}}}}};
 w.window=w;w.__addCoins=n=>w.coins+=n;
 w.Fleet={list:Array.from({length:40},(_,id)=>({id,cat:id>>2,v:id%4})),cats:[],use:[],slots:[],owned:o=>w.Plunder.owns(o.id),invalidate(){}};
 vm.runInNewContext(source,w);return w
}

const key='harbor.plunder.v1';
store.set(key,JSON.stringify({until:now+5e6,spent:3,owned:[12,122,204,207],fav:[12,204],looks:{flag:204},presets:[null,{looks:{flag:207}}]}));
const a=session(),p=a.Plunder;
assert(p.owned(12)&&p.owned(122));assert(p.d.refund);assert.equal(p.available(),6);
assert.equal(p.d.returned,2);assert.equal(session().Plunder.available(),6);
assert(!p.look('flag')&&!p.d.presets[1].looks.flag);assert(!p.d.fav.includes(204));
assert.equal(p.shops.length,12);assert.equal(new Set(p.stock()).size,p.stock().length);
assert.equal(p.stock().length,76);assert.equal(p.section(12),1);assert(!p.eligible(200));
assert.equal(p.rob(1,[12]),null);assert.equal(p.rob(1,[]),null);assert.equal(p.rob(99,[]),null);
const gliders=p.missingFor(1);assert(!gliders.includes(12));
writes=false;assert.equal(p.rob(1,gliders),null);assert(!p.d.receipt);assert(!p.owned(13));assert.equal(p.available(),6);
writes=true;assert.equal(p.rob(1,gliders).length,3);assert(p.owned(13));assert.equal(p.available(),5);
assert(!p.rob(1,gliders));assert(!p.rob(2,p.missingFor(2)));assert.equal(a.coins,6000);
const stock=p.stock().join(),deals=JSON.stringify(p.offers());now+=3600000;
const w=session(),r=w.Plunder;
assert(r.owned(13));assert.equal(r.available(),5);assert.equal(r.stock().join(),stock);
assert.equal(JSON.stringify(r.offers()),deals);
assert.equal(r.d.receipt.shop,1);delete r.d.receipt;r.save();
assert(!r.rob(1,r.missingFor(1)));
const id=r.offers()[0].id,q=r.quote([id]);
assert.equal(q.price,Math.round(r.item(id).price*.5));assert(!r.buy([id],0));
assert(r.buy([id],q.price));assert(!r.buy([id],q.price));assert.equal(w.coins,6000-q.price);
assert.notEqual(r.offers()[0].id,id);w.coins=6000;
let n=0;assert(r.rewarded('coins',0,ok=>n+=ok));callbacks.onClose();callbacks.onRewarded();assert.equal(n,0);
assert(r.rewarded('coins',0,ok=>n+=ok));callbacks.onRewarded();callbacks.onRewarded();callbacks.onClose();callbacks.onClose();
assert.equal(n,1);assert.equal(w.coins,6300);assert(!r.rewarded('coins',0,()=>{}));
for(const i of [0,2,3,4,5]){assert(r.rob(i,r.missingFor(i)));delete r.d.receipt}
assert.equal(r.available(),0);assert(!r.rob(6,r.missingFor(6)));assert.equal(w.islandStats.wins,6);
for(let i=0;i<4;i++){
 const x=session().Plunder,b=x.bundles[i],q=x.quote(b.ids);
 assert(q.price<=q.value*.80+1);
 assert(x.buy(b.ids,q.price).includes(b.reward));now+=86400000
}
assert(session().Plunder.bundles.every(b=>session().Plunder.owned(b.reward)));
store.set(key,JSON.stringify({until:now-1000,spent:2}));assert.equal(session().Plunder.available(),4);
console.log('Migration, refunds, offline saves, discounts, bundles and token receipts passed');
