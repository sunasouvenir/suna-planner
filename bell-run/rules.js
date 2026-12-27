// 달리기 규칙. 혼자 달리기, 우리 반 게임, 함께 뛰는 컴퓨터 친구가 모두 이 파일을 씁니다. 화면은 다루지 않습니다
// 오래된 태블릿을 위한 채움
if(!Array.prototype.at)Array.prototype.at=function(i){return this[i<0?this.length+i:i]}
if(typeof CanvasRenderingContext2D!=='undefined'&&!CanvasRenderingContext2D.prototype.roundRect)CanvasRenderingContext2D.prototype.roundRect=function(x,y,w,h,r){r=Math.min(r,w/2,h/2);this.moveTo(x+r,y);this.arcTo(x+w,y,x+w,y+h,r);this.arcTo(x+w,y+h,x,y+h,r);this.arcTo(x,y+h,x,y,r);this.arcTo(x,y,x+w,y,r);this.closePath()}
const Rules=(()=>{
const LANE=2,ITEMS=['','물풍선','바나나 껍질','졸음 베개','우산','킥보드']
const ZONES=[{at:0,name:'교실 복도'},{at:240,name:'미술실 앞'},{at:430,name:'운동장 옆길'},{at:690,name:'급식실 앞'}]
const zoneAt=d=>{let z=0;ZONES.forEach((q,i)=>{if(d>=q.at*cfg.length/900)z=i});return z}
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x))
function rng(seed){let a=seed>>>0;return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
// 장애물. low는 뛰어넘을 수 있고, wide는 세 줄을 다 막아서 꼭 뛰어야 합니다
const KIND={desk:{},easel:{},vault:{},cart:{},trays:{},bucket:{low:1},puddle:{low:1},paint:{low:1},cone:{low:1},crate:{low:1},mop:{low:1,wide:1},hurdle:{low:1,wide:1},ball:{low:1,move:1},robot:{low:1,move:1}}
const TALL=[['desk'],['easel','desk'],['vault'],['cart','trays']],LOW=[['bucket','puddle'],['paint','bucket'],['cone'],['crate','puddle']]
function course(seed){
 const R=rng(seed),L=cfg.length,obs=[],milk=[],box=[];let d=34,id=0,row=0,lastFree=1,nextBox=70,wide=0
 const pick=a=>a[Math.floor(R()*a.length)],gate=x=>ZONES.some(z=>z.at&&Math.abs(x-z.at*L/900)<7)
 const add=(kind,d,lane)=>obs.push({id:id++,kind,d,lane,row,ph:R()*6.28,...KIND[kind]})
 while(d<L-22){
  const p=d/L,gap=23-7*p+3*R();d+=gap;if(gate(d))d+=9;if(d>L-22)break
  row++;const z=zoneAt(d),r=R();let free=[0,1,2],bar=false
  if(p>.1&&wide<=0&&r<.17){add(z===2?'hurdle':'mop',d,1);bar=true;wide=3}
  else if(p>.14&&r<.36){if(z===2||R()<.45){const l=Math.floor(R()*3);add('ball',d,l);free=free.filter(q=>q!==l)}else{add('robot',d,1);free=[0,2]}}
  else{const two=R()<.3+.35*p;let open=Math.floor(R()*3);if(two&&open===lastFree&&R()<.6)open=(open+1+Math.floor(R()*2))%3
   const shut=two?[0,1,2].filter(q=>q!==open):[open];shut.forEach(l=>add(R()<.55?pick(TALL[z]):pick(LOW[z]),d,l));free=two?[open]:[0,1,2].filter(q=>q!==open)}
  wide--;const l=pick(free);lastFree=l
  if(d>nextBox&&!bar){for(let q=0;q<3;q++)box.push({id:id++,d:d-gap*.5,lane:q});nextBox=d+88+22*R()}
  else if(R()<.74){ // 요구르트 줄은 다음 장애물을 피하는 길로 안내합니다
   if(bar)for(let k=-2;k<3;k++)milk.push({id:id++,d:d+k*1.7,lane:l,y:.75+Math.max(0,1.15-.27*k*k)})
   else for(let k=0;k<5;k++)milk.push({id:id++,d:d-gap*.5+(k-1)*1.7,lane:l,y:.6})
  }
 }
 return {seed,obs,milk,box}
}
// 장애물의 지금 자리. rd는 보는 사람이 달린 거리
function place(o,rd,t){
 let d=o.d,x=(o.lane-1)*LANE,roll=0
 if(o.kind==='ball'){const near=clamp(46-(o.d-rd),0,70);d=o.d-near*.3;roll=near*.3}
 if(o.kind==='robot')x=LANE*1.05*Math.sin(t*1.25+o.ph)
 return {d,x,roll}
}
// 선생님이 나타나는 때: at에 나타나 dur 동안 지켜봅니다. fake는 문만 열어 봅니다
function watchPlan(seed){const R=rng(seed^0x5bd1e995),list=[];let t=7.5+2.5*R();for(let n=0;t<cfg.limit;n++){const heat=Math.min(1,t/80),fake=n>0&&R()<cfg.fake&&!(list.at(-1)?.fake),dur=fake?.55:cfg.watch[0]+(cfg.watch[1]-cfg.watch[0])*R();list.push({n,at:t,dur,fake});t+=dur+(cfg.rest[0]+(cfg.rest[1]-cfg.rest[0])*R())*(1-.25*heat)}return list}
// 선생님이 직접 부르면 가까운 예정은 뒤로 물러납니다
function call(list,at,n){const dur=2.3;return [...list.filter(e=>e.at+e.dur<at-.6||e.at>at+dur+2.5),{n,at,dur,fake:false,called:true}].sort((a,b)=>a.at-b.at)}
const WARN=.5
function watching(list,t){for(const e of list)if(t>=e.at-WARN&&t<e.at+e.dur)return {e,look:t>=e.at&&!e.fake,strict:!e.fake&&t>=e.at+cfg.grace,u:t-e.at};return null}

function runner(id,data={}){return {id,...data,d:-3,v:0,x:0,lane:1,y:0,vy:0,air:false,walk:false,flow:0,boost:0,gauge:0,item:0,itemId:0,shield:false,stun:0,caught:0,sleep:0,wet:0,safe:0,inv:0,done:false,ft:0,seenLook:-1,near:0,fx:[],gone:new Set(),oi:0,mi:0,bi:0,pace:1,rank:1,frac:0,st:{caught:0,bump:0,milk:0,shots:0,took:0,close:0,jump:0,boost:0,block:0,climb:0}}}
const mode=r=>r.done?(r.d>cfg.length+11.5?'cheer':'run'):r.caught>0?'caught':r.stun>0?'stun':r.air?'jump':r.walk?'walk':r.sleep>0?'sleep':r.boost>0?'boost':r.v>1?'run':'stand'
const free=r=>!r.done&&r.caught<=0&&r.stun<=0
function steer(r,dir){if(!free(r)||r.walk)return false;const l=clamp(r.lane+dir,0,2);if(l===r.lane)return false;r.lane=l;r.fx.push({k:'side'});return true}
function jump(r){if(!free(r)||r.air||r.walk)return false;r.air=true;r.vy=7.7;r.st.jump++;r.fx.push({k:'jump'});return true}
function trip(r,k){r.stun=.95;r.inv=1.9;r.flow*=.35;r.air=false;r.boost=0;r.fx.push({k:'hit',o:k})}
function strike(r,kind,from){ // 아이템에 맞았습니다
 if(r.done)return 'done'
 if(r.shield){r.shield=false;r.st.block++;r.safe=r.now+5;r.fx.push({k:'block',kind,from});return 'block'}
 r.st.took++;r.safe=r.now+9;if(kind===1)r.wet=3.4;if(kind===2)trip(r,'banana');if(kind===3){r.sleep=3;r.boost=0}r.fx.push({k:'struck',kind,from});return 'hit'
}
// 뒤에 있을수록 따라잡는 아이템이, 앞에 있을수록 지키는 아이템이 잘 나옵니다. frac은 0이 1등
function luck(frac,x){const w=frac<.15?[.2,.25,.05,.5,0]:frac<.6?[.3,.25,.22,.13,.1]:[.22,.12,.18,.08,.4];let s=0;for(let i=0;i<5;i++){s+=w[i];if(x<s)return i+1}return 1}
function use(r){ // 자기에게 쓰는 것은 바로 쓰고, 던지는 것은 종류를 돌려줍니다
 const k=r.item;if(!k||r.done||r.caught>0)return 0;if(k===4){r.item=0;r.shield=true;r.fx.push({k:'shield'});return 0}if(k===5){r.item=0;r.boost=Math.max(r.boost,2.7);r.stun=0;r.inv=.4;r.kick=true;r.st.boost++;r.fx.push({k:'boost',kick:true});return 0}
 return k
}
// 바로 앞 친구를 맞힙니다. 앞에 아무도 없으면 바로 뒤 친구
function target(list,me,now){const ok=list.filter(q=>q!==me&&!q.done&&(q.safe||0)<=now);const f=ok.filter(q=>q.d>=me.d).sort((a,b)=>a.d-b.d)[0];return f||ok.sort((a,b)=>b.d-a.d)[0]||null}
function step(r,dt,now,C,plan,rnd=Math.random){
 r.now=now;const L=cfg.length
 if(r.done){r.v+=((r.d>L+7?0:7)-r.v)*Math.min(1,dt*3.2);r.d=Math.min(L+12,r.d+Math.max(r.v,r.d>L+7?1.4:0)*dt);r.y=Math.max(0,r.y-dt*4);r.x+=((r.slot??0)-r.x)*Math.min(1,dt*3);return}
 for(const k of ['stun','caught','sleep','wet','inv'])if(r[k]>0)r[k]=Math.max(0,r[k]-dt)
 // 선생님
 const w=watching(plan,now)
 if(w&&!w.e.fake){
  if(w.look&&!w.strict&&r.walk&&r.seenLook!==w.e.n){r.seenLook=w.e.n;if(w.u>cfg.grace*.62){r.st.close++;gain(r,3);r.fx.push({k:'close'})}}
  if(w.strict&&!r.walk&&r.caught<=0&&r.stun<=0&&r.d>0){r.caught=Math.max(2,w.e.dur-w.u+.7);r.seenLook=w.e.n;r.st.caught++;r.flow*=.3;r.boost=0;r.air=false;r.fx.push({k:'caught'})}
 }
 // 빠르기
 const held=r.caught>0||r.stun>0,run=cfg.run[0]+(cfg.run[1]-cfg.run[0])*Math.min(1,r.flow/cfg.warm)
 let want=held?0:r.walk?cfg.walk:r.boost>0?cfg.rocket:run*r.pace*(r.sleep>0?.5:1)*(r.wet>0?.92:1)
 if(!held&&!r.walk){r.flow+=dt;if(r.boost>0){r.boost=Math.max(0,r.boost-dt);if(!r.boost){r.kick=false;r.inv=Math.max(r.inv,.5)}}}
 r.v+=clamp(want-r.v,-(held?46:34)*dt,(r.boost>0?40:17)*dt)
 r.d+=r.v*dt
 const tx=(r.lane-1)*LANE;r.x+=clamp(tx-r.x,-13*dt,13*dt)
 if(r.air){r.vy-=23.5*dt;r.y+=r.vy*dt;if(r.y<=0){r.y=0;r.air=false;r.vy=0;r.fx.push({k:'land'})}}else r.y=Math.max(0,r.y-9*dt)
 // 부딪힘
 while(r.oi<C.obs.length&&C.obs[r.oi].d<r.d-16)r.oi++
 for(let i=r.oi;i<C.obs.length&&C.obs[i].d<r.d+22;i++){const o=C.obs[i];if(r.gone.has(o.id))continue;const q=place(o,r.d,now)
  if(Math.abs(q.d-r.d)>.8||!o.wide&&Math.abs(q.x-r.x)>1.02||o.low&&r.y>.42)continue
  r.gone.add(o.id);if(r.boost>0){r.fx.push({k:'smash',o:o.id});continue}if(r.walk||r.inv>0||held){r.fx.push({k:'nudge',o:o.id});continue}
  r.st.bump++;trip(r,o.kind);r.fx.push({k:'nudge',o:o.id});break
 }
 while(r.mi<C.milk.length&&C.milk[r.mi].d<r.d-3)r.mi++
 for(let i=r.mi;i<C.milk.length&&C.milk[i].d<r.d+1.2;i++){const m=C.milk[i];if(r.gone.has(m.id)||Math.abs(m.d-r.d)>1.1||Math.abs((m.lane-1)*LANE-r.x)>1.05||Math.abs(m.y-.6-r.y)>.95)continue;r.gone.add(m.id);r.st.milk++;r.fx.push({k:'milk',id:m.id});gain(r,1)}
 while(r.bi<C.box.length&&C.box[r.bi].d<r.d-3)r.bi++
 for(let i=r.bi;i<C.box.length&&C.box[i].d<r.d+1;i++){const b=C.box[i];if(r.gone.has(b.id)||Math.abs(b.d-r.d)>1||Math.abs((b.lane-1)*LANE-r.x)>1.1)continue;r.gone.add(b.id);if(!r.item){r.item=luck(r.frac,rnd());r.itemId++;r.fx.push({k:'item',item:r.item,id:b.id})}else{gain(r,2);r.fx.push({k:'extra',id:b.id})}}
 if(r.d>=L){r.done=true;r.ft=now-(r.d-L)/Math.max(1,r.v);r.d=Math.max(r.d,L);r.boost=0;r.walk=false;r.fx.push({k:'goal'})}
}
function gain(r,n){if(r.boost>0)return;r.gauge+=n;if(r.gauge>=cfg.milk){r.gauge=0;r.boost=cfg.rocketTime;r.st.boost++;r.fx.push({k:'boost'})}}
// 컴퓨터 친구. skill은 0(서툼)에서 1(잘함)
function brain(skill,seed){const R=rng(seed);let row=-1,plan=null,look=-1,react=0,useAt=0
 return (r,now,C,list)=>{
  if(r.done)return 0
  const w=watching(list,now)
  if(w){if(look!==w.e.n){look=w.e.n;react=R()<.07+.13*(1-skill)?cfg.grace+.25+R()*.4:.2+R()*(.8-.35*skill)-(R()<.2?.35:0);if(w.e.fake&&R()<.55)react=9}r.walk=w.u>react&&r.d>0}else{if(r.walk&&react>=0)react=-1;r.walk=false}
  let next=null;for(let i=r.oi;i<C.obs.length;i++){const o=C.obs[i];if(o.d<r.d+.8||r.gone.has(o.id))continue;next=o;break}
  if(next&&next.row!==row&&next.d-r.d<r.v*(.75+.35*skill)+2){row=next.row;const set=C.obs.filter(o=>o.row===row),slip=R()<.05+.16*(1-skill)
   if(slip)plan=null;else if(set.some(o=>o.wide||o.kind==='robot'))plan={jump:next.d};else{const open=[0,1,2].filter(l=>!set.some(o=>o.lane===l)),near=open.sort((a,b)=>Math.abs(a-r.lane)-Math.abs(b-r.lane)),mine=set.find(o=>o.lane===r.lane);if(mine?.low&&R()<.4)plan={jump:next.d};else plan={lane:near[0]}}}
  if(plan&&!r.walk){if(plan.lane!=null){if(plan.lane!==r.lane)steer(r,Math.sign(plan.lane-r.lane));else plan=null}else{const o=next&&next.row===row?place(next,r.d,now).d:plan.jump;if(o-r.d<r.v*.3+.4){jump(r);plan=null}}}
  if(r.item){if(!useAt)useAt=now+.8+R()*3;else if(now>useAt){useAt=0;return use(r)}}
  return 0
 }}
function ranking(list){return list.slice().sort((a,b)=>a.done!==b.done?(a.done?-1:1):a.done?a.ft-b.ft:b.d-a.d)}
return {LANE,ITEMS,ZONES,WARN,zoneAt,clamp,rng,course,place,watchPlan,call,watching,runner,mode,steer,jump,strike,use,luck,target,step,brain,ranking}
})()
if(typeof module!=='undefined')module.exports=Rules
