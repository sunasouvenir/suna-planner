// 소리: 학교 종, 달리기 음악, 효과음을 파일 없이 만듭니다
const Sound=(()=>{
const pitch=n=>440*2**((n-69)/12)
// 숫자는 음 높이, 0은 쉼표. 한 줄이 두 마디(열여섯 칸)입니다
const lead=[
 [72,0,76,79,0,76,79,84,0,83,79,0,76,79,0,0],
 [77,0,81,84,0,81,77,81,0,79,76,0,72,74,76,0],
 [72,0,76,79,0,76,79,84,0,86,84,0,83,79,0,79],
 [81,0,84,81,79,0,76,72,74,0,79,74,72,0,0,0]]
const bass=[[48,0,55,48,0,48,55,0,52,0,55,52,0,52,55,0],[53,0,60,53,0,53,60,0,48,0,55,48,0,55,52,50],[48,0,55,48,0,48,55,0,55,0,62,55,0,55,59,0],[53,0,60,53,0,57,60,0,55,0,55,59,48,0,48,0]]
const chord=[[60,64,67],[65,69,72],[60,64,67],[65,69,72]]
let on=false,ctx,out,noise,bed=null,mode='',step=0,next=0
function wake(){if(!on)return;if(!ctx){const A=window.AudioContext||window.webkitAudioContext;if(!A)return;ctx=new A();out=ctx.createDynamicsCompressor();const v=ctx.createGain();v.gain.value=.8;out.connect(v).connect(ctx.destination);noise=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate);const d=noise.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}if(ctx.state!=='running')ctx.resume().catch(()=>{})}
function tone(f,at,len,v,type='triangle',to=out,slide=0){const o=ctx.createOscillator(),g=ctx.createGain();o.type=type;o.frequency.setValueAtTime(f,at);if(slide)o.frequency.exponentialRampToValueAtTime(slide,at+len*.8);g.gain.setValueAtTime(.0001,at);g.gain.exponentialRampToValueAtTime(v,at+.006);g.gain.exponentialRampToValueAtTime(.0008,at+len);o.connect(g).connect(to);o.start(at);o.stop(at+len+.02)}
function hiss(at,len,v,a,b,to=out){const s=ctx.createBufferSource(),q=ctx.createBiquadFilter(),g=ctx.createGain();s.buffer=noise;q.type='bandpass';q.Q.value=1.1;q.frequency.setValueAtTime(a,at);q.frequency.exponentialRampToValueAtTime(b,at+len);g.gain.setValueAtTime(.0001,at);g.gain.exponentialRampToValueAtTime(v,at+len*.3);g.gain.exponentialRampToValueAtTime(.0008,at+len);s.connect(q).connect(g).connect(to);s.start(at,Math.random()*.3,len+.02)}
const run=(l,at,gap,len,v,type)=>l.forEach((n,i)=>n&&tone(pitch(n),at+i*gap,len,v,type))
const bell=(n,at,v=.4)=>{for(const [m,a,l] of [[1,1,1.5],[2,.4,1],[2.76,.22,.6],[5.4,.1,.3]])tone(pitch(n)*m,at,l,v*a,'sine')}
let chain=0,chainAt=0
const fx={
 chime:t=>[76,72,74,67].forEach((n,i)=>bell(n,t+i*.42,.42)),
 ding3:t=>bell(76,t,.5),ding2:t=>bell(72,t,.5),ding1:t=>bell(74,t,.5),go:t=>{bell(67,t,.5);for(let i=0;i<9;i++)bell(i%2?88:91,t+i*.07,.24);run([67,72,76,79],t+.12,.07,.3,.22,'square')},
 milk:t=>{chain=t-chainAt<1.2?Math.min(12,chain+1):0;chainAt=t;tone(pitch(76+chain),t,.12,.22,'sine');tone(pitch(83+chain),t+.05,.12,.16,'sine')},
 side:t=>hiss(t,.1,.18,900,2200),jump:t=>tone(300,t,.2,.3,'sine',out,720),land:t=>tone(140,t,.09,.3,'sine',out,70),
 hit:t=>{tone(220,t,.25,.7,'triangle',out,70);hiss(t,.18,.6,1500,400);run([79,75,71],t+.12,.08,.2,.14,'square')},
 smash:t=>{hiss(t,.2,.55,2600,700);tone(520,t,.12,.3,'square',out,180)},
 boost:t=>{hiss(t,.8,.5,400,5200);run([72,76,79,84,88,91],t,.045,.25,.2,'square')},
 item:t=>run([79,84,88,91],t,.06,.3,.2,'sine'),throw:t=>hiss(t,.35,.5,700,3400),
 splash:t=>{hiss(t,.45,.8,2400,500);tone(400,t,.2,.3,'sine',out,120)},slip:t=>tone(900,t,.45,.35,'sine',out,190),yawn:t=>tone(330,t,.9,.32,'triangle',out,150),
 shield:t=>run([72,79,84],t,.07,.4,.22,'triangle'),block:t=>{bell(86,t,.35);bell(93,t+.06,.25)},
 door:t=>{for(let i=0;i<6;i++)hiss(t+i*.055,.05,.5,500,340)},
 look:t=>{for(const [i,h] of [[0,[70,64]],[.14,[71,65]]])for(const n of h){tone(pitch(n),t+i,.4,.24,'sawtooth');tone(pitch(n-12),t+i,.4,.2,'square')}tone(2300,t+.05,.32,.12,'square',out,2150)},
 caught:t=>{run([64,60,57,52],t,.12,.3,.28,'square');tone(2300,t,.25,.12,'square')},close:t=>run([84,88,91,96],t,.05,.3,.18,'sine'),
 goal:t=>{run([67,67,67,72],t,.12,.22,.3,'square');for(const [i,h] of [[.52,[65,69,77]],[.78,[67,71,79]],[1.04,[72,76,84]]])for(const n of h)tone(pitch(n),t+i,i>1?1.3:.3,.2)},
 award:t=>run([72,76,79,84],t,.08,.4,.22),pick:t=>tone(660,t,.12,.24,'sine',out,990)
}
function music(m){ // '' 끄기, 'soft' 대기, 'run' 달리기, 'rush' 막판
 if(!ctx||m===mode)return;const t=ctx.currentTime,vol={soft:.3,run:.55,rush:.62}
 if(m&&mode&&bed){mode=m;bed.gain.setTargetAtTime(vol[m],t,.1);return}
 if(bed){bed.gain.cancelScheduledValues(t);bed.gain.setTargetAtTime(0,t,.015);const o=bed;bed=null;setTimeout(()=>o.disconnect(),900)}
 mode=m;if(!m)return;bed=ctx.createGain();bed.gain.value=vol[m];bed.connect(out);next=t+.05;step=Math.ceil(step/16)*16
}
function pump(){
 if(!bed||ctx.state!=='running')return;if(next<ctx.currentTime-.3)next=ctx.currentTime+.05
 while(next<ctx.currentTime+.3){const rush=mode==='rush',soft=mode==='soft',b=60/(rush?172:soft?116:152)/2,k=step%16,p=Math.floor(step/16)%4,up=rush?2:0,n=lead[p][k],q=bass[p][k],h=k>7&&p===1?[60,64,67]:k>7&&p>1?[59,62,67]:chord[p]
  if(q)tone(pitch(q+up),next,.22,.4,'triangle',bed);if(n&&!(soft&&step%64>31)){tone(pitch(n+up),next,.2,soft?.14:.2,'square',bed);tone(pitch(n+12+up),next,.1,.05,'sine',bed)}
  if(k%4===2)h.forEach(x=>tone(pitch(x+up),next,.12,.09,'triangle',bed));if(!soft){hiss(next,.04,k%2?.07:.14,7000,8500,bed);if(k%8===4)hiss(next,.12,.35,1800,1100,bed);if(k%4===0)tone(140,next,.13,.5,'sine',bed,50)}
  next+=b;step++}
}
setInterval(()=>{if(on&&ctx)pump()},50)
for(const e of ['pointerdown','click','keydown'])document.addEventListener(e,wake,true)
document.addEventListener('visibilitychange',()=>{if(ctx&&on)document.hidden?ctx.suspend():ctx.resume().catch(()=>{})})
return {play(n){if(on&&ctx?.state==='running')fx[n](ctx.currentTime+.01)},music(m){if(on)music(m)},get on(){return on},set(v){on=v;if(v)wake();else if(ctx){music('');ctx.suspend()}},get ctx(){return ctx},get mode(){return mode}}
})()
