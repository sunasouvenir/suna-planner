// 달리는 동안 보이는 것: 등수, 길, 요구르트, 아이템, 안내
const Hud=(()=>{
let faces=new Map(),state='',toastT=0,rank=0,gauge=-1,itemId='',zone=-1,all=[],popT
const el=(t,c,h)=>{const e=document.createElement(t);if(c)e.className=c;if(h!=null)e.innerHTML=h;return e}
const set=(e,k,v)=>{if(e['_'+k]!==v){e['_'+k]=v;k==='text'?e.textContent=v:k==='cls'?e.className=v:e.style.setProperty(k,v)}}
let keys=false
function start(list,me,o={}){
 all=list;faces.clear();$('trackFaces').replaceChildren();rank=0;gauge=-1;itemId='';zone=-1;state='';clearTimeout(toastT)
 const show=me?(list.length>9?[me]:list):list
 for(const r of show.slice().reverse()){const e=el('i',r===me?'me':'');e.style.backgroundImage=`url(${View.face(r.pet,r.style)})`;$('trackFaces').append(e);faces.set(r.id,e)}
 $('hud').hidden=!me;$('track').hidden=!!o.demo;set($('prompt'),'cls','');$('toast').className='';$('count').className='';$('wet').className='';document.body.classList.remove('sleep','boost','walk');if(me){item(me);bottles(0);place(me.rank,list.length)}
 $('zones').replaceChildren(...Rules.ZONES.map((z,i)=>{const e=el('b','',z.name),a=z.at/900,b=(Rules.ZONES[i+1]?.at??900)/900;e.style.left=a*100+'%';e.style.width=(b-a)*100+'%';return e}))
}
function stop(){$('hud').hidden=true;$('track').hidden=true;document.body.classList.remove('sleep','boost','walk');$('wet').className='';$('toast').className='';$('prompt').className='';$('count').className=''}
function place(n,total){if(n===rank)return;const e=$('rank'),up=n<rank&&rank;rank=n;e.innerHTML=`${n}<small>등</small>`;$('rankOf').textContent='/ '+total+'명';e.classList.remove('up','down');void e.offsetWidth;e.classList.add(up?'up':'down')}
function bottles(n,full){if(n===gauge)return;gauge=n;const c=$('milk');if(!c.children.length)for(let i=0;i<cfg.milk;i++)c.append(el('i'));[...c.children].forEach((e,i)=>e.className=full||i<n?'on':'')}
function item(r){const k=r.item,id=k+'/'+r.itemId;if(id===itemId)return;itemId=id;const b=$('item');b.className=k?'have':'';b.style.setProperty('--pic',k?`url(${View.icon(['','balloon','banana','pillow','umbrella','board'][k])})`:'none');$('itemName').textContent=k?Rules.ITEMS[k]:'아이템'}
function pop(){const e=$('milk');e.classList.remove('pop');void e.offsetWidth;e.classList.add('pop')}
function toast(text,kind='',ms=1700){const e=$('toast');e.textContent=text;e.className='';void e.offsetWidth;e.className='on '+kind;clearTimeout(toastT);toastT=setTimeout(()=>e.className='',ms)}
function count(n){const e=$('count');e.className='';void e.offsetWidth;e.innerHTML=n?n:'종 쳤다!';e.className=n?'on':'on go'}
function wet(){const c=$('wet'),x=c.getContext('2d');c.width=480;c.height=Math.round(480*innerHeight/innerWidth);const H=c.height;for(let i=0;i<34;i++){const a=Math.random()*480,b=Math.random()*H,r=10+Math.random()**2*46,g=x.createRadialGradient(a-r*.25,b-r*.3,r*.1,a,b,r);g.addColorStop(0,'#e9f8ff66');g.addColorStop(.7,'#6fc1ee77');g.addColorStop(.93,'#2f86c9aa');g.addColorStop(1,'#2f86c900');x.fillStyle=g;x.beginPath();x.ellipse(a,b,r*.9,r*1.1,0,0,7);x.fill();if(i%3===0){x.fillStyle='#7cc8f055';x.beginPath();x.roundRect(a-r*.22,b,r*.44,r*(1.5+Math.random()*2.4),r*.22);x.fill()}x.fillStyle='#ffffffcc';x.beginPath();x.ellipse(a-r*.35,b-r*.45,r*.13,r*.2,.5,0,7);x.fill()}c.className='';void c.offsetWidth;c.className='on'}
const say=(cls,big,small='')=>{const id=cls+big+small;if(state===id)return;state=id;$('prompt').className=cls;$('prompt').innerHTML=`<b>${big}</b>${small?`<span>${small}</span>`:''}`}
const press=()=>keys?'↓ 키를 꾹 눌러 걷기!':'꾹 눌러서 걷기!'
function watch(k,me){if(!me){return}if(me.done){say('','');return}
 if(k==='door')say('door','드르륵…');else if(k==='look')me.walk?say('ok','얌전히 걷는 중'):say('walk',press());else if(k==='strict')me.caught>0?say('bad','복도에서 뛰지 마세요!','벌로 잠깐 서 있어요'):me.walk?say('ok','얌전히 걷는 중'):0
 else if(k==='gone'){say('run','가셨다! 달려요!');clearTimeout(popT);popT=setTimeout(()=>state.startsWith('run')&&say('',''),900)}else if(k==='fake'){say('fake','휴, 아니었네');clearTimeout(popT);popT=setTimeout(()=>state.startsWith('fake')&&say('',''),900)}}
function goal(r){place(r.rank,all.length);say('',"");const e=$('count');e.className='';void e.offsetWidth;e.innerHTML=r.rank+'등 도착!';e.className='on goal'}
let f=0
function frame(me,now,list,order,seen){
 f++;place(me.rank,list.length);bottles(me.boost>0&&!me.kick?Math.ceil(me.boost/cfg.rocketTime*cfg.milk):me.gauge)
 const c=document.body.classList;c.toggle('sleep',me.sleep>0);c.toggle('boost',me.boost>0&&!me.walk);c.toggle('walk',me.walk&&!seen?.look)
 if(f%4===0)faces.forEach((e,id)=>{const r=list.find(q=>q.id===id);if(r)set(e,'left',Math.min(100,Math.max(0,r.d/cfg.length*100)).toFixed(1)+'%')})
 const z=Rules.zoneAt(me.d);if(now>.8&&z!==zone&&!state&&!me.done){zone=z;const e=$('zone');e.textContent=Rules.ZONES[z].name;e.className='';void e.offsetWidth;if(z)e.className='on'}
 if(me.caught<=0&&state.startsWith('bad')&&!seen)say('','')
}
return {start,stop,item,pop,toast,count,wet,watch,goal,frame,el,set,set keys(v){keys=v},get keys(){return keys}}
})()
