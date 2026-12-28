// 화면 넘기기, 손가락 조작, 혼자 달리기
const App=(()=>{
const store={get(k,d){try{return JSON.parse(localStorage.getItem('bell.'+k))??d}catch{return d}},set(k,v){try{localStorage.setItem('bell.'+k,JSON.stringify(v))}catch{}}}
const canRoom=!/claude|anthropic/.test(location.hostname)&&/^http/.test(location.protocol)
const Q=new URLSearchParams(location.search)
let scr='',T=0,last=0,paused=false,stage=null,me=store.get('me',{pet:4,style:[1,0,5]}),cheer=0,solo=false,endT=0
if(!(PETS[me.pet]&&me.style?.length===3))me={pet:4,style:[1,0,5]}
const tag=(t,text)=>{const e=document.createElement(t);e.textContent=text;return e}
function screen(id,html=''){$('ui').innerHTML=id?`<section class="scr" id="${id}">${html}</section>`:'';scr=id;document.body.dataset.s=id||'';$('pause').hidden=!!(id||!solo)}
function note(t){let e=$('note');if(!t){e?.remove();return}if(!e){e=document.createElement('div');e.id='note';document.body.append(e)}e.textContent=t}

// 첫 화면 뒤에서는 친구들끼리 달립니다
function attract(){
 stage=null;solo=false;const s=Math.floor(Math.random()*1e6),p=Array.from({length:8},(_,i)=>({id:'a'+i,pet:(i*3+s)%11,style:[(i+s)%4,(i*2+s)%3,(i*5+s)%6],name:'',kind:'bot',skill:.35+.08*i}))
 Race.start({seed:s,people:p,now:.01,quiet:true,demo:true,frame(now){if(now>75||Race.all.every(r=>r.done))attract()}})
 for(let i=0;i<150;i++)Race.tick(1/30);$('pause').hidden=true
}
function cover(text=''){
 screen('cover',`<div class="in"><h1><i>종</i> 쳤다!</h1><p>안 보이면 달리고,<br>토끼 선생님이 나타나면 꾹 눌러 걸어요.</p><div class="row"><button class="ticket main" id="soloBtn">혼자 달리기</button>${canRoom?'<button class="ticket" id="roomBtn">우리 반 게임하기</button>':'<claude-share></claude-share>'}</div><div class="best"></div></div>`)
 const b=store.get('best',0);document.querySelector('.best').textContent=text||(b?'내 최고 기록 '+Awards.time(b):'')
 $('soloBtn').onclick=()=>{Sound.play('chime');pick({title:'누구로 달릴까요?',go:'달리러 가기',back:cover,done(p){me=p;store.set('me',{pet:p.pet,style:p.style});if(store.get('seen',0))run();else how(()=>{store.set('seen',1);run()},'종 치기')}})}
 if(canRoom)$('roomBtn').onclick=()=>{Sound.play('chime');Room.openHost()}
 if(!Race.on||Race.me)attract()
}
// 캐릭터 고르기
function posing(t){
 const a=View.actor('pick',me.pet,me.style,''),card=document.querySelector('#pick .card,#result .card'),p=innerWidth<innerHeight,q=card?.getBoundingClientRect(),head=p&&scr==='wait'?.0:0
 View.show(a,{d:9,x:0,y:0,v:0,mode:t<cheer?'cheer':'stand'},t,{face:.5*Math.sin(t*.7)});View.portrait(0,9,q?(p?{bottom:Math.min(.7,(innerHeight-q.top)/innerHeight)}:{right:Math.min(.62,(innerWidth-q.left)/innerWidth)}):{h:3.6,up:1.9+head});View.render(-6,1.5,1/60,null,40)
}
const ARROW=d=>`<svg viewBox="0 0 20 20"><path d="M${d<0?'14 2 5 10 14 18':'6 2 15 10 6 18'}" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>`
function pick({title,go,done,back,name}){
 const cur={pet:me.pet,style:me.style.slice()};if(Race.on)Race.stop();View.clear()
 screen('pick',`<div class="tray card"><h2>${title}</h2><div class="pets"></div><div class="wear"></div>${name!=null?'<label class="field">이름 <input id="nick" maxlength="5" autocomplete="off" placeholder="한글 1~5글자"></label><div class="err"></div>':''}<div class="row">${`<button class="ticket main" id="go">${go}</button>`}${back?'<button class="plain" id="back">돌아가기</button>':''}</div></div>`)
 if(name!=null)$('nick').value=name
 const pets=document.querySelector('.pets'),wear=document.querySelector('.wear')
 const paint=()=>{me={...me,...cur,style:cur.style.slice()};[...pets.children].forEach((b,i)=>b.classList.toggle('on',i===cur.pet));[...wear.children].forEach((d,i)=>d.querySelector('b').textContent=WEAR[i][cur.style[i]])}
 PETS.forEach((n,i)=>{const b=document.createElement('button');b.type='button';b.innerHTML=`<img alt="" src="${View.face(i,[0,0,0])}">${n}`;b.onclick=()=>{cur.pet=i;cheer=T+1.1;Sound.play('pick');paint()};pets.append(b)})
 WEAR.forEach((w,i)=>{const d=document.createElement('div');d.innerHTML=`<button type="button" aria-label="이전">${ARROW(-1)}</button><b></b><button type="button" aria-label="다음">${ARROW(1)}</button>`;const [a,b]=d.querySelectorAll('button'),go=k=>{cur.style[i]=(cur.style[i]+k+w.length)%w.length;cheer=T+.8;Sound.play('pick');paint()};a.onclick=()=>go(-1);b.onclick=()=>go(1);wear.append(d)})
 paint();stage=posing;$('go').onclick=()=>{const e=done({...cur,name:name!=null?$('nick').value.trim():''});if(e)document.querySelector('.err').textContent=e}
 if(back)$('back').onclick=()=>back()
}
function how(next,go='알겠어요'){
 const p=me.pet,s=me.style
 screen('how',`<div class="in"><h2>이렇게 달려요</h2><ol><li class="tray swipe"><div class="pic"><img alt="" src="${View.face(p,s,'body')}"><div class="finger"></div></div><b>옆으로, 위로 밀기</b><span>옆으로 밀면 줄을 바꾸고,<br>위로 밀면 뛰어넘어요</span></li><li class="key hold"><div class="pic"><img alt="" src="${rabbitPic()}"><div class="finger"></div></div><b>선생님이 나타나면 꾹!</b><span>누르고 있는 동안 얌전히 걸어요.<br>뛰다가 걸리면 벌을 서요</span></li><li class="tray"><div class="pic"><img alt="" src="${View.icon('milk')}"></div><b>요구르트 10개면 로켓</b><span>물음표에서 나온 아이템은<br>왼쪽 아래를 눌러 써요</span></li></ol><button class="ticket main" id="ok">${go}</button></div>`)
 if(matchMedia('(hover:hover) and (pointer:fine)').matches)document.querySelector('#how .in').append(Object.assign(tag('p','키보드: ← → 줄 바꾸기 · 스페이스 뛰기 · ↓ 꾹 걷기 · 엔터 아이템'),{style:'margin-top:.8em;font-weight:700'}))
 $('ok').onclick=()=>next()
}
let rab;function rabbitPic(){if(rab)return rab;const r=Cast.teacher();r.armR.rotation.set(-1.4,0,.25);r.armL.rotation.z=-.75;r.g.rotation.y=-.2;const b=new THREE.Box3().setFromObject(r.g),h=b.max.y;return rab=View.snap(r.g,{size:300,pos:[0,h*.62,h*3],at:[0,h*.5,0],fov:22}).toDataURL()}

// 혼자 달리기
function run(){
 const mix=Rules.rng(Date.now()),pets=PETS.map((_,i)=>i).filter(i=>i!==me.pet).sort(()=>mix()-.5)
 const p=[{id:'me',...me,name:'나',kind:'me'},...pets.slice(0,7).map((i,k)=>({id:'b'+k,pet:i,style:[Math.floor(mix()*4),Math.floor(mix()*3),Math.floor(mix()*6)],name:PETS[i],kind:'bot',skill:[.2,.35,.45,.6,.7,.82,.95][k]}))]
 solo=true;paused=false;stage=null;endT=0;screen('');Sound.music('');const s=+Q.get('seed')||Math.floor(Math.random()*1e9);Race.start({seed:s,people:p,auto:Q.has('auto'),goal(r){if(r===Race.me)endT=Race.now+2.9}})
}
function finishSolo(){
 Race.rush();const list=Race.order.map(r=>({id:r.id,name:r.name,pet:r.pet,style:r.style,ft:r.done?r.ft:0,st:r.st})),a=Awards.give(list),g=a.got.get('me'),ft=Race.me.done?Race.me.ft:0,b=store.get('best',0),isBest=ft&&(!b||ft<b);if(isBest)store.set('best',Math.round(ft*10)/10)
 Race.stop();solo=false;result({rank:g.rank,total:list.length,title:g.title,why:g.why,ft,best:isBest?(b?'신기록이에요!':'첫 기록이에요!'):b?'최고 기록 '+Awards.time(b):'',pet:me.pet,style:me.style,people:list})
}
// 급식판
function result(o){
 const m=Awards.menu(o.rank,o.total),pic=n=>View.icon(n),f=m[2]
 me={...me,pet:o.pet,style:o.style};View.clear();group((o.people||[]).filter(p=>p.id!=='me'),{pet:o.pet,style:o.style})
 screen('result',`<div class="card"><div class="head"><b>${o.rank}등</b><span>${o.ft?Awards.time(o.ft):'문이 닫혔어요'}<br>${o.best||''}</span></div><div class="tray meal"><i style="--n:3"></i><i class="main" style="--n:4"></i><i style="--n:2"></i><i style="--n:0"></i><i style="--n:1"></i></div><div class="menu"><b></b><span></span><br><em></em><div class="row">${o.wait?'<b>큰 화면에서 시상식을 해요</b>':'<button class="ticket main" id="again">한 판 더</button><button class="plain" id="swap">친구 바꾸기</button><button class="plain" id="home">처음으로</button>'}</div></div></div>`)
 const c=document.querySelectorAll('.meal i');[f[2],m[1],f[3],f[0],f[1]].forEach((n,i)=>c[i].style.setProperty('--pic',`url(${pic(n)})`))
 const t=document.querySelector('.menu');t.querySelector('b').textContent='오늘의 급식, '+m[0];t.children[1].textContent=m[3];t.querySelector('em').textContent=`${o.title} · ${o.why}`
 Sound.play('award');setTimeout(()=>scr==='result'&&!o.wait&&Sound.music('soft'),900)
 if(!o.wait){$('again').onclick=()=>run();$('swap').onclick=()=>{Sound.music('');pick({title:'누구로 달릴까요?',go:'달리러 가기',back:cover,done(p){me=p;store.set('me',{pet:p.pet,style:p.style});run()}})};$('home').onclick=()=>{Sound.music('');cover()}}
}
// 급식실에 모두 모인 모습. star는 앞에 크게
function group(list,star,cam){
 const L=cfg.length,rows=list.map((p,i)=>({p,i}))
 stage=(t,dt)=>{
  const s=typeof star==='function'?star():star;if(s){const a=View.actor('star',s.pet,s.style,'');if(!a.in){a.in=1;a.face=0}View.show(a,{d:L+8,x:0,y:0,v:0,mode:'cheer'},t,{face:.18*Math.sin(t)})}else View.drop('star')
  const per=Math.min(9,Math.max(7,Math.ceil(list.length/3)));for(const {p,i} of rows){const r=Math.floor(i/per),n=Math.min(per,list.length-r*per),a=View.actor('g'+p.id,p.pet,p.style,cam==='all'&&list.length<13?p.name:'');if(!a.in){a.in=1;a.face=0}View.show(a,{d:L+11.5+r*2.1,x:(i%per-(n-1)/2)*1.45+(r%2?.5:0),y:0,v:0,mode:'cheer'},t+i*.37,{face:0,visible:!s||s.id!==p.id||cam!=='all'})}
  const card=document.querySelector('#result .card,#show .cap'),q=card?.getBoundingClientRect(),p=innerWidth<innerHeight
  if(cam==='all'&&!s)View.portrait(0,L+12,{bottom:.38,h:3.4,up:2.9});else if(cam)View.portrait(0,L+8,{bottom:q?Math.min(.5,(innerHeight-q.top)/innerHeight):.3,h:2.9});else View.portrait(0,L+8,q?(p?{bottom:Math.min(.72,(innerHeight-q.top)/innerHeight),h:2.7}:{right:Math.min(.6,(innerWidth-q.left)/innerWidth),h:3}):{h:3})
  View.render(L+4,t,dt,null,30)
 }
}

/* 조작: 밀기는 줄 바꾸기와 뛰기, 짧게 톡은 자리에 따라, 꾹은 걷기 */
const held=new Map(),keyHold=new Set();const walking=()=>Race.walk(keyHold.size>0||[...held.values()].some(h=>h.hold))
function bindPad(){
 const pad=$('pad')
 pad.addEventListener('pointerdown',e=>{e.preventDefault();Hud.keys=false;try{pad.setPointerCapture(e.pointerId)}catch{}const h={x:e.clientX,y:e.clientY,t:performance.now(),moved:false,hold:false};held.set(e.pointerId,h);h.timer=setTimeout(()=>{h.hold=true;walking()},Race.seen?60:140)})
 pad.addEventListener('pointermove',e=>{const h=held.get(e.pointerId);if(!h||h.hold&&performance.now()-h.t>420)return;const dx=e.clientX-h.x,dy=e.clientY-h.y,far=h.moved?Math.max(120,innerWidth*.16):Math.min(34,innerWidth*.07);if(Math.max(Math.abs(dx),Math.abs(dy))<far)return
  clearTimeout(h.timer);h.hold=false;walking();if(Math.abs(dx)>Math.abs(dy))Race.steer(Math.sign(dx));else if(dy<0)Race.jump();h.moved=true;h.x=e.clientX;h.y=e.clientY;h.t=performance.now();h.timer=setTimeout(()=>{h.hold=true;walking()},Race.seen?150:280)})
 const up=e=>{const h=held.get(e.pointerId);if(!h)return;held.delete(e.pointerId);clearTimeout(h.timer);const quick=!h.moved&&performance.now()-h.t<210;walking();if(quick&&e.type==='pointerup'&&!Race.seen?.look){const u=e.clientX/innerWidth;if(u<.34)Race.steer(-1);else if(u>.66)Race.steer(1);else Race.jump()}}
 pad.addEventListener('pointerup',up);pad.addEventListener('pointercancel',up);addEventListener('blur',()=>{for(const h of held.values())clearTimeout(h.timer);held.clear();keyHold.clear();walking()})
 $('item').addEventListener('pointerdown',e=>{e.preventDefault();Race.use()});addEventListener('contextmenu',e=>e.preventDefault())
 const K={ArrowLeft:-1,KeyA:-1,ArrowRight:1,KeyD:1,ArrowUp:'j',Space:'j',KeyW:'j',ArrowDown:'w',ShiftLeft:'w',ShiftRight:'w',KeyS:'w',Enter:'u',KeyX:'u',KeyE:'u'}
 addEventListener('keydown',e=>{if(e.code==='Escape'&&solo&&!scr){pause();return}const k=K[e.code];if(k==null||!Race.me||!Race.on||scr)return;e.preventDefault();Hud.keys=true;if(e.repeat)return;if(k==='j')Race.jump();else if(k==='w'){keyHold.add(e.code);walking()}else if(k==='u')Race.use();else Race.steer(k)})
 addEventListener('keyup',e=>{if(keyHold.delete(e.code))walking()})
}
function pause(){if(!solo||paused||!Race.on)return;paused=true;Sound.music('');screen('menu','<div class="card box"><h2>잠깐 멈췄어요</h2><button class="ticket main" id="go">계속 달리기</button><button class="ticket" id="re">처음부터</button><button class="plain" id="home">그만하기</button></div>')
 $('go').onclick=()=>{paused=false;screen('');if(Race.now>=0&&!Race.me.done)Sound.music('run')};$('re').onclick=()=>{Race.stop();run()};$('home').onclick=()=>{paused=false;Race.stop();cover()}}
function soundLabel(){$('sound').textContent=Sound.on?'소리 끄기':'소리 켜기'}
function loop(ms){
 requestAnimationFrame(loop);const dt=Math.min(.05,Math.max(0,(ms-last)/1000));last=ms;if(paused)return;T+=dt
 if(Race.on)Race.tick(dt,Room.clock());if(stage)stage(T,dt);else if(Race.on)Race.draw(T,dt)
 if(solo&&Race.on&&(endT&&Race.now>endT||Race.now>cfg.limit))finishSolo()
}
async function boot(){
 await Promise.all(['40px BellTitle','700 20px BellBody','500 20px BellBody'].map(f=>document.fonts.load(f,'급식실 종 쳤다 123')))
 try{View.init($('view'))}catch(e){$('load').textContent='이 기기에서는 3D 화면을 열 수 없어요. 다른 브라우저로 열어 주세요.';throw e}
 document.documentElement.style.setProperty('--milk',`url(${View.icon('milk')})`);bindPad();Sound.set(store.get('sound',true));soundLabel()
 $('sound').onclick=()=>{Sound.set(!Sound.on);store.set('sound',Sound.on);soundLabel()};$('pause').onclick=pause
 document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()})
 if(Q.get('r')&&canRoom)Room.openStudent(Q.get('r').replace(/\D/g,''),Q.get('h'));else if(Q.has('auto')&&!Q.get('r'))run();else cover()
 requestAnimationFrame(t=>{last=t;loop(t);$('load').className='off'})
}
return {boot,cover,attract,pick,how,screen,note,result,group,posing,soundLabel,get scr(){return scr},get me(){return me},set me(v){me={...me,...v}},set stage(f){stage=f},get stage(){return stage}}
})()

// 큰 화면 시상식: 웃긴 상 → 특별상 → 3등 → 2등 → 1등 → 다 함께
const Show=(()=>{
let timer=0,list=[],a=null,steps=[],n=0,cur=null,done,quit
function play(l,awards,again,leave){
 list=l;a=awards;done=again;quit=leave;n=0;const top=a.people.slice(0,3).reverse().map(p=>a.got.get(p.id));steps=[...a.stage,...top];cur=null;View.clear();App.group(list,()=>cur&&cur.p,'all')
 App.screen('show','<div class="top">급식실 시상식</div><div class="cap"><small>오늘 복도를 달린</small><b>'+list.length+'명 모두 수고했어요</b><span>별명을 발표할게요!</span></div><div class="btns" style="margin-top:.8em"><button class="ticket small" id="skip">바로 보기</button></div>')
 $('skip').onclick=all;Sound.play('chime');timer=setTimeout(next,2600)
}
function next(){
 if(n>=steps.length)return all();const g=steps[n++];cur=g;const box=document.querySelector('#show .cap'),m=Awards.menu(g.rank,list.length),e=document.createElement('div');e.className='cap'
 e.innerHTML=`<small></small><b></b><span></span>`;e.children[0].textContent=(g.kind==='top'?g.rank+'등 ':g.kind==='star'?'특별상 ':'')+g.p.name;e.children[1].textContent=g.title;e.children[2].textContent=g.kind==='top'?`${g.why} · 오늘의 급식은 ${m[0]}`:g.why
 box.replaceWith(e);document.querySelector('#show .top').textContent=g.kind==='top'?g.rank+'등':g.kind==='star'?'특별상':'별명 발표';const first=g.kind==='top'&&g.rank===1;Sound.play(first?'goal':'award');View.confetti(0,3,-cfg.length-8,first?120:34);timer=setTimeout(next,first?4400:2900)
}
function all(){
 clearTimeout(timer);cur=null;App.screen('show','<div class="top">모두 맛있게 먹어요!</div><div class="all'+(list.length>20?' many':'')+'"></div><div class="btns"><button class="ticket main" id="more">한 판 더</button><button class="ticket small" id="end">끝내기</button></div>')
 document.querySelector('#show .all').replaceChildren(...a.people.map((p,i)=>{const g=a.got.get(p.id),e=document.createElement('div');e.innerHTML=`<img alt="" src="${View.face(p.pet,p.style)}"><span></span>`;const s=e.lastChild;s.append(`${i+1}등 ${p.name}`,Object.assign(document.createElement('b'),{textContent:g.title}),Awards.menu(i+1,list.length)[0]);return e}))
 View.confetti(0,3,-cfg.length-10,110);Sound.play('goal');setTimeout(()=>App.scr==='show'&&Sound.music('soft'),1500);$('more').onclick=()=>{Sound.music('');done()};$('end').onclick=()=>{Sound.music('');quit()}
}
function stop(){clearTimeout(timer)}
return {play,stop}
})()
App.boot()
