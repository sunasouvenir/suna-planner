// 등장인물: 동물 열한 친구, 토끼 선생님, 급식실 곰 요리사를 코드로 빚습니다. 앞은 +z, 바닥은 y=0 입니다
const PETS='오리 너구리 펭귄 판다 양 다람쥐 부엉이 두더지 수달 악어 고양이'.split(' ')
const WEAR=[['모자 없음','빨간 모자','베레모','왕관'],['안경 없음','선글라스','동글안경'],['목 장식 없음','방울 목걸이','금목걸이','나비넥타이','리본','목도리']]
const Cast=(()=>{
const T3=THREE,V=(x,y,z)=>new T3.Vector3(x,y,z),PI=Math.PI,sin=Math.sin,cos=Math.cos
const col=c=>c&&c.isColor?c:new T3.Color(c)
// 여러 조각을 한 덩어리로 합칩니다. 조각마다 색을 꼭짓점에 칠합니다
function paint(geo,c){
 const p=geo.attributes.position,n=p.count,a=new Float32Array(n*3),k=typeof c==='function'?null:col(c)
 for(let i=0;i<n;i++){const q=k||col(c(p.getX(i),p.getY(i),p.getZ(i)));a[i*3]=q.r;a[i*3+1]=q.g;a[i*3+2]=q.b}
 geo.setAttribute('color',new T3.BufferAttribute(a,3));return geo
}
function put(geo,c,p=[0,0,0],r=[0,0,0],s=[1,1,1],pre){
 if(typeof c==='function')paint(geo,c)
 const m=new T3.Matrix4().compose(V(...p),new T3.Quaternion().setFromEuler(new T3.Euler(...r)),V(...(s.length?s:[s,s,s])))
 geo.applyMatrix4(m);if(typeof c!=='function')paint(geo,c);if(pre)geo.userData.uvBody=1;return geo
}
function merge(list){
 let n=0,m=0;for(const g of list){n+=g.attributes.position.count;m+=g.index?g.index.count:g.attributes.position.count}
 const P=new Float32Array(n*3),N=new Float32Array(n*3),C=new Float32Array(n*3),U=new Float32Array(n*2),I=new (n>65535?Uint32Array:Uint16Array)(m);let o=0,q=0
 for(const g of list){const a=g.attributes,k=a.position.count;P.set(a.position.array,o*3);N.set(a.normal.array,o*3);C.set(a.color.array,o*3)
  if(a.uv)for(let i=0;i<k;i++){let u=a.uv.getX(i),v=a.uv.getY(i);if(!g.userData.uvBody){u=.02+u*.96;v=.02+v*.16}U[(o+i)*2]=u;U[(o+i)*2+1]=v}
  if(g.index)for(let i=0;i<g.index.count;i++)I[q++]=g.index.getX(i)+o;else for(let i=0;i<k;i++)I[q++]=i+o
  o+=k;g.dispose()}
 const g=new T3.BufferGeometry();g.setAttribute('position',new T3.BufferAttribute(P,3));g.setAttribute('normal',new T3.BufferAttribute(N,3));g.setAttribute('color',new T3.BufferAttribute(C,3));g.setAttribute('uv',new T3.BufferAttribute(U,2));g.setIndex(new T3.BufferAttribute(I,1));return g
}
const ball=(d=1)=>new T3.SphereGeometry(1,Math.round(18*d),Math.round(13*d)),cone=(n=14)=>new T3.ConeGeometry(1,1,n),tube=(n=16)=>new T3.CylinderGeometry(1,1,1,n),box=(w=1,h=1,d=1)=>new T3.BoxGeometry(w,h,d),ringG=(r,t,arc=PI*2)=>new T3.TorusGeometry(r,t,10,30,arc)
// 구부러진 꼬리
function tail(pts,r0,r1,c){
 const cur=new T3.CatmullRomCurve3(pts.map(p=>V(...p))),g=new T3.TubeGeometry(cur,18,1,12,false),p=g.attributes.position,q=V(0,0,0)
 for(let i=0;i<=18;i++){const u=i/18,R=(r0+(r1-r0)*u)*Math.min(1,sin(Math.min(1,(1-u)*4)*PI/2)+.02);cur.getPointAt(u,q);for(let j=0;j<=12;j++){const k=i*13+j;p.setXYZ(k,q.x+(p.getX(k)-q.x)*R,q.y+(p.getY(k)-q.y)*R,q.z+(p.getZ(k)-q.z)*R)}}
 const n=p.count,a=new Float32Array(n*3);for(let i=0;i<n;i++){const k=col(typeof c==='function'?c(Math.floor(i/13)/18):c);a.set([k.r,k.g,k.b],i*3)}
 g.setAttribute('color',new T3.BufferAttribute(a,3));return g
}
// 몸통: 옆선을 돌려 만든 달걀 모양과, 그 위에 그리는 털 그림
const W=512,H=512,BH=400 // 위 400줄은 몸통, 아래는 털 결
const smooth=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)}
function torso(prof,flat=.92){
 const cur=new T3.SplineCurve(prof.map(([r,y])=>new T3.Vector2(r,y))),pts=cur.getSpacedPoints(34);pts[0].x=pts[34].x=0;pts.forEach(p=>p.x=Math.max(0,p.x))
 const g=new T3.LatheGeometry(pts,34,PI,PI*2),uv=g.attributes.uv;for(let i=0;i<uv.count;i++)uv.setY(i,1-(1-uv.getY(i))*BH/H)
 const R=y=>{for(let i=1;i<35;i++)if(pts[i].y>=y){const a=pts[i-1],b=pts[i],u=(y-a.y)/(b.y-a.y||1);return a.x+(b.x-a.x)*u}return 0}
 const vOf=y=>{for(let i=1;i<35;i++)if(pts[i].y>=y){const a=pts[i-1],b=pts[i];return (i-1+(y-a.y)/(b.y-a.y||1))/34}return 1}
 g.scale(1,1,flat);g.computeVertexNormals()
 // 돌린 이음매의 법선을 맞춥니다
 const nn=g.attributes.normal;for(let j=0;j<35;j++){const a=j,b=34*35+j,x=nn.getX(a)+nn.getX(b),y=nn.getY(a)+nn.getY(b),z=nn.getZ(a)+nn.getZ(b),l=Math.hypot(x,y,z)||1;nn.setXYZ(a,x/l,y/l,z/l);nn.setXYZ(b,x/l,y/l,z/l)}
 const top=pts[34].y,cv=document.createElement('canvas');cv.width=W;cv.height=H;const c=cv.getContext('2d')
 const at=(a,y,out=0)=>{const r=R(y)+out;return [r*sin(a),y,r*cos(a)*flat]}
 const px=a=>(.5+a/(2*PI))*W,py=y=>(1-vOf(y))*BH
 // 각도 a(앞이 0, 오른쪽이 +), 높이 y 자리에 가로 w 세로 h 크기의 얼룩
 const spot=(a,y,w,h,color,soft=.25,rot=0)=>{const rx=w/(2*PI*Math.max(.1,R(y)))*W,ry=Math.abs(py(y-h)-py(y+h))/2,X=px(a),Y=(py(y-h)+py(y+h))/2
  for(const d of [-W,0,W]){c.save();c.translate(X+d,Y);c.rotate(rot);c.scale(rx,ry);const q=c.createRadialGradient(0,0,0,0,0,1),k='#'+col(color).getHexString();q.addColorStop(0,k);q.addColorStop(Math.max(0,1-soft),k);q.addColorStop(1,k+'00');c.fillStyle=q;c.beginPath();c.arc(0,0,1,0,7);c.fill();c.restore()}}
 const fill=color=>{c.fillStyle=color;c.fillRect(0,0,W,BH)}
 const band=(y0,y1,color,soft=.05)=>{const a=py(y1),b=py(y0),s=soft*BH,k='#'+col(color).getHexString(),q=c.createLinearGradient(0,a-s,0,b+s),t=s/(b-a+2*s);q.addColorStop(0,k+'00');q.addColorStop(Math.min(.5,2*t),k);q.addColorStop(Math.max(.5,1-2*t),k);q.addColorStop(1,k+'00');c.fillStyle=q;c.fillRect(0,a-s,W,b-a+2*s)}
 const poly=(pts,color)=>{for(const d of [-W,0,W]){c.fillStyle=color;c.beginPath();pts.forEach(([a,y])=>c.lineTo(px(a)+d,py(y)));c.closePath();c.fill()}}
 const curve=(pts,w,color)=>{for(const d of [-W,0,W]){c.save();c.translate(d,0);c.strokeStyle=color;c.lineWidth=w;c.lineCap=c.lineJoin='round';c.beginPath();const P=pts.map(([a,y])=>[px(a),py(y)]);c.moveTo(...P[0]);if(P.length===3)c.quadraticCurveTo(...P[1],...P[2]);else P.slice(1).forEach(p=>c.lineTo(...p));c.stroke();c.restore()}}
 return {g,cv,c,R,top,at,spot,fill,band,curve,poly,flat}
}
let furSeed=7;const rnd=()=>{furSeed=(furSeed*16807)%2147483647;return furSeed/2147483647}
function fur(c,k=1){ // 짧은 털 결
 c.fillStyle='#fff';c.fillRect(0,BH,W,H-BH)
 for(let i=0;i<5200*k;i++){const x=rnd()*W,y=rnd()*H,l=4+rnd()*7,d=rnd()<.5;c.strokeStyle=d?`rgba(60,30,10,${.03+rnd()*.05})`:`rgba(255,252,240,${.04+rnd()*.09})`;c.lineWidth=.8+rnd();c.beginPath();c.moveTo(x,y);c.lineTo(x+(rnd()-.5)*4,y+l);c.stroke()}
}
function tex(cv){const t=new T3.CanvasTexture(cv);t.colorSpace=T3.SRGBColorSpace;t.wrapS=T3.RepeatWrapping;t.anisotropy=4;return t}
// 보송한 천 느낌: 가장자리가 은은하게 밝아집니다
function plush(map,rough=.9,fuzz=.32){
 const m=new T3.MeshStandardMaterial({map,vertexColors:true,roughness:rough})
 m.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <emissivemap_fragment>',`float fz=pow(1.-saturate(dot(normalize(vViewPosition),normal)),2.6);totalEmissiveRadiance+=diffuseColor.rgb*fz*${fuzz.toFixed(2)}+vec3(.05,.045,.035)*fz;`)}
 return m
}
const shade=g=>{ // 아래쪽과 겨드랑이를 살짝 어둡게
 const p=g.attributes.position,n=g.attributes.normal,c=g.attributes.color;for(let i=0;i<p.count;i++){const k=(.74+.26*smooth(-.02,.5,p.getY(i)))*(.9+.1*smooth(-.7,.3,n.getY(i)));c.setXYZ(i,c.getX(i)*k,c.getY(i)*k,c.getZ(i)*k)}return g}

const EGG=[[0,.05],[.2,.055],[.37,.15],[.455,.36],[.45,.58],[.385,.8],[.385,.94],[.43,1.1],[.42,1.26],[.345,1.41],[.21,1.505],[.08,1.54],[0,1.545]]
const BIG=[[0,.05],[.2,.055],[.37,.15],[.45,.36],[.435,.58],[.365,.77],[.43,.9],[.505,1.07],[.495,1.24],[.41,1.4],[.25,1.51],[.09,1.55],[0,1.555]]
const DUCK=[[0,.05],[.22,.055],[.41,.16],[.47,.36],[.42,.58],[.27,.78],[.245,.95],[.33,1.11],[.375,1.27],[.33,1.42],[.2,1.53],[.07,1.57],[0,1.575]]
const eyes=(b,a,y,r=.047,out=-.012)=>[-1,1].flatMap(d=>{const p=b.at(d*a,y,out);return [put(ball(),'#17100d',p,[0,d*a,0],[r,r*1.12,r*.8]),put(ball(.5),'#fff',[p[0]-.012+d*a*.02,p[1]+r*.45,p[2]+r*.62],[0,0,0],[r*.3,r*.3,r*.3])]})
const ear=(b,d,a,y,s,c,inner,tilt=.35)=>{const p=b.at(d*a,y,-.03);return [put(ball(),c,p,[0,0,-d*tilt],s),put(ball(.8),inner,[p[0]+d*.005,p[1]+s[1]*.08,p[2]+s[2]*.62],[0,0,-d*tilt],[s[0]*.62,s[1]*.66,s[2]*.55])]}
// 동물마다: 몸통 그림, 붙는 조각, 팔과 발 색, 장식 자리
const MAKE=[
 ()=>{const b=torso(DUCK);b.fill('#f6ecd6');b.spot(0,.42,.3,.34,'#fffaf0',.8)
  return {b,duck:1,arm:'#f3e7cf',foot:'#f0a02c',eyeY:1.27,eyeA:.62,neck:.86,bits:[...eyes(b,.62,1.3,.042),put(ball(),'#f3a12f',b.at(0,1.17,.13),[.12,0,0],[.15,.035,.2]),put(ball(),'#e58d1f',b.at(0,1.13,.1),[.2,0,0],[.125,.028,.16]),
   ...[-.5,0,.5].map(r=>put(cone(8),'#f6ecd6',[r*.05,1.6,-.02],[-.25,0,-r*.9],[.028,.17,.028])),put(cone(12),'#f6ecd6',[0,.42,-.5],[-1.1,0,0],[.17,.34,.1])]}},
 ()=>{const b=torso(BIG);b.fill('#a67d58');b.spot(0,.42,.32,.36,'#e0c49e',.5);b.spot(0,1.02,.34,.2,'#ecd9bb',.35);b.spot(-.5,1.2,.24,.13,'#54402f',.3,-.35);b.spot(.5,1.2,.24,.13,'#54402f',.3,.35);b.spot(-.42,1.37,.2,.045,'#efdfc4',.6,-.2);b.spot(.42,1.37,.2,.045,'#efdfc4',.6,.2);b.spot(0,1.36,.06,.16,'#8a6547',.6)
  return {b,arm:'#7d5b40',foot:'#5d4433',eyeY:1.19,eyeA:.4,neck:.8,bits:[...eyes(b,.4,1.2),put(ball(),'#ecd9bb',b.at(0,1.05,-.02),[0,0,0],[.13,.1,.13]),put(ball(),'#241812',b.at(0,1.11,.1),[0,0,0],[.055,.042,.045]),...[-1,1].flatMap(d=>ear(b,d,1.25,1.41,[.13,.14,.07],'#8a6547','#e9d2b0',.5)),
   tail([[0,.3,-.38],[0,.34,-.66],[0,.62,-.86],[0,.98,-.88]],.15,.17,u=>Math.floor(u*7)%2?'#4c3a2c':'#c39c70')]}},
 ()=>{const b=torso(EGG);b.fill('#3b404d');b.spot(-.36,1.17,.21,.2,'#fbf2df',.12);b.spot(.36,1.17,.21,.2,'#fbf2df',.12);b.spot(0,1.04,.24,.16,'#fbf2df',.15);b.spot(0,.45,.34,.42,'#fbf2df',.14)
  return {b,arm:'#353a46',foot:'#f0a02c',eyeY:1.19,eyeA:.4,neck:.86,flip:1,bits:[...eyes(b,.42,1.19,.04),put(cone(12),'#f3a12f',b.at(0,1.1,.06),[PI/2,0,0],[.062,.15,.042]),put(cone(10),'#3b404d',[0,.2,-.45],[-1.9,0,0],[.13,.26,.06])]}},
 ()=>{const b=torso(BIG);b.fill('#fbf3e2');b.band(.55,.8,'#35333a',.02);b.spot(0,.36,.34,.3,'#fffaf0',.2);b.spot(-.44,1.17,.115,.12,'#35333a',.2,.5);b.spot(.44,1.17,.115,.12,'#35333a',.2,-.5)
  return {b,arm:'#35333a',foot:'#35333a',eyeY:1.19,eyeA:.42,neck:.8,bits:[...eyes(b,.42,1.19,.04,.002),put(ball(),'#fffaf0',b.at(0,1.06,-.03),[0,0,0],[.12,.09,.11]),put(ball(),'#241c1c',b.at(0,1.1,.07),[0,0,0],[.05,.035,.04]),...[-1,1].flatMap(d=>ear(b,d,1.4,1.41,[.14,.14,.08],'#35333a','#4b4850',.5)),put(ball(),'#fbf3e2',[0,.34,-.43],[0,0,0],[.11,.11,.1])]}},
 ()=>{const b=torso(EGG);b.fill('#f5ead3');b.spot(0,1.13,.32,.22,'#d9a878',.08)
  const wool=[],w=(a,y,r)=>wool.push(put(new T3.IcosahedronGeometry(1,2),'#f8efdc',b.at(a,y,-r*.42),[0,0,0],[r,r,r]));for(let j=0;j<5;j++)for(let i=0;i<11;i++){const a=(i+(j%2)/2)*2*PI/11;w(a,.18+j*.155,.135)}
  for(let i=0;i<11;i++){const a=i*2*PI/11;if(Math.abs(sin(a/2))>.42)w(a,.98,.13);if(Math.abs(sin(a/2))>.5)w(a+.2,1.14,.14)}for(let i=0;i<10;i++)w(i*2*PI/10,1.35,.14);for(let i=0;i<5;i++)w(i*2*PI/5+.3,1.46,.15);w(0,1.49,.16)
  return {b,arm:'#f3e7cf',foot:'#b98a60',eyeY:1.14,eyeA:.38,neck:.88,puff:.09,bits:[...wool,...eyes(b,.4,1.15,.042,.004),put(ball(),'#e0b286',b.at(0,1.04,-.02),[0,0,0],[.12,.085,.1]),put(ball(.7),'#b4766a',b.at(0,1.08,.07),[0,0,0],[.036,.022,.03]),...[-1,1].map(d=>put(ball(),'#cf9b6b',[d*.5,1.2,.02],[0,d*.3,d*-.95],[.075,.19,.045])),put(ball(),'#f8efdc',[0,.42,-.48],[0,0,0],[.12,.12,.12])]}},
 ()=>{const b=torso(BIG);b.fill('#c08a55');b.spot(0,.42,.27,.38,'#f6e4c6',.3);b.spot(0,1.0,.4,.17,'#f6e4c6',.35);for(const d of [-1,1]){b.curve([[d*2.75,.2],[d*2.7,.75],[d*2.85,1.42]],13,'#5b3a22');b.curve([[d*2.35,.2],[d*2.3,.75],[d*2.5,1.4]],15,'#f8e8cb');b.curve([[d*1.98,.2],[d*1.95,.75],[d*2.1,1.36]],12,'#5b3a22');b.curve([[d*.72,1.3],[d*1.1,1.2],[d*1.5,1.12]],9,'#5b3a22')}b.curve([[PI,.15],[PI,1.45]],12,'#5b3a22')
  return {b,arm:'#b27c49',foot:'#9c6a3d',eyeY:1.2,eyeA:.42,neck:.8,bits:[...eyes(b,.42,1.2),...[-1,1].map(d=>put(ball(),'#f6e4c6',b.at(d*.34,1.02,-.05),[0,0,0],[.15,.13,.13])),put(ball(),'#4b2c1c',b.at(0,1.1,.06),[0,0,0],[.042,.03,.035]),...[-.022,.022].map(x=>put(box(.036,.06,.02),'#fffdf4',[x,.97,b.at(0,.97,.065)[2]])),...[-1,1].flatMap(d=>ear(b,d,1.25,1.44,[.1,.13,.06],'#b27c49','#f0cfa4',.35)),
   tail([[0,.25,-.36],[0,.3,-.68],[0,.75,-.84],[0,1.12,-.74],[0,1.3,-.92]],.13,.2,u=>u<.12?'#8f5d33':'#c9935c')]}},
 ()=>{const b=torso(EGG.map(([r,y])=>[r*1.04,y]));b.fill('#a5744a');b.spot(0,.44,.33,.4,'#f0ddbb',.25);for(let j=0;j<4;j++)for(let i=-1;i<2;i++)b.spot((i+(j%2-.5)*.5)*.32,.24+j*.13,.022,.045,'#a5744a',.3);b.spot(-.4,1.17,.235,.21,'#fbeed6',.1);b.spot(.4,1.17,.235,.21,'#fbeed6',.1);b.spot(0,1.02,.12,.1,'#fbeed6',.3);for(let j=0;j<4;j++)for(let i=0;i<5;i++)b.spot(PI+(i-2+(j%2)/2)*.5,.3+j*.2,.09,.05,'#8a5c37',.7)
  return {b,arm:'#94643d',foot:'#e6b04a',eyeY:1.2,eyeA:.42,neck:.86,wing:1,bits:[...eyes(b,.42,1.19,.055),put(cone(10),'#eeb23c',b.at(0,1.08,.035),[2.7,0,0],[.045,.13,.05]),...[-1,1].map(d=>put(cone(10),'#8a5c37',b.at(d*1.0,1.42,-.02),[-.1,0,-d*.5],[.09,.24,.07])),put(cone(10),'#8a5c37',[0,.22,-.46],[-1.9,0,0],[.17,.32,.06])]}},
 ()=>{const b=torso(EGG.map(([r,y])=>[r*1.03,y*.985]));b.fill('#4c4a52');b.spot(0,.42,.33,.38,'#5e5b63',.8)
  return {b,arm:'#47454d',hand:'#f0a48c',foot:'#ea9b83',eyeY:1.22,eyeA:.46,neck:.86,bits:[...eyes(b,.48,1.22,.032),put(cone(16),'#54515a',b.at(0,1.1,.06),[PI/2-.12,0,0],[.15,.34,.13]),put(ball(),'#ef8f80',b.at(0,1.12,.25),[0,0,0],[.075,.068,.07]),...[-1,1].flatMap(d=>[-.25,0,.25].map(r=>put(tube(5),'#d9d3d0',[d*.17,1.1+r*.12,.54],[0,d*.4,PI/2+d*r],[.004,.2,.004]))),put(cone(8),'#ea9b83',[0,.2,-.47],[-1.9,0,0],[.04,.22,.04])]}},
 ()=>{const b=torso(BIG.map(([r,y])=>[r*(y>.85?.95:1),y]));b.fill('#6b5345');b.band(.96,1.7,'#dcbd97',.03);b.spot(0,.5,.28,.5,'#e3bd8f',.45);b.spot(0,1.0,.3,.14,'#f3dab4',.6);b.spot(PI,1.2,.62,.5,'#765c4c',.35)
  return {b,arm:'#5d483c',foot:'#4e3b31',eyeY:1.22,eyeA:.44,neck:.8,bits:[...eyes(b,.46,1.21),put(ball(),'#f3dab4',b.at(0,1.05,-.02),[0,0,0],[.15,.1,.12]),put(ball(),'#3a241b',b.at(0,1.13,.08),[0,0,0],[.085,.062,.06]),...[-1,1].map(d=>put(ball(),'#765c4c',b.at(d*1.3,1.4,-.01),[0,0,0],[.075,.075,.05])),tail([[0,.22,-.34],[0,.13,-.62],[0,.12,-.95],[0,.2,-1.2]],.17,.07,'#5d483c')]}},
 ()=>{const b=torso(EGG);b.fill('#83b53f');b.spot(0,.44,.28,.4,'#dbe08d',.3);for(let i=0;i<26;i++)b.spot(PI+(rnd()-.5)*3,.3+rnd()*1.0,.05,.04,'#6fa032',.7)
  const spikes=[];for(let i=0;i<7;i++){const y=1.44-i*.18,p=b.at(PI,y,.02);spikes.push(put(cone(6),'#5c8a2a',p,[-1.1,0,0],[.075,.15,.055]))}
  return {b,arm:'#78a838',foot:'#6d9c31',eyeY:1.34,eyeA:.42,neck:.86,bits:[...spikes,...[-1,1].map(d=>put(ball(),'#83b53f',b.at(d*.5,1.42,-.06),[0,0,0],[.11,.11,.11])),...eyes(b,.44,1.42,.05,.02),put(ball(),'#8cbd47',b.at(0,1.12,.1),[.1,0,0],[.25,.13,.29]),put(ball(),'#d3dc8a',b.at(0,1.03,.08),[.1,0,0],[.235,.075,.27]),...[-1,1].map(d=>put(ball(.7),'#53801f',[d*.09,1.23,.66],[0,0,0],[.03,.022,.03])),...[-1,1].flatMap(d=>[0,1,2].map(i=>put(cone(6),'#fffdf2',[d*(.21-i*.045),1.045,.55+i*.055],[PI,0,0],[.022,.06,.022]))),
   tail([[0,.25,-.34],[0,.14,-.66],[0,.12,-1.0],[0,.24,-1.3]],.2,.03,'#7fb03c'),...[0,1,2].map(i=>put(cone(6),'#5c8a2a',[0,.33-i*.05,-.6-i*.2],[-.5,0,0],[.06,.13,.05]))]}},
 ()=>{const b=torso(BIG);b.fill('#eb9a40');b.spot(0,.42,.27,.38,'#fff0d6',.35);b.spot(0,1.0,.27,.15,'#fff4e0',.3);for(const d of [-1,1])for(let j=0;j<4;j++)b.curve([[d*(1.35+j%2*.1),.35+j*.13],[d*1.9,.33+j*.13],[d*2.5,.36+j*.13]],8,'#cd7526');for(let i=-1;i<2;i++)b.curve([[i*.2,1.3],[i*.24,1.42]],8,'#cd7526');for(const d of [-1,1])for(let j=0;j<2;j++)b.curve([[d*1.0,1.12-j*.09],[d*1.3,1.13-j*.1],[d*1.6,1.1-j*.1]],7,'#cd7526');for(let i=-2;i<3;i++)b.curve([[PI+i*.4,1.12],[PI+i*.34,1.4]],9,'#cd7526')
  return {b,arm:'#e59038',hand:'#fff0d6',foot:'#f0a24a',eyeY:1.2,eyeA:.42,neck:.8,bits:[...eyes(b,.42,1.2),...[-1,1].map(d=>put(ball(),'#fff4e0',b.at(d*.12,1.04,-.02),[0,0,0],[.085,.065,.07])),put(ball(.7),'#e8837c',b.at(0,1.1,.045),[0,0,0],[.032,.022,.025]),...[-1,1].flatMap(d=>[put(cone(14),'#eb9a40',[d*.285,1.55,0],[0,0,-d*.3],[.15,.32,.07]),put(cone(12),'#f5b7a4',[d*.283,1.53,.04],[0,0,-d*.3],[.1,.23,.045])]),
   tail([[0,.28,-.38],[0,.32,-.66],[.05,.66,-.82],[.02,1.05,-.72],[-.08,1.28,-.8]],.075,.06,u=>Math.floor(u*8)%2?'#cd7526':'#eb9a40')]}}
]
function spoon(){ // 모두가 들고 뛰는 급식 숟가락
 return [put(tube(8),'#cfd6d8',[0,-.52,.17],[PI/2-.5,0,0],[.017,.34,.017]),put(ball(.8),'#e3e9ea',[0,-.38,.36],[-.5,0,0],[.062,.022,.085])]
}
const stock=[],accMat=()=>accMat.m??=(()=>{const cv=document.createElement('canvas');cv.width=cv.height=8;const c=cv.getContext('2d');c.fillStyle='#fff';c.fillRect(0,0,8,8);const m=plush(tex(cv),.45,.12);return m})()
function limbs(o,arm,hand,foot){
 const A=(d)=>{const w=o.flip?[.055,.27,.13]:o.wing?[.075,.29,.17]:[.105,.255,.115];return [put(ball(),(x,y)=>hand&&y<-.42?hand:arm,[0,-.2,0],[0,0,0],w),...(o.wing?[0,1,2].map(i=>put(ball(.6),i%2?'#7f5431':'#a5744a',[d*.03,-.2-i*.1,-.03],[0,0,0],[.06,.12-.01*i,.15-.02*i])):[]),...(!o.wing&&!o.flip?[put(ball(.8),hand||arm,[0,-.4,.01],[0,0,0],[.095,.09,.1])]:[])]}
 const F=()=>[put(ball(),foot,[0,-.16,.06],[0,0,0],[.135,.075,.2])]
 return {armL:shade(merge(A(-1))),armR:shade(merge([...A(1),...spoon()])),armN:shade(merge(A(1))),foot:merge(F())}
}
function parts(i){
 if(stock[i])return stock[i]
 const o=MAKE[i](),b=o.b;fur(b.c);b.g.userData.uvBody=1;paint(b.g,'#fff')
 const mat=plush(tex(b.cv)),L=limbs(o,o.arm,o.hand,o.foot)
 return stock[i]={...o,mat,body:shade(merge([b.g,...o.bits])),...L}
}
// 꾸미기: 동물 머리와 목 크기에 맞춰 만듭니다
const wearCache={}
function wear(i,kind,n){
 if(!n)return null
 const id=i+'-'+kind+'-'+n;if(wearCache[id])return wearCache[id]
 const o=parts(i),b=o.b,top=b.top,g=[],up=o.puff||0
 if(kind===0){
  const y=top-.2+up*1.2,R=b.R(top-.2)+.045+up
  if(n===1)g.push(put(new T3.SphereGeometry(1,22,10,0,PI*2,0,PI/2),'#d93a2b',[0,y,-.01],[-.12,0,0],[R,R*.8,R*.96]),put(new T3.CylinderGeometry(1,1,.05,20,1,false,-PI/2,PI),'#b72a1f',[0,y+.03,R*.55],[.12,0,0],[R*.8,1,R*.75]),put(ball(.6),'#f2f0e6',[0,y+R*.8,-.05],[0,0,0],[.035,.022,.035]))
  if(n===2)g.push(put(ball(),'#1f6a63',[.05,y+R*.5,-.03],[-.1,0,-.2],[R*1.18,R*.36,R*1.12]),put(tube(18),'#174f4b',[0,y+.13,-.01],[-.06,0,-.08],[R*.86,.09,R*.84]),put(tube(6),'#174f4b',[.1,y+R*.85+.03,-.03],[0,0,-.4],[.016,.1,.016]))
  if(n===3){const r=R*.68,Y=top-.04+up;g.push(put(new T3.CylinderGeometry(1.06,1,1,24,1,true),'#f0b62c',[0,Y+.05,0],[0,0,0],[r,.14,r]),put(new T3.CylinderGeometry(1.0,.95,1,24,1,true).scale(-1,1,1),'#b97f14',[0,Y+.05,0],[0,0,0],[r,.14,r]),put(ringG(1,.09),'#ffd75e',[0,Y-.02,0],[PI/2,0,0],[r,r,r*1.1]));for(let k=0;k<7;k++){const a=k*2*PI/7;g.push(put(cone(8),'#f0b62c',[r*1.05*sin(a),Y+.18,r*1.05*cos(a)],[0,0,0],[r*.27,.17,.03+r*.1]),put(ball(.6),'#ffe28a',[r*1.08*sin(a),Y+.275,r*1.08*cos(a)],[0,0,0],[.03,.03,.03]),put(ball(.5),k%2?'#2f8f83':'#d23a34',[r*1.08*sin(a),Y+.06,r*1.08*cos(a)],[0,0,0],[.03,.035,.03]))}}
 }
 if(kind===1){
  const y=o.eyeY,z=b.at(o.eyeA,y,.075)[2]+(i===9?.02:0),x=Math.abs(b.at(o.eyeA,y)[0])*1.02
  for(const d of [-1,1]){if(n===1)g.push(put(tube(20),'#191719',[d*x,y,z],[PI/2,0,-d*.18],[.135,.03,.115]),put(ball(.5),'#6d7a85',[d*x-.045,y+.045,z+.017],[0,0,.5],[.035,.014,.006]));else g.push(put(ringG(.125,.016),'#c99a3a',[d*x,y,z],[0,d*.12,0]));g.push(put(box(.018,.022,.36),n===1?'#191719':'#c99a3a',[d*(x+.125),y+.02,z-.18],[0,-d*.14,0]))}
  g.push(put(box(Math.max(.03,x*2-.24),.024,.022),n===1?'#191719':'#c99a3a',[0,y+.03,z+.01]))
 }
 if(kind===2){
  const y=o.neck,R=b.R(y)+.012+up*.8,f=b.flat,front=[0,y-.05,R*f+.05]
  if(n===1)g.push(put(ringG(1,.075),'#c7372b',[0,y,0],[PI/2-.12,0,0],[R,R*f,R]),put(ball(),'#efb92f',[0,y-.13,R*f+.05],[0,0,0],[.085,.085,.085]),put(box(.012,.05,.02),'#5a3a10',[0,y-.17,R*f+.13]))
  if(n===2)g.push(put(ringG(1,.085),'#efb92f',[0,y-.02,.01],[PI/2-.22,0,0],[R,R*f,R]),put(tube(20),'#ffd35a',[0,y-.17,R*f+.07],[PI/2-.15,0,0],[.11,.035,.11]),put(tube(5),'#d99a1c',[0,y-.17,R*f+.09],[PI/2-.15,0,0],[.055,.035,.055]))
  if(n===3||n===4){const c=n===3?'#1f7d78':'#a57bd0',k=n===3?1:1.15;g.push(put(ringG(1,n===3?.03:.05),c,[0,y,0],[PI/2-.1,0,0],[R,R*f,R]));for(const d of [-1,1])g.push(put(cone(4),c,[d*.11*k,front[1],front[2]],[0,0,d*PI/2],[.1*k,.17*k,.05]));g.push(put(ball(.7),n===3?'#155c58':'#8259b0',front,[0,0,0],[.045,.05,.045]));if(n===4)for(const d of [-1,1])g.push(put(box(.05,.24,.02),c,[d*.06,front[1]-.15,front[2]-.005],[-.1,0,d*.25]))
   if(n===4){for(const d of [-1,1])g.push(put(cone(4),c,[d*.13,y,-R*f-.05],[0,0,d*PI/2],[.12,.2,.05]),put(box(.055,.3,.02),c,[d*.07,y-.18,-R*f-.05],[.12,0,d*.22]))}}
  if(n===5){const q=(x,yy)=>Math.floor((Math.atan2(x,1)+9)*5)%2?'#9c2b36':'#f0ae3c';g.push(put(new T3.TorusGeometry(1,.17,10,36),(x,Y)=>Math.floor((Math.atan2(Y,x)+PI)*2.86)%2?'#9c2b36':'#f0ae3c',[0,y,0],[PI/2,0,0],[R*.98,R*f*.98,.62]));for(let k=0;k<5;k++)g.push(put(box(.15,.085,.05),k%2?'#f0ae3c':'#9c2b36',[.17+k*.012,y-.08-k*.083,-R*f-.055-k*.012],[.14,0,.1]))}
 }
 return wearCache[id]=merge(g)
}
const body=(g,m)=>{const s=new T3.Mesh(g,m);s.frustumCulled=false;return s}
function make(i,style=[0,0,0],opt={}){
 const o=parts(i),g=new T3.Group(),lean=new T3.Group(),mid=new T3.Group(),b=o.b;g.add(lean);lean.add(mid);mid.add(body(o.body,o.mat))
 const ay=o.duck?.72:.82,ax=Math.max(.405,b.R(ay)+.03)+(o.puff||0)*.6,a=[ax,ay,.03],limb=(geo,x,y,z)=>{const q=new T3.Group();q.position.set(x,y,z);q.add(body(geo,o.mat));return q}
 const armL=limb(o.armL,-a[0],a[1],a[2]),armR=limb(opt.noSpoon?o.armN:o.armR,a[0],a[1],a[2]);mid.add(armL,armR)
 const footL=limb(o.foot,-.19,.2,.03),footR=limb(o.foot,.19,.2,.03);lean.add(footL,footR)
 const acc=[null,null,null];const ch={i,style:null,g,lean,mid,armL,armR,footL,footR,top:b.top,seed:i*1.7,dress(st){st=st||[0,0,0];if(ch.style&&ch.style.join()===st.join())return;ch.style=st.slice();st.forEach((n,k)=>{if(acc[k]){mid.remove(acc[k]);acc[k]=null}const w=wear(i,k,n);if(w){acc[k]=body(w,accMat());mid.add(acc[k])}})}}
 ch.dress(style);return ch
}
// 토끼 선생님
let bunny
function teacher(){
 bunny??=(()=>{
  const P=[[0,.1],[.3,.1],[.46,.24],[.52,.5],[.46,.8],[.36,1.04],[.37,1.15],[.57,1.28],[.65,1.48],[.6,1.7],[.44,1.88],[.24,1.98],[.08,2.02],[0,2.025]],b=torso(P,.88)
  b.fill('#fbf4f1');b.band(.78,1.12,'#ffffff',.01)
  b.poly([[-2.45,.2],[2.45,.2],[2.6,.8],[-2.6,.8]],'#2b2a2d');b.band(.75,.82,'#2b2a2d',.001);b.poly([[-.62,.78],[.62,.78],[.52,1.05],[-.52,1.05]],'#2b2a2d');for(const d of [-1,1]){b.curve([[d*.48,1.02],[d*.7,1.12],[d*1.2,1.16]],15,'#2b2a2d');b.curve([[d*1.2,1.16],[d*2.4,1.1],[d*3.5,.8]],15,'#2b2a2d');b.spot(d*.62,1.42,.13,.1,'#ffb3ad',.9)}
  for(const d of [-1,1]){b.curve([[d*.18,1.72],[d*.3,1.69],[d*.48,1.75]],5,'#4a3328');for(let k=0;k<3;k++)b.curve([[d*(.42+k*.045),1.61-k*.035],[d*(.5+k*.05),1.63-k*.03]],3.5,'#2a1a14')}
  b.curve([[-.09,1.36],[0,1.32],[.09,1.36]],4,'#7a4238');fur(b.c,.5);b.g.userData.uvBody=1;paint(b.g,'#fff')
  const e=[-1,1].flatMap(d=>{const p=b.at(d*.34,1.54,-.015);return [put(ball(),'#2a1712',p,[0,d*.34,0],[.07,.085,.045]),put(ball(.6),'#fff',[p[0]-.02,p[1]+.035,p[2]+.04],[0,0,0],[.022,.024,.014]),put(ball(.5),'#fff',[p[0]+.02,p[1]-.03,p[2]+.042],[0,0,0],[.011,.011,.008])]})
  const ears=[-1,1].flatMap(d=>[put(ball(),'#fbf4f1',[d*.25,2.28,-.02],[0,0,-d*.16],[.14,.4,.09]),put(ball(),'#f7aeb0',[d*.25,2.28,.045],[0,0,-d*.16],[.085,.3,.05])])
  const bow=[-1,1].flatMap(d=>[put(cone(4),'#2b2a2d',[d*.13,.76,-.5],[0,0,d*PI/2],[.1,.2,.05]),put(box(.07,.3,.03),'#232225',[d*.08,.58,-.52],[.1,0,d*.2])])
  const pocket=[put(box(.44,.24,.03),'#3d3b41',[0,.55,.475],[-.03,0,0]),put(tube(6),'#c98a4a',[.1,.68,.47],[0,0,-.15],[.014,.24,.014]),put(cone(6),'#7a3f22',[.12,.84,.47],[0,0,-.15],[.026,.1,.02]),put(tube(6),'#b97838',[.17,.67,.465],[0,0,-.3],[.014,.22,.014])]
  const L=limbs({},'#fbf4f1','#fbf4f1','#f7eeea'),arm=(d)=>merge([put(ball(),'#fff',[0,-.1,0],[0,0,0],[.16,.2,.16]),put(ball(),'#fbf4f1',[0,-.3,.02],[0,0,0],[.105,.24,.11]),put(ball(.8),'#fbf4f1',[0,-.5,.03],[0,0,0],[.115,.11,.115])])
  return {b,mat:plush(tex(b.cv)),geo:shade(merge([b.g,...e,...ears,...bow,...pocket,put(ball(.7),'#f08f97',b.at(0,1.44,.01),[0,0,0],[.045,.03,.03]),put(ball(),'#fff',[0,.4,-.5],[0,0,0],[.15,.15,.13])])),armL:arm(-1),armR:arm(1),foot:merge([put(ball(),'#f7eeea',[0,-.1,.08],[0,0,0],[.2,.11,.29])])}
 })()
 const o=bunny,g=new T3.Group(),mid=new T3.Group();g.add(mid);mid.add(body(o.geo,o.mat));const limb=(geo,x,y)=>{const q=new T3.Group();q.position.set(x,y,0);q.add(body(geo,o.mat));return q}
 const armL=limb(o.armL,-.44,1.02),armR=limb(o.armR,.44,1.02),footL=limb(o.foot,-.24,.2),footR=limb(o.foot,.24,.2);mid.add(armL,armR);g.add(footL,footR);return {g,mid,armL,armR,footL,footR}
}
let bearParts
function chef(){
 bearParts??=(()=>{const b=torso(BIG.map(([r,y])=>[r*1.08,y]));b.fill('#8a5a38');b.spot(0,.42,.36,.4,'#fffdf6',.05);b.band(.1,.74,'#fffdf6',.01);b.spot(0,1.02,.2,.14,'#e8c69c',.2);fur(b.c);b.g.userData.uvBody=1;paint(b.g,'#fff')
  const hat=[put(tube(20),'#fffdf6',[0,1.55,0],[0,0,0],[.33,.24,.33]),...[0,1,2,3,4,5].map(k=>put(ball(),'#fff',[.2*sin(k),1.75+.03*(k%2),.2*cos(k)],[0,0,0],[.2,.17,.2])),put(ball(),'#fff',[0,1.82,0],[0,0,0],[.22,.16,.22])]
  const L=limbs({},'#8a5a38','#7a4d2f','#6e452a'),ladle=[put(tube(8),'#cfd6d8',[0,-.62,.3],[PI/2-.6,0,0],[.022,.62,.022]),put(new T3.SphereGeometry(1,14,8,0,PI*2,PI/2,PI/2),'#e3e9ea',[0,-.42,.62],[-.4,0,0],[.13,.13,.13])]
  return {mat:plush(tex(b.cv)),geo:shade(merge([b.g,...eyes(b,.36,1.2),put(ball(),'#e8c69c',b.at(0,1.05,-.02),[0,0,0],[.14,.1,.12]),put(ball(),'#2b1a12',b.at(0,1.1,.09),[0,0,0],[.055,.04,.04]),...[-1,1].flatMap(d=>ear(b,d,1.5,1.42,[.12,.12,.07],'#7a4d2f','#e8c69c',.5)),put(cone(4),'#d93a2b',[-.1,.86,.5],[0,0,-PI/2],[.09,.17,.05]),put(cone(4),'#d93a2b',[.1,.86,.5],[0,0,PI/2],[.09,.17,.05]),...hat])),armL:L.armL,armR:merge([L.armN,...ladle]),foot:L.foot,at:b.at(1.45,.8,-.02)}})()
 const o=bearParts,g=new T3.Group(),mid=new T3.Group(),limb=(geo,x,y)=>{const q=new T3.Group();q.position.set(x,y,0);q.add(body(geo,o.mat));return q};g.add(mid);mid.add(body(o.geo,o.mat));const armL=limb(o.armL,-o.at[0],o.at[1]),armR=limb(o.armR,o.at[0],o.at[1]);mid.add(armL,armR);g.add(limb(o.foot,-.2,.2),limb(o.foot,.2,.2));return {g,mid,armL,armR}
}
// 동작. mode: run walk stand jump caught stun sleep cheer. s는 달린 거리, t는 시간
function pose(ch,mode,t,s=0,v=0,tilt=0){
 const {lean,mid,armL,armR,footL,footR}=ch,q=s*1.02+ch.seed,k=x=>x;let y=0,rx=0,rz=0,ry=0,sq=1,aL=[0,0,-.2],aR=[0,0,.2],fL=0,fR=0,lL=0,lR=0
 if(mode==='run'||mode==='boost'){const a=q*1.55,f=Math.min(1,v/14);y=.13*Math.abs(sin(a))*(.5+.5*f);sq=1+.05*cos(2*a);rx=(mode==='boost'?.34:.17)*f;rz=.075*sin(a);fL=1.05*sin(a);fR=-fL;lL=Math.max(0,cos(a))*.2;lR=Math.max(0,-cos(a))*.2;aL=[-1.25*sin(a)-.2,0,-.42];aR=[1.25*sin(a)-.35,0,.42];if(mode==='boost'){aL=[.9,0,-.75];aR=[.9,0,.75]}}
 else if(mode==='walk'){const a=q*2.3;y=.03*Math.abs(sin(a));rz=.05*sin(a);rx=-.06;ry=.1*sin(a*.5);fL=.45*sin(a);fR=-fL;lL=Math.max(0,cos(a))*.09;lR=Math.max(0,-cos(a))*.09;aL=[.75,0,.28];aR=[.75,0,-.28]}
 else if(mode==='jump'){rx=.12;sq=1.05;fL=.7;fR=-.35;aL=[-.3,0,-1.9];aR=[-.3,0,1.9]}
 else if(mode==='caught'){rz=.07*sin(t*7);y=.02*Math.abs(sin(t*7));aL=[0,0,-2.75+.1*sin(t*13)];aR=[0,0,2.75-.1*sin(t*13)]}
 else if(mode==='stun'){rz=.24*sin(t*9);rx=-.1;ry=t*7%6.28*(t<.45?1:0);aL=[-.4,0,-1.2+.3*sin(t*12)];aR=[-.4,0,1.2+.3*sin(t*11)];sq=.96}
 else if(mode==='sleep'){const a=q*1.4;rz=.16*sin(t*1.6);rx=.16+.06*sin(t*1.9);y=.02;fL=.3*sin(a);fR=-fL;aL=[-.1,0,-.05];aR=[-.1,0,.05]}
 else if(mode==='cheer'){const a=t*7+ch.seed;y=.24*Math.max(0,sin(a));sq=1+.06*sin(a);rz=.06*sin(a*.5);aL=[0,0,-2.5-.3*sin(a)];aR=[0,0,2.5+.3*sin(a)];lL=lR=0}
 else if(mode==='hold'){const a=t*3+ch.seed;y=.02*Math.abs(sin(a));rz=.03*sin(a);aL=[-1.15,0,.25];aR=[-1.15,0,-.25]}
 else{const a=t*2.4+ch.seed;sq=1+.012*sin(a);rz=.022*sin(a*.7);aL=[.05*sin(a),0,-.22];aR=[-.05*sin(a),0,.22]}
 mid.position.y=y;mid.rotation.set(rx,ry,rz+tilt);mid.scale.set(1/Math.sqrt(sq),sq,1/Math.sqrt(sq))
 armL.rotation.set(...aL);armR.rotation.set(...aR);footL.rotation.x=fL;footR.rotation.x=fR;footL.position.y=.2+lL+(mode==='jump'||mode==='cheer'?y*.9:0);footR.position.y=.2+lR+(mode==='jump'||mode==='cheer'?y*.9:0)
 footL.position.z=.03-.0+(-fL*.16);footR.position.z=.03+(-fR*.16)
}
return {make,teacher,chef,pose,merge,put,ball,cone,tube,box,ringG,tail,paint,plush,tex,smooth,parts,V}
})()
