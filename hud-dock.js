// One responsive layout for the inventory, building tools, ammunition and loot.
(()=>{
 const inv=document.getElementById('inv'),build=document.getElementById('bpc'),mats=document.getElementById('mats');
 if(!inv||!build||!mats)return;
 const dock=document.createElement('aside');dock.id='equipmentDock';dock.setAttribute('aria-label','Панель снаряжения');
 const label=document.createElement('div');label.id='equipmentName';label.setAttribute('aria-live','polite');
 document.body.append(dock);
 dock.append(build,mats);
 const ammo=document.getElementById('ammo');if(ammo)dock.append(ammo);
 dock.append(label,inv);
 const feed=document.getElementById('lootFeed');if(feed)dock.append(feed);
 function refresh(){
  const name=inv.querySelector('.sl.on')?.dataset.name||'';
  if(label.textContent!==name)label.textContent=name;
  label.hidden=!name
 }
 new MutationObserver(refresh).observe(inv,{childList:true,subtree:true,attributes:true,attributeFilter:['class','data-name']});
 refresh()
})();
