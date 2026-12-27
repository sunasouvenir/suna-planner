// 우리 반 게임하기: 선생님 화면은 방을 열고 시계와 순서를 맡고, 학생 태블릿은 자기 친구를 달리게 합니다
const Room=(()=>{
const Q=new URLSearchParams(location.search),test=Q.has('test'),clamp=Rules.clamp,MODES=['stand','run','boost','walk','jump','caught','stun','sleep','cheer']
const MAX=30,NAME=/^[가-힣0-9]{1,5}$/,rid=()=>Math.random().toString(36).slice(2,8).padEnd(6,'0'),sec=()=>performance.now()/1000,r1=x=>Math.round(x*10)/10
const keep={get(k){try{return JSON.parse(sessionStorage.getItem('bell.'+k))}catch{return null}},set(k,v){try{sessionStorage.setItem('bell.'+k,JSON.stringify(v))}catch{}}}
let net=null,role='',code='',hostId='',myId='',t0=0,awake=null
// 연결. 선생님은 모두에게 보내고, 학생은 자기만의 통로로 선생님에게만 보냅니다
function connect(on){
 let dead=false,ch=null,sock=null,ups=new Map(),mine=null,ok=false
 if(test){const b=new BroadcastChannel('bell-test-'+code),seen=new Map();b.onmessage=({data:m})=>{if(role==='host'?m.c!=='up':m.c!=='main')return;if(role==='host'){seen.set(m.id,sec());on.up(m.id,m.p)}else on.main(m.p)};const iv=setInterval(()=>{if(role==='host')on.peers(new Set([...seen].filter(a=>sec()-a[1]<3.5).map(a=>a[0])));else b.postMessage({c:'up',id:myId,p:{a:'here'}})},1000);setTimeout(()=>on.status(true),50)
  return {main:p=>b.postMessage({c:'main',p}),up:p=>b.postMessage({c:'up',id:myId,p}),watch(){},forget(){},close(){clearInterval(iv);b.close()},get ok(){return true}}}
 const name='bell-'+code,cf=extra=>({config:{presence:{key:myId,enabled:!!extra},broadcast:{ack:false,self:false}}})
 async function go(){
  if(dead)return;try{sock?.disconnect()}catch{}ups.clear();ok=false
  sock=new RoomClient(room_connection.address.replace('https://','wss://')+'/realtime/v1',{params:{apikey:room_connection.key},timeout:8000})
  const now=sock;ch=sock.channel(name,cf(role==='host'))
  ch.on('broadcast',{event:'g'},({payload})=>{if(role!=='host')on.main(payload)})
  if(role==='host')ch.on('presence',{event:'sync'},()=>on.peers(new Set(Object.entries(ch.presenceState()).filter(([,v])=>v.some?.(x=>x.role==='student')).map(([k])=>k)),Object.entries(ch.presenceState()).some(([k,v])=>k!==myId&&v.some?.(x=>x.role==='host'))))
  const fail=()=>{if(dead||now!==sock)return;ok=false;on.status(false);clearTimeout(go.t);go.t=setTimeout(go,3500)}
  ch.subscribe(async s=>{if(dead||now!==sock)return;if(s==='SUBSCRIBED'){await ch.track({role});if(role==='host'){ok=true;on.status(true)}else{mine=sock.channel(name+'-'+myId,cf(false));mine.subscribe(q=>{if(now!==sock)return;if(q==='SUBSCRIBED'){ok=true;on.status(true)}else if(q!=='CLOSED')fail()})}}else if(s!=='CLOSED')fail()})
 }
 go()
 return {main:p=>ok&&ch.send({type:'broadcast',event:'g',payload:p}),up:p=>ok&&mine.send({type:'broadcast',event:'u',payload:p}),
  watch(id){if(ups.has(id)||!sock)return;const c=sock.channel(name+'-'+id,cf(false));ups.set(id,c);c.on('broadcast',{event:'u'},({payload})=>on.up(id,payload));c.subscribe(s=>{if(s==='CHANNEL_ERROR'||s==='TIMED_OUT')ups.delete(id)})},
  forget(id){const c=ups.get(id);if(c){ups.delete(id);sock.removeChannel(c)}},
  close(){dead=true;clearTimeout(go.t);try{sock.disconnect()}catch{}},get ok(){return ok}}
}
async function stayAwake(){try{awake=await navigator.wakeLock?.request('screen')}catch{}}
document.addEventListener('visibilitychange',()=>{if(role&&!document.hidden)stayAwake()})

/* ───────── 선생님 화면 ───────── */
let kids=new Map(),ph='lobby',round=0,seed=0,calls=[],hits=[],hitNo=0,endAt=0,res=null,online=new Set(),lastSend=0,dirty=false,iv=0,bots=false,showAt=0,blocked=new Set(),linkOk=false,tickerT=[]
const others=()=>bots?Math.max(0,8-kids.size):0
function openHost(){
 role='host';myId=hostId=rid();code=String(1000+Math.floor(Math.random()*9000));kids=new Map();ph='lobby';round=0;blocked=new Set();bots=false;stayAwake();begin();iv=setInterval(beat,100);lobby()
}
function begin(){net=connect({status(ok){linkOk=ok;dirty=true;if(ph==='lobby')lobby();if(!ok)App.note('연결이 끊겨서 다시 잇고 있어요');else App.note('')},
 peers(set,clash){if(clash&&!kids.size&&ph==='lobby'){net.close();code=String(1000+Math.floor(Math.random()*9000));begin();return}for(const id of set)if(!blocked.has(id)&&kids.size<MAX+4)net.watch(id);for(const k of kids.values()){const on=set.has(k.id);if(on)k.seen=sec();k.on=on}online=set;if(ph==='lobby'){for(const [id,k] of kids)if(!k.on&&sec()-k.seen>12){kids.delete(id);net.forget(id)}lobby()}},up:heard})}
function heard(id,m){
 if(blocked.has(id)||!m)return;let k=kids.get(id);if(k){k.seen=sec();k.on=true}
 if(m.a==='hi'){
  if(!NAME.test(m.name)||!(m.pet>=0&&m.pet<PETS.length)||!Array.isArray(m.style))return
  if(!k){if(kids.size>=MAX)return;let n=m.name,i=2;while([...kids.values()].some(q=>q.name===n))n=m.name.slice(0,4)+i++;k={id,name:n,seen:sec(),on:true,t:0};kids.set(id,k)}
  if(ph==='lobby'){k.pet=m.pet|0;k.style=WEAR.map((w,i)=>clamp(m.style[i]|0,0,w.length-1));lobby()}dirty=true;return}
 if(m.a==='r'&&k&&ph==='run'&&m.rd===round){
  const q=Race.all.find(r=>r.id===id);if(!q)return
  k.d=m.d;k.item=m.i;Race.report(id,{d:+m.d||0,v:+m.v||0,l:clamp(m.l|0,0,2),m:MODES[m.m]||'run',s:m.f&1,b:m.f&2,ft:m.ft||0,st:m.st,item:m.i})
  if(m.t&&m.t[0]>k.t){k.t=m.t[0];const kind=clamp(m.t[1]|0,1,3);Race.throwIt(q,kind);flush()}
 }
}
const pack=()=>{const s={h:hostId,ph,rd:round,n:r1((ph==='run'?sec()-t0:0))};if(ph==='run')s.n=Math.round((sec()-t0)*1000)/1000
 if(ph!=='show')s.pl=(ph==='run'?Race.all:[...kids.values()]).map(k=>[k.id,k.name,k.pet,(k.style||[0,0,0]).join('')])
 if(ph==='run'){s.seed=seed;s.c=calls;s.e=endAt&&r1(endAt);s.q=Race.all.map(r=>[r.id,r1(r.d),r1(r.v),r.lane,MODES.indexOf(r.kind==='net'?r.m||'stand':Rules.mode(r)),(r.shield?1:0)|(r.kick?2:0),r.ft?Math.round(r.ft*100)/100:0]);s.x=hits.slice(-5)}
 if(ph==='show')s.res=res;return s}
function flush(){dirty=true;if(sec()-lastSend>.15)beat(true)}
function beat(now){
 const n=kids.size,gap=ph==='run'?Math.max(.3,(n+1)/38):ph==='show'?2:1.5
 if(net&&((dirty||now===true)&&sec()-lastSend>(ph==='run'?.14:.35)||sec()-lastSend>gap)){dirty=false;lastSend=sec();net.main(pack())}
 if(ph==='run'){
  const c=sec()-t0,run=Race.all;if(Race.firstAt&&!endAt){endAt=Race.firstAt+cfg.lastCall;dirty=true;tick(`${cfg.lastCall}초 뒤에 급식실 문이 닫혀요`,true)}
  const wait=run.filter(r=>!r.done&&(r.kind==='bot'||kids.get(r.id)?.on));if(!wait.length)endAt=Math.min(endAt||1e9,c+3);if(endAt&&c>endAt||c>cfg.limit||!run.length)finish()
 }
}
const esc=App=>String(App).replace(/[<>&"]/g,'')
const link=()=>location.origin+location.pathname+`?r=${code}&h=${hostId}`+(test?'&test':'')
let lobbyKey=''
function lobby(){
 const list=[...kids.values()],on=list.filter(k=>k.on),key=JSON.stringify([code,linkOk,bots,list.map(k=>[k.id,k.on,k.pet,k.style])])
 if(App.scr!=='lobby'){App.screen('lobby',`<div class="in"><div class="tray qr"><canvas id="qr"></canvas><div class="code"></div><div id="lobbyState"></div></div><div><h2></h2><div class="crowd"></div><div class="row"><button class="ticket main" id="goRace">종 치기</button><button class="ticket small" id="addBots"></button><button class="plain" id="leave">나가기</button></div></div></div>`);lobbyKey=''
  $('goRace').onclick=race;$('addBots').onclick=()=>{bots=!bots;lobby()};$('leave').onclick=close;App.attract()}
 if(key===lobbyKey)return;lobbyKey=key
 if($('qr').dataset.u!==link()){$('qr').dataset.u=link();drawQR($('qr'),link(),{width:600,margin:2,color:{dark:'#2a1d16',light:'#fffaf0'}},()=>{});document.querySelector('.code').textContent=code}
 $('lobbyState').textContent=linkOk?'카메라로 찍으면 바로 들어와요':'방을 여는 중이에요…'
 document.querySelector('#lobby h2').textContent=on.length?`${on.length}명이 모였어요`:'친구들을 기다리고 있어요'
 $('addBots').textContent=bots?'컴퓨터 친구 빼기':'컴퓨터 친구 넣기';$('goRace').disabled=!(on.length>=2||on.length&&bots)
 const crowd=document.querySelector('.crowd');crowd.replaceChildren(...list.map(k=>{const e=Hud.el('span',k.on?'ready':'',`<img alt="" src="${View.face(k.pet,k.style)}">${esc(k.name)}<button type="button" aria-label="${esc(k.name)} 내보내기">✕</button>`);e.querySelector('button').onclick=()=>{kids.delete(k.id);blocked.add(k.id);net.main({h:hostId,out:k.id});net.forget(k.id);lobby()};return e}))
}
function people(){const a=[...kids.values()].filter(k=>k.on||ph==='run').map(k=>({id:k.id,pet:k.pet,style:k.style,name:k.name,kind:'net'}));for(let i=0,n=others();i<n;i++)a.push({id:'b'+i,pet:(i*4+3)%11,style:[(i+1)%4,(i*2)%3,(i*5+1)%6],name:PETS[(i*4+3)%11],kind:'bot',skill:.25+.09*i});return a}
function race(){
 round++;ph='run';seed=Math.floor(Math.random()*1e9);calls=[];hits=[];endAt=0;res=null;t0=sec()+5;for(const k of kids.values()){k.t=0;k.d=0}
 App.screen('');App.stage=null;Race.start({seed,people:people(),now:-5,hit(k,from,to){hits.push([++hitNo,k,from?.id||'',to.id]);flush()},said(from,to,k){tick(`${esc(from?.name||'')} → ${esc(to.name)} ${['','물풍선','바나나 껍질','졸음 베개'][k]}!`)},goal(r){ranked(r)},look(){tick('토끼 선생님이다!',true)},frame:board})
 tvScreen();dirty=true;beat(true)
}
function ranked(r){const n=Rules.ranking(Race.all).filter(q=>q.done).indexOf(r)+1;if(n<4||n===Race.all.length)tick(`${esc(r.name)} ${n}등 도착!`,n===1);if(n===1)Sound.play('goal')}
function tick(text,big){const box=$('ticker');if(!box)return;const e=Hud.el('span',big?'big':'',text);box.append(e);while(box.children.length>3)box.firstChild.remove();setTimeout(()=>e.remove(),2600)}
function tvScreen(){
 let tv=$('tv');tv?.remove();tv=Hud.el('div');tv.id='tv';tv.innerHTML='<div id="board"></div><div id="ticker"></div><div class="left"></div><div class="btns"><button class="ticket small" id="stopRace">그만 받기</button><button class="ticket main red" id="callT">토끼 선생님 부르기</button></div>';document.body.append(tv)
 $('callT').onclick=()=>{const at=Math.round((sec()-t0+1.1)*100)/100;if(at<2)return;const n=1000+calls.length;calls.push([at,n]);Race.call(at,n);$('callT').disabled=true;setTimeout(()=>{const b=$('callT');if(b)b.disabled=false},7000);flush()}
 $('stopRace').onclick=()=>{endAt=sec()-t0+.1}
}
let boardT=0
function board(now,order){if(sec()-boardT<.5||!$('board'))return;boardT=sec();const top=order.slice(0,5);$('board').replaceChildren(...top.map((r,i)=>Hud.el('div','',`<b>${i+1}</b><img alt="" src="${View.face(r.pet,r.style)}">${esc(r.name)}`)));const left=order.filter(r=>!r.done).length;document.querySelector('#tv .left').textContent=now<0?`${order.length}명이 달려요`:endAt?`문 닫기까지 ${Math.max(0,Math.ceil(endAt-now))}초 · 달리는 중 ${left}명`:`달리는 중 ${left}명`}
function finish(){
 Race.rush(0);const list=Rules.ranking(Race.all).map(r=>({id:r.id,name:r.name,pet:r.pet,style:r.style,ft:r.done?r.ft:0,st:r.st})),a=Awards.give(list)
 res=list.map((p,i)=>{const g=a.got.get(p.id);return [p.id,i+1,g.title,g.why,Math.round(p.ft*100)/100]});ph='show';dirty=true;$('tv')?.remove();Race.stop();Sound.music('');beat(true);Show.play(list,a,()=>{ph='lobby';dirty=true;Race.stop();lobby()},close)
}
function close(){clearInterval(iv);net?.main?.({h:hostId,bye:1});setTimeout(n=>n?.close(),300,net);net=null;role='';$('tv')?.remove();Show.stop();Race.stop();App.cover()}

/* ───────── 학생 태블릿 ───────── */
let info=null,st=null,base=1e9,myRound=0,lastHit=0,sent=0,throwC=[0,0],got=null,left=0,heardAt=0,quit=false
function openStudent(r,h){role='student';code=r;hostId=h||'';myId=keep.get('id'+code)||rid();keep.set('id'+code,myId);info=keep.get('me'+code);Sound.set(false,true);quit=false
 App.screen('load2','');App.attract();net=connect({status(ok){if(ok)hello();App.note(ok?'':'연결하고 있어요…')},main:told});iv=setInterval(pulse,100);heardAt=sec();if(info)waiting('선생님을 기다리고 있어요');else pickMe()}
function pickMe(){App.pick({title:'누구로 달릴까요?',name:info?.name??'',go:'입장하기',done(p){if(!NAME.test(p.name))return '이름은 한글이나 숫자로 1~5글자예요';info=p;keep.set('me'+code,info);hello();waiting('친구들을 기다리고 있어요')}})}
function hello(){if(info)net?.up({a:'hi',name:info.name,pet:info.pet,style:info.style})}
function waiting(text){App.screen('wait',`<div class="in"><h2>${text}</h2><p>종이 울리면 바로 달려요</p><button class="ticket small" id="change">친구 바꾸기</button> <button class="ticket small" id="howTo">달리는 법</button></div>`);$('change').onclick=pickMe;$('howTo').onclick=()=>App.how(()=>waiting(text));App.me=info;App.stage=App.posing}
const mine=()=>st?.pl?.some(p=>p[0]===myId)
function told(s){
 if(quit||!s||hostId&&s.h!==hostId)return;hostId||=s.h;heardAt=sec();if(s.out){if(s.out===myId){quit=true;keep.set('me'+code,null);leave('선생님이 방에서 내보냈어요')}return}if(s.bye){quit=true;leave('선생님이 방을 닫았어요');return}
 const was=st;st=s
 if(s.ph==='run'){
  const off=sec()-s.n;if(s.rd!==myRound&&(was?.rd!==s.rd||was?.ph!=='run'))base=off;base=Math.min(base,off)
  if(s.rd!==myRound){if(!mine()){if(info&&App.scr!=='pick'&&!waiting.late){waiting.late=1;waiting('지금 달리는 중이에요. 다음 판에 함께해요')}return}startMe(s)}
  for(const c of s.c||[])if(!Race.plan.some(e=>e.n===c[1])&&!startMe.calls.has(c[1])){startMe.calls.add(c[1]);Race.call(c[0],c[1])}
  for(const q of s.q||[])if(q[0]!==myId)Race.report(q[0],{d:q[1],v:q[2],l:q[3],m:MODES[q[4]],s:q[5]&1,b:q[5]&2,ft:q[6]})
  for(const [n,k,f,t] of s.x||[])if(n>lastHit){lastHit=n;const to=Race.all.find(r=>r.id===t);if(to)Race.shot(k,Race.all.find(r=>r.id===f),to)}
 }else{waiting.late=0
  if(s.ph==='show'&&myRound===s.rd&&s.res&&App.scr!=='result'){const a=s.res.find(x=>x[0]===myId);if(a){Race.stop();App.result({rank:a[1],total:s.res.length,title:a[2],why:a[3],ft:a[4],pet:info.pet,style:info.style,people:[],wait:true})}}
  if(s.ph==='lobby'&&info&&(App.scr==='result'||Race.on&&Race.me||App.scr==='')){Race.stop();waiting('다음 종을 기다리고 있어요')}
  if(s.ph==='lobby'&&info&&App.scr!=='pick'&&!mine())if(sec()-sent>1){sent=sec();hello()}
 }
}
function startMe(s){
 myRound=s.rd;throwC=[0,0];got=null;lastHit=Math.max(0,...(s.x||[]).map(x=>x[0]));startMe.calls=new Set((s.c||[]).map(c=>c[1]));App.screen('');App.stage=null
 const n=sec()-base,ps=s.pl.map(p=>({id:p[0],name:p[1],pet:p[2],style:[...p[3]].map(Number),kind:p[0]===myId?'me':'net'}))
 Race.start({seed:s.seed,calls:s.c,people:ps,now:n,quiet:!Sound.on,auto:Q.has('auto'),send(m){if(m.k){throwC=[throwC[0]+1,m.k];report()}},goal(r){if(r===Race.me)report()}})
 const old=s.q?.find(q=>q[0]===myId);if(old&&n>2){const me=Race.me;me.d=Math.max(-3,old[1]);if(old[6]){me.done=true;me.ft=old[6]}}
}
function report(){const r=Race.me;if(!r||!net)return;sent=sec();net.up({a:'r',rd:myRound,d:r1(r.d),v:r1(r.v),l:r.lane,m:MODES.indexOf(Rules.mode(r)),f:(r.shield?1:0)|(r.kick&&r.boost>0?2:0),ft:r.done?Math.round(r.ft*100)/100:0,i:r.item,st:r.st,t:throwC})}
function pulse(){
 if(!net)return;const n=st?.pl?.length||1
 if(Race.on&&Race.me&&st?.ph==='run'){const m=Rules.mode(Race.me),key=m==='stun'||m==='caught'||m==='walk';if(key!==pulse.k&&sec()-sent>.3||sec()-sent>Math.max(.4,n/21)){pulse.k=key;report()}
  if(Race.me.done&&!pulse.told){pulse.told=1}}
 else if(info&&!mine()&&sec()-sent>1.6){sent=sec();hello()}
 if(sec()-heardAt>7&&!quit)App.note('선생님 화면을 찾고 있어요…');else if(net.ok)App.note('')
}
function leave(text){clearInterval(iv);net?.close();net=null;role='';Race.stop();App.note('');App.cover(text)}
return {openHost,openStudent,get role(){return role},clock(){return role==='host'&&ph==='run'?sec()-t0:role==='student'&&st?.ph==='run'&&myRound===st.rd?sec()-base:null},test,get code(){return code},get link(){return link()},get kids(){return kids}}
})()
