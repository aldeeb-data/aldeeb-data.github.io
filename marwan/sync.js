/* مزامنة طلبات الطاولات بين منيو العميل وتطبيق الويتر — ALDEEB Data Analysis
   الأساس: قاعدة بيانات الصفحة المشتركة إن توفرت، ومعها نسخة محلية تعمل بين تبويبات الجهاز نفسه */
window.MSYNC=(()=>{
  const K='marwan_tables_v1',subs=[];let db=null,cache={};
  const load=()=>{try{return JSON.parse(localStorage.getItem(K)||'{}')}catch(e){return{}}};
  const save=()=>{try{localStorage.setItem(K,JSON.stringify(cache))}catch(e){}};
  cache=load();
  const fresh=o=>o&&o.ts&&Date.now()-o.ts<18*3600e3;
  const list=()=>Object.values(cache).filter(fresh).sort((a,b)=>a.ts-b.ts);
  const emit=()=>{const l=list();subs.forEach(f=>{try{f(l)}catch(e){}})};
  let bc=null;try{bc=new BroadcastChannel(K);bc.onmessage=()=>{cache=Object.assign(load(),cache,load());emit()}}catch(e){}
  addEventListener('storage',e=>{if(e.key===K){cache=load();emit()}});
  function put(o){o.up=Date.now();cache[o.id]=o;save();emit();try{bc&&bc.postMessage(1)}catch(e){}
    if(db){try{db.collection('orders').doc(o.id).set(JSON.parse(JSON.stringify(o))).catch(()=>{})}catch(e){}}}
  function patch(id,ch){const o=cache[id];if(!o)return;put(Object.assign({},o,ch))}
  function on(f){subs.push(f);f(list())}
  (async()=>{try{if(!window.claude||!claude.use)return;db=await claude.use('db');if(!db)return;
    db.collection('orders').onSnapshot(s=>{let ch=false;s.docs.forEach(d=>{const v=Object.assign({},d.data());if(!cache[d.id]||(v.up||0)>(cache[d.id].up||0)){cache[d.id]=v;ch=true}});if(ch){save();emit()}},()=>{});
    document.documentElement.dataset.live='1';emit()}catch(e){db=null}})();
  const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);
  return {put,patch,on,uid,live:()=>!!db,get:id=>cache[id]};
})();
