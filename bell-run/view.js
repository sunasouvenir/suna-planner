// 3D 화면: 조명, 카메라, 친구들의 움직임, 선생님, 먼지와 별
const View=(()=>{
const T3=THREE,PI=Math.PI,sin=Math.sin,cos=Math.cos,clamp=Rules.clamp
let R,scene,cam,world,rabbit,snapR,snapScene,snapCam,blobs,dust,W=0,H=0,ratio=1,slow=0,frames=0,fovNow=60
let lite=false
const camPos=new T3.Vector3(0,3,6),camAt=new T3.Vector3(),shake={v:0}
const actors=new Map(),M=new T3.Matrix4(),Q=new T3.Quaternion(),E=new T3.Euler(),v1=new T3.Vector3(),v2=new T3.Vector3(),colr=new T3.Color()
function lights(s){s.add(new T3.HemisphereLight('#fffaf0','#f4e8d2',2.1));const d=new T3.DirectionalLight('#fff0d2',1.35);d.position.set(5,7,5);s.add(d)}
function init(canvas){
 R=new T3.WebGLRenderer({canvas,antialias:(devicePixelRatio||1)<2.5,powerPreference:'high-performance'});ratio=Math.min(devicePixelRatio||1,1.75);R.setPixelRatio(ratio)
 scene=new T3.Scene();lights(scene);cam=new T3.PerspectiveCamera(60,1,.12,420);School.textures()
 const q=document.createElement('canvas');q.width=q.height=64;const x=q.getContext('2d'),g=x.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'#2a1608b0');g.addColorStop(.5,'#2a160870');g.addColorStop(1,'#2a160800');x.fillStyle=g;x.fillRect(0,0,64,64)
 blobs=new T3.InstancedMesh(new T3.PlaneGeometry(1,1).rotateX(-PI/2),new T3.MeshBasicMaterial({map:new T3.CanvasTexture(q),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}),90);blobs.frustumCulled=false;blobs.renderOrder=1;scene.add(blobs)
 dust=new T3.InstancedMesh(new T3.IcosahedronGeometry(1,1),new T3.MeshLambertMaterial(),200);dust.frustumCulled=false;dust.setColorAt(0,colr);scene.add(dust)
 rabbit=Cast.teacher();rabbit.g.visible=false;rabbit.g.scale.setScalar(1.45);scene.add(rabbit.g)
 addEventListener('resize',fit);fit()
}
function fit(){W=innerWidth;H=innerHeight;R.setPixelRatio(ratio);R.setSize(W,H,false);cam.aspect=W/H;cam.updateProjectionMatrix()}
function load(C){world=School.build(scene,C);bits.length=0}
// 작은 그림: 얼굴, 아이템, 반찬을 3D 모형에서 찍어 냅니다
function snap(obj,{size=160,pos=[0,1.15,3.4],at=[0,1.12,0],fov=24}={}){
 if(!snapR){snapR=new T3.WebGLRenderer({alpha:true,antialias:true});snapScene=new T3.Scene();lights(snapScene);snapCam=new T3.PerspectiveCamera(24,1,.1,50)}
 snapR.setSize(size,size,false);snapCam.fov=fov;snapCam.position.set(...pos);snapCam.lookAt(...at);snapCam.updateProjectionMatrix();snapScene.add(obj);snapR.render(snapScene,snapCam);snapScene.remove(obj)
 const q=document.createElement('canvas');q.width=q.height=size;q.getContext('2d').drawImage(snapR.domElement,0,0);return q
}
const faces=new Map(),icons=new Map()
function face(i,style=[0,0,0],kind='face'){
 const id=kind+i+style.join('');if(faces.has(id))return faces.get(id)
 const ch=Cast.make(i,style,{noSpoon:kind==='face'});ch.g.rotation.y=-.32;Cast.pose(ch,kind==='body'?'cheer':'stand',.24-ch.seed/7);const url=snap(ch.g,kind==='body'?{size:300,pos:[0,1.35,6.2],at:[0,.98,0],fov:25}:{size:128,pos:[0,1.35,3.7],at:[0,1.2,0],fov:23}).toDataURL();faces.set(id,url);return url
}
function icon(n,size=160){
 if(icons.has(n))return icons.get(n)
 const m=Props.mesh(n),g=new T3.Group();g.add(m);const s=new T3.Box3().setFromObject(m),c=s.getCenter(v1),r=s.getSize(v2).length()/2;m.position.set(-c.x,-c.y,-c.z);const flat=['umbrella','milk','bell','balloon','pink','pudding','star'].includes(n)
 g.rotation.y=n==='board'?.9:-.35;const url=snap(g,{size,pos:flat?[0,r*.7,r*5.2]:[0,r*2.9,r*4.3],at:[0,0,0],fov:21}).toDataURL();icons.set(n,url);return url
}
function tagOf(name,me){
 const q=document.createElement('canvas');q.width=256;q.height=72;const x=q.getContext('2d');x.font='700 40px BellBody,sans-serif';const w=Math.min(240,x.measureText(name).width+34);x.fillStyle=me?'#d93222':'#2a1d16d9';x.beginPath();x.roundRect(128-w/2,8,w,56,16);x.fill();x.fillStyle='#fffaf0';x.textAlign='center';x.textBaseline='middle';x.fillText(name,128,38)
 const t=new T3.CanvasTexture(q);t.colorSpace=T3.SRGBColorSpace;const s=new T3.Sprite(new T3.SpriteMaterial({map:t,transparent:true,depthWrite:false,fog:false}));s.scale.set(1.28,.36,1);s.renderOrder=5;return s
}
function actor(id,i,style,name,me){
 let a=actors.get(id);const key=i+style.join('')+name+!!me;if(a&&a.key===key)return a
 if(a)drop(id);a={key,ch:Cast.make(i,style),x:0,face:PI,fx:{},seed:actors.size};if(name){a.tag=tagOf(name,me);a.tag.position.y=a.ch.top+.5;a.ch.g.add(a.tag)}
 scene.add(a.ch.g);actors.set(id,a);return a
}
function drop(id){const a=actors.get(id);if(a){scene.remove(a.ch.g);if(a.tag){a.tag.material.map.dispose();a.tag.material.dispose()}actors.delete(id)}}
const clear=()=>{for(const id of [...actors.keys()])drop(id)}
// 머리 위 효과는 필요할 때만 붙입니다
function extra(a,k,on,make){let e=a.fx[k];if(on&&!e){e=a.fx[k]=make();a.ch.g.add(e)}if(e)e.visible=!!on;return on?e:null}
const ringOf=(n,k,r,y,s)=>()=>{const g=new T3.Group();for(let i=0;i<k;i++){const m=Props.mesh(n);m.position.set(r*cos(i*2*PI/k),0,r*sin(i*2*PI/k));m.scale.setScalar(s);g.add(m)}g.position.y=y;return g}
function show(a,r,t,opt={}){
 // r: {d,x,y,v,mode,shield,kick,done}
 const ch=a.ch,m=r.mode,dx=r.x-a.x;a.x=r.x;const vx=clamp(dx*60,-13,13)
 ch.g.visible=opt.visible!==false;ch.g.position.set(r.x+(opt.off||0),r.y+(r.kick?.2:0),-r.d);const want=opt.face??((m==='cheer')?0:PI);a.face+=(want-a.face)*.14;ch.g.rotation.y=a.face-(m==='run'||m==='boost'?vx*.03:0)
 if(!ch.g.visible)return
 a.mt=a.m===m?a.mt:t;a.m=m;Cast.pose(ch,r.kick?'boost':m,t-(m==='stun'?a.mt:0),r.d,r.v,vx*.022)
 const st=extra(a,'dizzy',m==='stun'||m==='caught',ringOf('star',4,.62,ch.top+.18,1));if(st){st.rotation.y=t*3.4;st.children.forEach((q,i)=>q.rotation.y=-t*3.4+sin(t*4+i))}
 const z=extra(a,'zed',m==='sleep'||r.sleepy,ringOf('zed',3,0,ch.top+.3,1));if(z)z.children.forEach((q,i)=>{const u=(t*.55+i/3)%1;q.position.set(.25+u*.5,u*1.1,0);q.scale.setScalar((.6+u*.9)*Math.min(1,(1-u)*4));q.rotation.y=PI})
 const pl=extra(a,'pillow',m==='sleep'||r.sleepy,()=>{const q=Props.mesh('pillow');q.scale.setScalar(1.15);return q});if(pl)pl.position.set(0,ch.top+.12+.04*sin(t*3),-.02)
 const u=extra(a,'umb',r.shield,()=>{const q=Props.mesh('umbrella');q.scale.setScalar(1.15);return q});if(u){u.position.set(0,ch.top+.5+.03*sin(t*5),0);u.rotation.y=t*1.2}
 const b=extra(a,'board',r.kick,()=>{const q=Props.mesh('board');q.rotation.y=PI;return q});if(b)b.position.set(0,-.18,.05)
 if(a.tag)a.tag.visible=opt.tag!==false
 if((m==='run'||m==='boost')&&r.y<.05&&opt.dust){const k=Math.floor(r.d/(m==='boost'?.7:1.6));if(k!==a.dk){a.dk=k;puff(r.x+(k%2?.2:-.2),.08,-r.d+.35,m==='boost'?'#ffe28a':'#f4ead4',m==='boost'?3:1,1,.45,.085)}}
}
// 가루: 먼지, 물방울, 별, 색종이
const bits=[]
function puff(x,y,z,color,n=6,power=3,life=.5,size=.11,flat=0){for(let i=0;i<n&&bits.length<198;i++){const a=Math.random()*6.28,p=power*(.4+.6*Math.random());bits.push({x,y,z,vx:cos(a)*p,vy:power*(.5+Math.random())*.9,vz:sin(a)*p,c:Array.isArray(color)?color[Math.floor(Math.random()*color.length)]:color,t:0,life:life*(.7+.6*Math.random()),s:size*(.7+.7*Math.random()),flat,r:Math.random()*6})}}
const CONF=['#ef4a32','#ffd23e','#4d8fd6','#59a86a','#ff9fb4','#fffaf0']
function confetti(x,y,z,n=60){for(let i=0;i<n&&bits.length<198;i++)bits.push({x:x+(Math.random()-.5)*5,y:y+Math.random()*1.5,z:z+(Math.random()-.5)*3,vx:(Math.random()-.5)*3,vy:2+Math.random()*3,vz:(Math.random()-.5)*2,c:CONF[i%6],t:0,life:2.4+Math.random(),s:.085,flat:1,r:Math.random()*6})}
function bitsFrame(dt){
 let n=0;for(let i=bits.length-1;i>=0;i--){const b=bits[i];b.t+=dt;if(b.t>b.life){bits.splice(i,1);continue}b.vy-=(b.flat?4:9)*dt;if(b.flat){b.vx*=.98;b.vy=Math.max(-1.6,b.vy)}b.x+=b.vx*dt;b.y=Math.max(.04,b.y+b.vy*dt);b.z+=b.vz*dt;const k=Math.min(1,(b.life-b.t)/b.life*2)*b.s;E.set(b.r+b.t*7*b.flat,b.r*2+b.t*5*b.flat,b.r);M.compose(v1.set(b.x,b.y,b.z),Q.setFromEuler(E),v2.set(k,b.flat?k*.12:k,b.flat?k*.7:k));dust.setMatrixAt(n,M);dust.setColorAt(n++,colr.set(b.c))}
 dust.count=n;dust.instanceMatrix.needsUpdate=true;if(dust.instanceColor)dust.instanceColor.needsUpdate=true
}
// 선생님. at은 서 있는 거리, u는 나타난 뒤 지난 시간(음수면 예고), dur 동안 머무릅니다
function teacher(w,d,t){
 const g=rabbit.g;if(!w){g.visible=false;return}
 const {e,u}=w;g.visible=true;let k // k: 0 벽 뒤, 1 복도 한가운데
 if(e.fake)k=.42*Math.max(0,sin(clamp((u+Rules.WARN)/(Rules.WARN+e.dur),0,1)*PI));else k=u<0?.34*Cast.smooth(-Rules.WARN,-.1,u):Math.min(1,.34+.66*Cast.smooth(0,.22,u))*Cast.smooth(0,.3,e.dur-u)
 const out=Rules.zoneAt(d)===2,wall=out?-6.3:-5.2;g.position.set(wall+(-.4-wall)*k,0,-d);g.rotation.y=.55*(1-k);g.rotation.z=-.32*(1-k)*(k>0?1:0)
 const look=k>.9;rabbit.mid.position.y=look?.04*Math.abs(sin(t*9)):0;rabbit.armL.rotation.set(0,0,look?-.75:-.3);rabbit.armR.rotation.set(look?-1.35+.22*sin(t*9):-.3,0,look?.25:.4);rabbit.mid.rotation.z=.03*sin(t*4)
}
function shadows(list){let n=0;const add=(x,z,s,h=0)=>{if(n>=90)return;const k=s*(1-Math.min(.6,h*.35));M.compose(v1.set(x,.022,z),Q.identity(),v2.set(k,1,k));blobs.setMatrixAt(n++,M)}
 for(const a of actors.values())if(a.ch.g.visible){const p=a.ch.g.position;add(p.x,p.z+.05,1.5,p.y)}if(rabbit.g.visible)add(rabbit.g.position.x,rabbit.g.position.z,2.3)
 for(const q of world.obs)if(q.m.visible&&!q.o.wide&&!q.fly&&q.o.kind!=='puddle')add(q.m.position.x,q.m.position.z,q.o.low?1.25:2.0)
 blobs.count=n;blobs.instanceMatrix.needsUpdate=true}
// 카메라. 뒤에서 따라가기, 앞에서 보기, 한곳 비추기
function place(p,at,fov,k){const land=clamp(W/H,.45,2.4);if(land<1.25)fov=Math.min(86,2*Math.atan(Math.tan(fov*PI/360)*Math.pow(1.25/land,.72))*180/PI);if(k>=1){camPos.set(...p);camAt.set(...at)}else{camPos.lerp(v1.set(...p),k);camAt.lerp(v1.set(...at),k)}fovNow+=(fov-fovNow)*Math.min(1,k>=1?1:.12)}
function chase(d,x,o={}){const back=W/H<1?6.9:5.7,up=W/H<1?3.35:3.05;place([x*.62,up+(o.y||0)*.25,-d+back],[x*.7,(W/H<1?.55:1.15)+(o.y||0)*.3,-d-6.5],60+(o.boost?13:0)-(o.look?7:0),1)}
// 한 사람을 크게. right, bottom은 카드가 가린 화면 비율입니다
function portrait(x,d,{right=0,bottom=0,h=2.5,up=1.75}={}){const f=30,k=2*Math.tan(f*PI/360),a=W/H,dist=Math.max(h/(.86*(1-bottom)*k),2.3/(.9*(1-right)*k*a)),V=dist*k;camPos.set(x+right*V*a/2,up,-d+dist);camAt.set(x+right*V*a/2,1.12-bottom*V/2,-d);fovNow=f}
function render(focus,t,dt,me,back=26){
 world.update(focus,t,me,back);bitsFrame(dt);shadows()
 cam.position.copy(camPos);if(shake.v>0){shake.v=Math.max(0,shake.v-dt*2.4);cam.position.x+=sin(t*71)*.16*shake.v;cam.position.y+=sin(t*59)*.13*shake.v}
 cam.lookAt(camAt);if(Math.abs(cam.fov-fovNow)>.02){cam.fov=fovNow;cam.updateProjectionMatrix()}
 R.render(scene,cam)
 // 느린 기기에서는 화면을 조금 덜 촘촘하게 그립니다
 if(dt>0&&++frames>40){slow=slow*.96+(dt>.024?1:0)*.04;if(slow>.55){if(ratio>.8){ratio=Math.max(.75,ratio*.8);fit()}else lite=true;slow=0;frames=0}}
}
return {init,load,face,icon,shake:v=>shake.v=Math.max(shake.v,v),actor,drop,clear,show,teacher,chase,place,portrait,render,puff,confetti,snap,actors,CONF,get world(){return world},get scene(){return scene},get info(){return R.info.render},get ratio(){return ratio},get lite(){return lite},far:p=>p.distanceTo(cam.position)}
})()
