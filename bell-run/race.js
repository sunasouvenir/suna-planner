// 한 판의 진행: 시계, 달리는 친구들, 아이템, 카메라, 달리는 동안의 화면 글자
const $=id=>document.getElementById(id)
const josa=(w,a,b)=>{const c=w.charCodeAt(w.length-1)-0xac00;return w+(c>=0&&c<11172&&c%28?a:b)}
const Race=(()=>{
const {clamp,LANE}=Rules,sin=Math.sin,cos=Math.cos,PI=Math.PI
let C,plan=[],all=[],me=null,now=0,on=false,order=[],o={},shots=[],seen=null,firstAt=0,zone=-1,ticks=0,muted=false,bump=0,cut=null,said={},lastN=-9
// people: [{id,pet,style,name,kind:'me'|'bot'|'net',skill}]
function start(opt){
 o=opt;C=Rules.course(o.seed);plan=Rules.watchPlan(o.seed);for(const c of o.calls||[])plan=Rules.call(plan,c[0],c[1])
 View.clear();View.load(C);all=o.people.map((p,i)=>{const r=Rules.runner(p.id,p);r.no=i;r.lane=i%3;r.x=(r.lane-1)*LANE;r.d=-3-1.7*Math.floor(i/3);r.slot=0;if(p.kind==='bot')r.think=Rules.brain(p.skill??.6,o.seed+i*977);return r})
 me=all.find(r=>r.kind==='me')||null;if(me){me.lane=1;me.x=0;me.d=-3;me.slot=0;all.filter(r=>r!==me).forEach((r,i)=>{r.lane=[0,2,1][i%3];r.x=(r.lane-1)*LANE;r.d=-3+(r.kind==='bot'?1.5*Math.floor(i/3)+(i%3>1?1.9:.6):0)})}
 now=o.now??-4;on=true;shots=[];seen=null;firstAt=0;zone=-1;order=all.slice();said={};cut=null;lastN=now>.5?0:-9;ranks()
 all.filter(r=>r!==me).forEach((r,i)=>{r.slot=(i%2?1:-1)*(1.55+1.35*(Math.floor(i/2)%4));r.row=Math.floor(i/8)})
 for(const r of all)body(r);Hud.start(all,me,o)
}
const body=r=>View.actor(r.id,r.pet,r.style,r===me&&!o.tagMe?'':r.name,r===me)
function join(p){if(all.some(r=>r.id===p.id))return;const r=Rules.runner(p.id,p);r.lane=1;r.slot=2;r.row=0;all.push(r);body(r)}
function ranks(){order=Rules.ranking(all);order.forEach((r,i)=>{r.rank=i+1;r.frac=all.length>1?i/(all.length-1):0;if(now>8&&!r.done)r.worst=Math.max(r.worst||0,r.rank);r.st.climb=Math.max(0,(r.worst||0)-r.rank)})}
function play(n){if(o.quiet)return;Sound.play(n)}
// 아이템 던지기
function throwIt(r,k){
 if(o.send&&r===me){r.item=0;r.st.shots++;o.send({k});play('throw');Hud.item(r);return}
 const to=Rules.target(all,r,now);if(!to){if(r===me)Hud.toast('지금은 맞힐 친구가 없어요');return}
 r.item=0;r.st.shots++;to.safe=now+(o.hit?9:3);o.hit?.(k,r,to);shot(k,r,to)
}
function shot(k,from,to){ // 날아가는 모습. 다 날아가면 맞습니다
 const m=Props.mesh(['','balloon','banana','pillow'][k]);View.scene.add(m);const mine=to===me,far=!from||Math.abs(from.d-to.d)>26
 shots.push({k,from,to,m,t:0,dur:mine?.95:.7,x0:far?to.x+2:from.x,d0:far?to.d-13:from.d})
 if(from===me)play('throw');if(mine){Hud.toast(josa(from?.name||'누군가','이','가')+' '+['','물풍선을','바나나 껍질을','졸음 베개를'][k]+' 던졌어요!','warn');play('throw')}
 o.said?.(from,to,k)
}
function flying(dt){for(let i=shots.length-1;i>=0;i--){const s=shots[i],u=Math.min(1,(s.t+=dt)/s.dur),t=s.to;s.m.position.set(s.x0+(t.x-s.x0)*u,1.1+3.1*sin(PI*u)+.5*u,-(s.d0+(t.d+.2-s.d0)*u));s.m.rotation.set(s.t*8,s.t*5,0);s.m.visible=View.far(s.m.position)>3.4;if(u<1)continue
  View.scene.remove(s.m);shots.splice(i,1)
  if(t.kind==='net'){land(t,s.k,!t.shield);continue}
  const got=Rules.strike(t,s.k,s.from?.id);land(t,s.k,got==='hit');if(t===me&&s.n)o.send?.({got,n:s.n})}}
const COL=[0,['#5ab4ee','#a9dcfa','#ffffff'],['#ffd43b','#fff1a8'],['#ffffff','#cfe0f5']]
function land(r,k,hit){if(!near(r))return;View.puff(r.x,1.4,-r.d,hit?COL[k]:['#ff7a5c','#fffaf0'],16,3.6,.6,.13)}
const near=r=>Math.abs(r.d-focusD)<45
let focusD=0
// 달리는 동안 생긴 일
function events(r){
 for(const f of r.fx){
  if(r!==me){if(near(r)){if(f.k==='hit')View.puff(r.x,.8,-r.d,['#ffd23e','#fffaf0'],8,3,.5,.1);if(f.k==='goal')View.confetti(r.x,2.4,-r.d,14)}if(f.k==='goal'){firstAt||=r.ft;o.goal?.(r)}continue}
  const w=View.world
  if(f.k==='side')play('side');else if(f.k==='jump')play('jump');else if(f.k==='land'){play('land');View.puff(r.x,.06,-r.d,'#f4ead4',4,1.6,.35,.1)}
  else if(f.k==='hit'){bump=1;View.shake(.9);View.puff(r.x,1,-r.d-.5,['#ffd23e','#fffaf0','#ffb28a'],14,4,.6,.13);play(f.o==='banana'?'slip':'hit')}
  else if(f.k==='nudge')w.kick(f.o,now,false,r.x);else if(f.k==='smash'){w.kick(f.o,now,true,r.x);View.shake(.4);View.puff(r.x,1,-r.d-1,['#ffd23e','#fffaf0'],9,5,.5,.12);play('smash')}
  else if(f.k==='milk'){play('milk');Hud.pop('milk')}else if(f.k==='item'){play('item');Hud.item(r);View.puff(r.x,1,-r.d,['#ffcf33','#fffaf0'],10,3,.5,.1)}else if(f.k==='extra')play('item')
  else if(f.k==='boost'){play('boost');View.shake(.3);Hud.toast(f.kick?'킥보드 출발!':'요구르트 파워!','good')}
  else if(f.k==='shield'){play('shield');Hud.toast('우산을 폈어요. 한 번 막아 줘요','good');Hud.item(r)}
  else if(f.k==='block'){play('block');Hud.toast('우산으로 막았어요!','good')}
  else if(f.k==='struck'){play(['','splash','slip','yawn'][f.kind]);if(f.kind===1){Hud.wet();View.shake(.5)}}
  else if(f.k==='close'){play('close');Hud.toast('아슬아슬 통과! 요구르트 +3','good')}
  else if(f.k==='caught'){play('caught');View.shake(.5)}
  else if(f.k==='goal'){firstAt||=r.ft;ranks();play('goal');Sound.music('');View.confetti(r.x,2.6,-r.d-3,70);Hud.goal(r);o.goal?.(r)}
 }
 r.fx.length=0
}
// 멀리서 온 친구: 받은 빠르기로 이어 달리게 하고, 장애물은 알아서 피하는 것처럼 보여 줍니다
function report(id,q){const r=all.find(r=>r.id===id);if(!r)return;Object.assign(r,{td:q.d,tv:q.v,tl:q.l,at:now,m:q.m,shield:!!q.s,kick:!!q.b&&q.m==='boost'});if(q.ft&&!r.done){r.done=true;r.ft=q.ft;r.d=Math.max(r.d,cfg.length);firstAt=firstAt?Math.min(firstAt,q.ft):q.ft;r.fx.push({k:'goal'})}if(q.st)r.st={...q.st,climb:r.st.climb};if(q.item!=null)r.item=q.item}
function drift(r,dt){
 if(r.done){Rules.step(r,dt,now,C,plan);return}
 if(r.td==null)return
 const age=Math.min(2.6,now-r.at),goal=Math.min(cfg.length-.5,r.td+(r.tv||0)*age),e=goal-r.d;r.v=r.tv||0;if(Math.abs(e)>30)r.d=goal;else r.d+=Math.max(-.2,(r.v+e*2.2)*dt)
 const m=r.m;if(r.v>5&&m!=='stun'&&m!=='caught'){while(r.oi<C.obs.length&&C.obs[r.oi].d<r.d-1)r.oi++;const q=C.obs[r.oi];r.lane=r.tl??r.lane;if(q&&m!=='boost'){const a=Rules.place(q,r.d,now).d-r.d;if(a<r.v*.5){const row=C.obs.filter(x=>x.row===q.row),hit=row.find(x=>x.wide||x.lane===r.lane);if(hit&&(hit.low||q.kind==='robot')){if(a<r.v*.3&&a>0&&r.y<=0&&!r.up){r.up=true;r.vy=7.7}}else if(hit)r.lane=[0,2,1].find(l=>!row.some(x=>x.lane===l))??r.lane}}}else r.lane=r.tl??r.lane
 if(r.up){r.vy-=23.5*dt;r.y+=r.vy*dt;if(r.y<=0){r.y=0;r.up=false}}r.x+=clamp((r.lane-1)*LANE-r.x,-12*dt,12*dt)
}
const look=r=>r.kind==='net'&&!r.done?(r.up?'jump':r.m==='run'&&r.v<1?'stand':r.m||'stand'):Rules.mode(r)
function tick(dt,clock){
 if(!on)return;if(clock!=null)now=clock;else now+=dt
 const n=Math.floor(now);if(now<0&&n!==lastN){lastN=n;if(n>=-3)Hud.count(-n),play('ding'+-n)}if(now>=0&&lastN<0){lastN=0;Hud.count(0);play('go');if(!o.quiet)setTimeout(()=>on&&!App.scr&&!(me&&me.done)&&Sound.music('run'),620)}
 if(now>=0){
  const k=Math.max(1,Math.ceil(dt/.0175)),h=dt/k
  for(let i=0;i<k;i++){const t=now-dt+h*(i+1);for(const r of all){if(r.kind==='net'){drift(r,h);continue}
   if(r.kind==='bot'){r.pace=me?1+clamp((me.d-r.d)/420,-.055,.06):1;const q=r.think(r,t,C,plan);if(q)throwIt(r,q)}else if(o.auto){const q=(r.think??=Rules.brain(1,o.seed+5))(r,t,C,plan);if(q)throwIt(r,q)}
   Rules.step(r,h,t,C,plan)}}
  if(++ticks%3===0)ranks();for(const r of all)events(r);flying(dt);watch()
 }
 o.tick?.(now)
}
// 선생님이 나타나고 사라지는 순간
function watch(){
 const w=Rules.watching(plan,now)
 if(!w){if(seen){const s=seen;seen=null;if(!s.e.fake&&s.look){Hud.watch('gone',me);if(!(me&&me.done)&&!o.quiet)Sound.music(now>45?'rush':'run')}else if(me&&!me.done)Hud.watch('fake')}return}
 if(!seen||seen.e.n!==w.e.n){const lead=me||order.find(r=>!r.done)||order[0];seen={e:w.e,look:false,d:clamp(lead.d+Math.max(16,lead.v*1.25)+9,0,cfg.length-3)};if(!(me&&me.done)){play('door');Hud.watch('door',me)}}
 if(w.look&&!seen.look){seen.look=true;if(!(me&&me.done)){Sound.music('');play('look');Hud.watch('look',me)}o.look?.(w.e)}
 if(me&&!me.done&&me.d<cfg.length-14)seen.d=Math.max(seen.d,me.d+9)
 if(seen.look)Hud.watch(w.strict?'strict':'look',me)
}
function use(){if(!on||!me||now<0||me.done||!me.item)return;const k=Rules.use(me);if(k)throwIt(me,k);Hud.item(me)}
function steer(d){if(on&&me&&now>=0)Rules.steer(me,d)}
function jump(){if(on&&me&&now>=0)Rules.jump(me)}
function walk(v){if(me)me.walk=v&&on&&now>=0&&!me.done}
// 큰 화면 중계 카메라
function tv(){
 const run=order.filter(r=>!r.done),L=cfg.length
 if(now<0){const u=clamp((now+4)/4,0,1),a=PI*(1-Cast.smooth(.1,.95,u));View.place([sin(a)*6.5,2.2+1.2*u,3+2+cos(a)*8.5],[0,1.2,3-2*u],58,1);return -d0()}
 const pickIt=()=>{const w=seen?.look?'teacher':null;if(w)return {type:'chase',r:run[0]||order[0],till:now+3,w};const lead=run[0]||order[0];if(L-lead.d<70&&!lead.done)return {type:'goal',r:lead,till:now+9};const x=Math.random(),r=x<.45?lead:x<.75?run[Math.floor(run.length/2)]||lead:run[Math.min(run.length-1,1+Math.floor(Math.random()*run.length))]||lead;return {type:Math.random()<.68?'chase':'front',r,till:now+5+2*Math.random()}}
 if(!cut||now>cut.till||cut.type!=='goal'&&cut.r.done||seen?.look&&!cut.w||!seen?.look&&cut.w){cut=pickIt();cut.fresh=1}
 const r=cut.r,k=cut.fresh?1:.12;cut.fresh=0
 if(cut.type==='goal'){View.place([3.1,3,-L-9],[-.6,1.2,-Math.min(L+2,Math.max(r.d,L-34))],50,k);return Math.min(L,r.d)}
 if(cut.type==='front'){View.place([r.x*.4+1.9,2.5,-r.d-(cut.w?10:8.2)],[r.x*.5,1.1,-r.d+2],54,1);return r.d-6}
 View.place([r.x*.4+1.1,3.5,-r.d+7.4],[r.x*.5,1.1,-r.d-5],62,1);return r.d
}
const d0=()=>3
function draw(t,dt){
 if(!on)return;let f
 if(!me)f=tv();else if(now<0){const u=clamp((now+3.9)/3.5,0,1),e=Cast.smooth(0,1,u),a=PI*(1-e)*.97,p=innerWidth<innerHeight;View.place([sin(a)*3.1,1.9+1.15*e+1.7*sin(PI*e),3+cos(a)*(p?6.9:5.7)-5.6*(1-e)],[0,1.15+(p?-.6*e:0),1-4.5*e],54+6*e,1);f=-3}
 else if(me.done){f=me.d;const u=clamp((now-me.ft)/1.2,0,1);View.place([me.x*.6,3.05-.55*u,-me.d+5.7+.6*u],[me.x*.7,1.15+.25*u,-me.d-6.5+3*u],60-4*u,.2)}
 else{f=me.d;View.chase(me.d,me.x,{y:me.y,boost:me.boost>0,look:seen?.look})}
 focusD=f;let vis=0,rear=0
 for(const r of order){const a=body(r);let off=0,show=r.d>f-24&&r.d<f+72
  let d=r.d,tag=true;if(r.done&&r.row)d+=r.row*1.7*clamp((r.d-cfg.length)/12,0,1)
  if(me&&r!==me&&!me.done){ // 바로 옆이나 뒤에 있는 친구는 나를 가리지 않게 비켜서 그립니다
   if(r.kind==='net'&&d<34)d+=(1+(r.no*3)%5*.95)*(1-Math.max(0,d+3)/37)
   const g=d-me.d,x=r.x-me.x,side=x>.4?1:x<-.4?-1:me.x>1?-1:me.x<-1?1:r.no%2?1:-1,want=clamp(me.x+side*(g<-.6?2.35:1.15),-3.3,3.3)-r.x
   if(g<2.8){const k=clamp(g>0?1-g/2.8:1,0,1);if(g<-.6||Math.abs(x)<1.15)off=want*Cast.smooth(0,1,k);if(g<-.8&&(g<-6.5||++rear>2))show=false;tag=g>1.2}
   if(show&&++vis>(View.lite?5:9))show=false
  }else if(!me&&!r.done){off=((r.no*7)%5-2)*.2;if(all.length>6)d+=(Math.floor(r.no/3)-all.length/6)*1.15*(1-clamp((d+3)/60,0,1));tag=all.length<13||r.rank<6||r===cut?.r}
  else if(!me)tag=all.length<13||r.rank<6
  else if(!r.done&&r!==me)off=((r.no*5)%7-3)*.3
  a.off=(a.off??off)+(off-(a.off??off))*.16;off=a.off
  const m=look(r);View.show(a,{d,x:r.x,y:r.y,v:r.v,mode:m,shield:r.shield,kick:r.kick&&m==='boost',sleepy:r.sleep>0},t+r.no,{visible:show,off,tag,dust:show&&r.d>f-8})}
 const w=Rules.watching(plan,now);View.teacher(on&&now>=0&&w&&seen?w:null,seen?.d||0,t)
 View.render(f,now,dt,me,me?10:26);if(me)Hud.frame(me,now,all,order,seen);else o.frame?.(now,order,seen)
}
function call(at,n){plan=Rules.call(plan,at,n)}
function stop(){on=false;for(const s of shots)View.scene.remove(s.m);shots=[];Hud.stop()}
// 남은 친구들의 도착 시간을 빨리 계산합니다
function rush(max=60){if(!on)return;let g=0;while(g<max*30&&all.some(r=>!r.done&&r.kind==='bot')&&now<cfg.limit){g++;now+=1/30;for(const r of all){if(r.kind==='net'||r===me)continue;const q=r.think(r,now,C,plan);if(q)r.item=0;Rules.step(r,1/30,now,C,plan);r.fx.length=0}}for(const r of all)if(!r.done){r.ft=0}ranks()}
return {start,stop,tick,draw,throwIt,use,steer,jump,walk,call,shot,report,join,rush,josa,
 get on(){return on},get me(){return me},get all(){return all},get order(){return order},get now(){return now},get plan(){return plan},get firstAt(){return firstAt},get course(){return C},get seen(){return seen}}
})()
