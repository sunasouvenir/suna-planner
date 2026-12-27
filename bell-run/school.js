// 학교: 교실 복도 → 미술실 앞 → 운동장 옆길 → 급식실 앞 → 급식실. 달리는 방향은 -z, 거리 d는 z=-d 입니다
const School=(()=>{
const T3=THREE,PI=Math.PI,sin=Math.sin,cos=Math.cos,{put,ball,cone,tube,box,ringG}=Cast
const AW=2048,AH=2048,cv=document.createElement('canvas');cv.width=AW;cv.height=AH;const c=cv.getContext('2d'),cell={}
let ax=16,ay=8,arow=0
function art(name,w,h,draw){if(ax+w+8>AW){ax=8;ay+=arow+8;arow=0}if(ay+h>AH)throw Error('atlas '+name);cell[name]=[ax,ay,w,h];c.save();c.translate(ax,ay);c.beginPath();c.rect(0,0,w,h);c.clip();draw(w,h);c.restore();ax+=w+8;arow=Math.max(arow,h)}
c.fillStyle='#fff';c.fillRect(0,0,8,8)
const txt=(s,x,y,size,col,f='BellTitle',al='center',w=400)=>{c.font=`${w} ${size}px ${f},sans-serif`;c.fillStyle=col;c.textAlign=al;c.textBaseline='middle';c.fillText(s,x,y)}
const lg=(x,y,X,Y,...s)=>{const g=c.createLinearGradient(x,y,X,Y);s.forEach((k,i)=>g.addColorStop(i/(s.length-1),k));return g}
const dot=(x,y,r,col,ry=r)=>{c.fillStyle=col;c.beginPath();c.ellipse(x,y,r,ry,0,0,7);c.fill()}
function drawAtlas(){
 const R=Rules.rng(11)
 for(const [i,n] of ['3-1','3-2','3-3','3-4','미술실','공예실'].entries())art('sign'+i,220,96,(w,h)=>{c.fillStyle='#fffdf3';c.fillRect(0,0,w,h);c.fillStyle=i<4?'#2f7d5b':'#c65a34';c.fillRect(0,0,w,14);c.fillRect(0,h-14,w,14);txt(n,w/2,h/2+3,n.length>3?48:54,'#2b2a28')})
 art('goal',1100,210,(w,h)=>{c.fillStyle=lg(0,0,0,h,'#ef4a32','#d7301f');c.fillRect(0,0,w,h);c.strokeStyle='#ffd23e';c.lineWidth=12;c.strokeRect(14,14,w-28,h-28);txt('급식실',w/2,h/2+8,150,'#fff8e2')})
 art('slow',256,360,(w,h)=>{c.fillStyle='#fffaf0';c.fillRect(0,0,w,h);c.fillStyle='#e23f2c';c.fillRect(0,0,w,92);txt('뛰지 마세요',w/2,50,40,'#fff');c.strokeStyle='#e23f2c';c.lineWidth=16;c.beginPath();c.arc(w/2,220,86,0,7);c.stroke();c.strokeStyle='#2b2a28';c.lineWidth=15;c.lineCap='round';c.lineJoin='round';dot(w/2+22,168,17,'#2b2a28');for(const p of [[[140,192],[122,236],[150,254],[142,288]],[[122,236],[104,262],[78,258]],[[142,198],[170,216],[186,206]],[[138,200],[108,206],[96,226]]]){c.beginPath();p.forEach(q=>c.lineTo(...q));c.stroke()}c.strokeStyle='#e23f2c';c.beginPath();c.moveTo(68,159);c.lineTo(188,281);c.stroke()})
 art('right',256,360,(w,h)=>{c.fillStyle='#2f7d5b';c.fillRect(0,0,w,h);txt('우측통행',w/2,64,50,'#fffbe6');c.fillStyle='#ffd23e';c.beginPath();for(const p of [[128,120],[208,210],[160,210],[160,322],[96,322],[96,210],[48,210]])c.lineTo(...p);c.fill()})
 art('menu',400,520,(w,h)=>{c.fillStyle='#214a3c';c.fillRect(0,0,w,h);c.strokeStyle='#c58d4e';c.lineWidth=20;c.strokeRect(10,10,w-20,h-20);txt('오늘의 급식',w/2,72,52,'#ffe28a');['차조밥','소고기미역국','치킨 (특식!)','배추김치','딸기우유'].forEach((s,i)=>txt(s,w/2,160+i*68,i===2?46:38,i===2?'#ff9d6b':'#f4f1e2',i===2?'BellTitle':'BellBody','center',i===2?400:700))})
 art('show',400,300,(w,h)=>{c.fillStyle='#2c4b8a';c.fillRect(0,0,w,h);txt('도자기 전시회',w/2,54,48,'#fff6dc');dot(w/2,180,130,'#fffdf5',84);dot(w/2,180,104,'#f1ecdf',64);for(let i=0;i<9;i++){const a=i*.698;dot(w/2+72*cos(a),180+42*sin(a),13,['#3a67b8','#e2674e','#efb63c'][i%3])}dot(w/2,180,26,'#3a67b8',18)})
 const canvas=(n,draw)=>art('pic'+n,240,180,(w,h)=>{draw(w,h)})
 canvas(0,(w,h)=>{c.fillStyle=lg(0,0,0,h,'#1c3a78','#3d6db3');c.fillRect(0,0,w,h);for(let i=0;i<6;i++){const x=30+i*38,y=28+(i*37)%62;for(let k=5;k>0;k--){c.strokeStyle=k%2?'#ffe07a':'#7fb0e0';c.lineWidth=2.5;c.beginPath();c.arc(x,y,k*4,0,5);c.stroke()}dot(x,y,4,'#fff3b0')}c.strokeStyle='#a8ccec';c.lineWidth=5;for(let i=0;i<4;i++){c.beginPath();c.moveTo(0,80+i*9);c.bezierCurveTo(70,50+i*9,120,120+i*9,w,72+i*9);c.stroke()}c.fillStyle='#14263f';c.beginPath();c.moveTo(24,h);c.quadraticCurveTo(38,60,46,34);c.quadraticCurveTo(62,90,74,h);c.fill();c.fillStyle='#22406a';for(let i=0;i<6;i++)c.fillRect(90+i*24,138+(i%3)*6,18,50)})
 canvas(1,(w,h)=>{c.fillStyle='#f0cf72';c.fillRect(0,0,w,h);c.fillStyle='#d99c3a';c.fillRect(0,130,w,60);for(const [x,y,r] of [[70,60,30],[122,44,34],[172,64,29],[98,96,24],[150,100,25]]){for(let i=0;i<14;i++){const a=i*.449;c.strokeStyle=i%2?'#e8850f':'#f7b512';c.lineWidth=8;c.beginPath();c.moveTo(x,y);c.lineTo(x+r*cos(a),y+r*sin(a));c.stroke()}dot(x,y,r*.45,'#6b3d13')}c.fillStyle='#f7efd8';c.beginPath();c.moveTo(94,118);c.lineTo(150,118);c.lineTo(160,176);c.lineTo(84,176);c.fill();c.fillStyle='#5a86b5';c.fillRect(88,140,68,10)})
 canvas(2,(w,h)=>{c.fillStyle=lg(0,0,0,h,'#6aa3a1','#4d7fa3','#7b8fc4');c.fillRect(0,0,w,h);for(let i=0;i<34;i++)dot(R()*w,R()*h,14+R()*22,['#7fbfa6','#a8c7e6','#5f9a78','#c7b2dc'][i%4]+'88',3+R()*3);for(let i=0;i<9;i++){const x=R()*w,y=30+R()*130;dot(x,y,22,'#3f7a55',8);dot(x,y-5,8,'#f6b8c8',6);dot(x,y-6,4,'#fff')}})
 canvas(3,(w,h)=>{c.fillStyle='#16181f';c.fillRect(0,0,w,h);dot(120,190,70,'#a5792f',60);dot(128,92,38,'#f0cba4',46);c.fillStyle='#3f6cb4';c.beginPath();c.moveTo(80,84);c.quadraticCurveTo(110,22,166,58);c.lineTo(172,84);c.quadraticCurveTo(128,54,84,96);c.fill();c.fillStyle='#e7c052';c.beginPath();c.moveTo(80,60);c.lineTo(60,150);c.lineTo(88,130);c.lineTo(96,56);c.fill();dot(116,92,4,'#23150e');dot(142,92,4,'#23150e');dot(130,118,8,'#c6453c',4);dot(98,122,7,'#f7f3ea')})
 canvas(4,(w,h)=>{c.fillStyle='#fdf4df';c.fillRect(0,0,w,h);for(const [x,col] of [[60,'#e2574c'],[122,'#f3b63c'],[184,'#4d8fd6']]){dot(x,96,30,col,40);dot(x-10,80,8,'#ffffff88',12);c.fillStyle='#6b4a2f';c.fillRect(x-3,44,6,16);dot(x+12,48,13,'#59a86a',6)}c.fillStyle='#d9c6a0';c.fillRect(0,138,w,42)})
 canvas(5,(w,h)=>{c.fillStyle='#f6a9a0';c.fillRect(0,0,w,h);dot(120,110,58,'#eb9a40',52);for(const d of [-1,1]){c.fillStyle='#eb9a40';c.beginPath();c.moveTo(120+d*52,84);c.lineTo(120+d*46,34);c.lineTo(120+d*14,64);c.fill();dot(120+d*20,102,5,'#1c120d')}dot(120,122,17,'#fff4e0',12);dot(120,116,4,'#e8837c');txt('야옹',196,30,26,'#fff')})
 art('sky',512,340,(w,h)=>{c.fillStyle=lg(0,0,0,h,'#7fc4ec','#bfe6f7','#f3fbef');c.fillRect(0,0,w,h);for(const [x,y,s] of [[110,80,1],[330,50,.8],[430,130,1.1]])for(const [a,b,r] of [[-40,8,24],[-12,-8,34],[24,-2,30],[48,10,20]])dot(x+a*s,y+b*s,r*s,'#ffffffdd',r*s*.72);for(let i=0;i<26;i++){const x=i*21+R()*8,y=286+R()*20;dot(x,y,38+R()*22,['#6fae4e','#8cc35a','#5a9a47','#a7d36c'][i%4],40+R()*20)}for(let i=0;i<110;i++)dot(R()*w,250+R()*90,3+R()*5,['#c9e58a','#8cc35a','#4f8c40'][i%3])})
 art('class',512,240,(w,h)=>{c.fillStyle=lg(0,0,0,h,'#d9ecdf','#eee3c4');c.fillRect(0,0,w,h);c.fillStyle='#2d6353';c.fillRect(120,40,250,96);c.strokeStyle='#b98350';c.lineWidth=8;c.strokeRect(120,40,250,96);txt('4교시',246,88,40,'#e9f2e2');for(let i=0;i<5;i++){c.fillStyle='#d8a765';c.fillRect(20+i*100,172,76,14);c.fillStyle='#9aa7a5';c.fillRect(30+i*100,186,6,54);c.fillRect(80+i*100,186,6,54)}dot(440,62,26,'#fffdf5');c.strokeStyle='#333';c.lineWidth=4;c.beginPath();c.moveTo(440,62);c.lineTo(440,44);c.moveTo(440,62);c.lineTo(452,66);c.stroke();c.fillStyle='#ffffff40';c.beginPath();c.moveTo(40,0);c.lineTo(150,0);c.lineTo(40,h);c.lineTo(-70,h);c.fill()})
 art('q',160,160,(w,h)=>{c.fillStyle='#ffd23e';c.fillRect(0,0,w,h);c.fillStyle='#ffe88a';c.fillRect(0,0,w,20);c.strokeStyle='#e8952a';c.lineWidth=12;c.strokeRect(6,6,w-12,h-12);txt('?',w/2,h/2+10,120,'#d6331f')})
 art('shine',256,256,(w,h)=>{const g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,'#fff4cc00');g.addColorStop(.12,'#fff0c0');g.addColorStop(.85,'#ffedb6');g.addColorStop(1,'#fff4cc00');c.fillStyle=g;c.fillRect(14,0,w-28,h);c.clearRect(w/2-5,0,10,h);c.clearRect(0,h/2-5,w,10)})
 art('to',300,150,(w,h)=>{c.fillStyle='#ef4a32';c.fillRect(0,0,w,h);txt('급식실',112,h/2+5,58,'#fff8e2');c.fillStyle='#ffd23e';c.beginPath();for(const p of [[200,60],[240,60],[240,34],[286,75],[240,116],[240,90],[200,90]])c.lineTo(...p);c.fill()})
 art('chicken',620,150,(w,h)=>{c.fillStyle='#ffc93c';c.fillRect(0,0,w,h);txt('오늘은 치킨 나오는 날',w/2,h/2+5,62,'#a72a1a')})
 art('hush',200,140,(w,h)=>{c.fillStyle='#ffd9d2';c.fillRect(0,0,w,h);txt('쉿!',w/2,48,56,'#d6331f');txt('수업 중',w/2,104,36,'#7a3328')})
 art('eat',360,210,(w,h)=>{c.fillStyle='#fffaf0';c.fillRect(0,0,w,h);txt('골고루 먹기',w/2,40,44,'#2f7d5b');[['#e2574c',60],['#f3b63c',140],['#59a86a',220],['#a57bd0',300]].forEach(([k,x])=>{dot(x,122,34,k,38);dot(x-10,108,8,'#ffffff90');dot(x-9,122,3.5,'#222');dot(x+11,122,3.5,'#222');c.strokeStyle='#222';c.lineWidth=3;c.beginPath();c.arc(x+1,130,7,.3,2.8);c.stroke()})})
 art('screen',300,190,(w,h)=>{c.fillStyle=lg(0,0,w,h,'#dff3ff','#a9d6ef');c.fillRect(0,0,w,h);for(let i=0;i<3;i++)for(let j=0;j<2;j++){c.fillStyle='#ffffff70';c.fillRect(12+i*96,12+j*88,84,76)}})
}
let atlas,solid,glow,sheer
function textures(){
 drawAtlas();atlas=new T3.CanvasTexture(cv);atlas.colorSpace=T3.SRGBColorSpace;atlas.anisotropy=8
 solid=new T3.MeshLambertMaterial({map:atlas,vertexColors:true});glow=new T3.MeshBasicMaterial({map:atlas,vertexColors:true});sheer=new T3.MeshBasicMaterial({map:atlas,transparent:true,opacity:.26,depthWrite:false,blending:T3.AdditiveBlending,fog:true})
}
// 조각 도우미: 모든 조각이 그림 한 장을 나눠 써서 한 번에 그려집니다
const flat=g=>{const u=g.attributes.uv;for(let i=0;i<u.count;i++)u.setXY(i,4/AW,1-4/AH);g.userData.uvBody=1;return g}
const B=(w,h,d,col,x,y,z,r=[0,0,0])=>flat(put(box(w,h,d),col,[x,y,z],r))
const P=(geo,col,p,r,s)=>flat(put(geo,col,p,r,s))
const pic=(name,w,h,p,r=[0,0,0],col='#fff')=>{const g=put(new T3.PlaneGeometry(w,h),col,p,r),[x,y,a,b]=cell[name],u=g.attributes.uv;for(let i=0;i<u.count;i++)u.setXY(i,(x+1+u.getX(i)*(a-2))/AW,1-(y+1+(1-u.getY(i))*(b-2))/AH);g.userData.uvBody=1;return g}
const LEFT=[0,PI/2,0],RIGHT=[0,-PI/2,0],W=3.95 // 왼쪽 벽과 오른쪽 벽을 보는 방향
const MOD=20
const leaf=(x,y,z,s=1)=>[P(tube(10),'#c9693f',[x,y+.13*s,z],[0,0,0],[.14*s,.26*s,.14*s]),...[0,1,2,3,4,5].map(i=>P(ball(.5),i%2?'#4f9a4d':'#74b858',[x+.11*s*sin(i*1.05),y+.42*s+.06*(i%3)*s,z+.11*s*cos(i*1.05)],[.5*cos(i*1.05),0,-.5*sin(i*1.05)],[.06*s,.2*s,.03*s]))]
function windowsRight(o,low,hi,frame,n=4){const w=MOD/n;for(let i=0;i<n;i++){const z=-w*(i+.5);o.glow.push(pic('sky',w-.7,2.35,[W-.02,2.15,z],RIGHT));for(const y of [.95,3.35])o.solid.push(B(.14,.12,w-.5,frame,W-.06,y,z));for(const d of [-1,0,1])o.solid.push(B(.12,2.4,.09,frame,W-.06,2.15,z+d*(w/2-.33)));o.solid.push(B(.34,.07,w-.4,'#f6efdc',W-.16,.93,z));o.sheer.push(put(new T3.PlaneGeometry(3.4,w-1.0),'#fff',[1.7,.018,z-.7],[-PI/2,0,0]));const g=o.sheer.at(-1),[x,y,a,b]=cell.shine,u=g.attributes.uv,p=g.attributes.position;for(let k=0;k<4;k++){p.setZ(k,p.getZ(k)+(u.getX(k)<.5?-1.1:0));u.setXY(k,(x+1+u.getY(k)*(a-2))/AW,1-(y+1+(1-u.getX(k))*(b-2))/AH)}g.userData.uvBody=1}
 o.solid.push(B(.1,.95,MOD,low,W,.47,-MOD/2),B(.1,.6,MOD,hi,W,3.65,-MOD/2));for(let i=0;i<=n;i++)o.solid.push(B(.16,2.6,.62,hi,W,2.15,-w*i))}
function shell(o,low,hi,trim,right=true){
 o.solid.push(B(.1,1.25,MOD,low,-W,.62,-MOD/2),B(.13,.07,MOD,trim,-W,1.27,-MOD/2),B(.1,2.7,MOD,hi,-W,2.6,-MOD/2),B(.16,.16,MOD,trim,-W,.08,-MOD/2),B(.16,.16,MOD,trim,W,.08,-MOD/2))
 o.glow.push(B(8,.1,MOD,'#eee5cd',0,3.98,-MOD/2));for(let i=0;i<4;i++){o.glow.push(B(8,.16,.22,'#e2d6b8',0,3.88,-i*5));for(const x of [-1.5,1.5])o.glow.push(B(.34,.05,2.6,'#fffef4',x,3.9,-i*5-2.5))}
 for(const x of [-W,W])o.solid.push(B(.34,3.95,.4,hi,x,1.97,0));if(!right)o.solid.push(B(.1,1.25,MOD,low,W,.62,-MOD/2),B(.13,.07,MOD,trim,W,1.27,-MOD/2),B(.1,2.7,MOD,hi,W,2.6,-MOD/2))
}
const door=(o,z,wood='#c08a52')=>{o.solid.push(B(.16,2.75,2.1,wood,-W+.02,1.38,z),B(.1,2.5,.95,'#d5a068',-W+.08,1.27,z-.48),B(.1,2.5,.95,'#d5a068',-W+.12,1.27,z+.48),B(.06,.24,.05,'#5b4632',-W+.19,1.15,z+.12));for(const d of [-.48,.48])o.glow.push(pic('screen',.62,.95,[-W+(d<0?.14:.18),1.75,z+d],LEFT))}
const signboard=(o,n,z)=>{o.solid.push(B(.9,.06,.06,'#777',-W+.45,3.32,z),pic('sign'+n,.98,.43,[-W+.62,3.02,z+.035]),pic('sign'+n,.98,.43,[-W+.62,3.02,z-.035],[0,PI,0]),B(1.0,.45,.05,'#e9e2cd',-W+.62,3.02,z))}
const poster=(o,n,w,h,y,z)=>o.solid.push(B(.03,h+.06,w+.06,'#fff',-W+.07,y,z),pic(n,w,h,[-W+.095,y,z],LEFT))
const zones=[
 v=>{ // 교실 복도
  const o={solid:[],glow:[],sheer:[]};shell(o,'#86c5a4','#fdf6e0','#4f8f70');windowsRight(o,'#86c5a4','#fdf6e0','#ffffff')
  door(o,-2.4);door(o,-17.2);signboard(o,v,-3.9)
  if(v%2){const cs=['#e9774f','#f2b83f','#4fa3a0','#e9e1c9'];for(let i=0;i<9;i++)for(let j=0;j<2;j++){o.solid.push(B(.55,.86,1.18,cs[(i*3+j)%4],-W+.3,.48+j*.88,-5.2-i*1.22),B(.04,.12,.06,'#fff',-W+.6,.5+j*.88,-4.85-i*1.22));for(let k=0;k<3;k++)o.solid.push(B(.02,.03,.5,'#3a4a44',-W+.585,.72+j*.88+k*.07,-5.2-i*1.22))}poster(o,'slow',1.0,1.4,2.75,-7);poster(o,'right',1,1.4,2.75,-9.2);poster(o,'hush',1.2,.84,2.7,-11.6);o.solid.push(...leaf(-W+.32,1.8,-14.6,1.1))}
  else{for(const z of [-6.6,-9.8,-13]){o.glow.push(pic('class',2.7,1.25,[-W+.07,2.05,z],LEFT));for(const y of [1.38,2.72])o.solid.push(B(.16,.1,2.9,'#c08a52',-W+.06,y,z));for(const d of [-1.4,0,1.4])o.solid.push(B(.14,1.4,.09,'#c08a52',-W+.06,2.05,z+d))}o.solid.push(P(tube(14),'#d8301f',[-W+.3,.42,-5],[0,0,0],[.13,.55,.13]),P(tube(8),'#222',[-W+.3,.74,-5],[0,0,0],[.04,.12,.04]));poster(o,'eat',1.3,.76,.72,-9.8)}
  if(v>1)o.solid.push(...leaf(W-.2,.96,-5,.9),...leaf(W-.2,.96,-15,.9));return o},
 v=>{ // 미술실 앞
  const o={solid:[],glow:[],sheer:[]};shell(o,'#ea9a72','#fff3e1','#b85c3a');windowsRight(o,'#ea9a72','#fff3e1','#f7ead2',3)
  const frame=(n,z,y=2.45,s=1)=>o.solid.push(B(.09,1.22*s,1.55*s,['#8a5a33','#d0a24c','#f4ead2'][n%3],-W+.08,y,z),pic('pic'+n,1.36*s,1.02*s,[-W+.135,y,z],LEFT))
  if(v%2){door(o,-3,'#a5663c');signboard(o,4+(v>1),-4.6);frame(0,-7.4);frame(1,-10,2.45,1.15);frame(3,-12.7);frame(2,-15.4,2.45,1.15);frame(5,-18.2)
   for(const z of [-8.6,-14])o.solid.push(B(.6,.08,2.4,'#c08a52',-W+.36,.95,z),B(.5,.9,.08,'#a5663c',-W+.34,.47,z-1.1),B(.5,.9,.08,'#a5663c',-W+.34,.47,z+1.1))
   const pot=(x,y,z,a,b,h,k)=>o.solid.push(P(new T3.SphereGeometry(1,14,10),k,[x,y+h*.5,z],[0,0,0],[a,h*.5,a]),P(tube(12),k,[x,y+h*1.02,z],[0,0,0],[b,h*.22,b]),P(ringG(1,.16),'#fff8ea',[x,y+h*1.12,z],[PI/2,0,0],[b,b,b]))
   pot(-W+.36,.99,-7.8,.2,.1,.42,'#4f86c4');pot(-W+.36,.99,-8.5,.16,.09,.3,'#e7b24a');pot(-W+.36,.99,-9.2,.22,.09,.5,'#f4efe2');pot(-W+.36,.99,-13.2,.2,.12,.36,'#5aa58a');pot(-W+.36,.99,-14,.24,.1,.54,'#d9614a');pot(-W+.36,.99,-14.8,.17,.1,.32,'#fbf6ea')}
  else{poster(o,'show',3.2,2.4,2.4,-4.4);for(let i=0;i<3;i++)for(let j=0;j<5;j++){const y=1.55+i*.72,z=-8.2-j*1.05;if(i<3&&!j)o.solid.push(B(.42,.05,5.4,'#c08a52',-W+.24,y-.3,-10.3));o.solid.push(P(tube(20),['#fffdf5','#dfeaf2','#fbe6d2'][(i+j)%3],[-W+.2,y,z],[0,0,PI/2-.2],[.27,.05,.27]),P(tube(18),['#3a67b8','#e2674e','#59a86a','#efb63c'][(i*2+j)%4],[-W+.23,y,z],[0,0,PI/2-.2],[.13,.05,.13]))}door(o,-16.5,'#a5663c')
   o.solid.push(...leaf(-W+.4,0,-14.2,1.7))}
  return o},
 v=>{ // 운동장 옆길
  const o={solid:[],glow:[],sheer:[]},S=o.solid
  S.push(B(1.1,.16,MOD,'#e8e0cc',-4.35,.06,-MOD/2),B(1.1,.16,MOD,'#e8e0cc',4.35,.06,-MOD/2),B(46,.1,MOD,'#8cc25b',-27.9,-.02,-MOD/2),B(9,.1,MOD,'#8cc25b',9.4,-.02,-MOD/2),B(38,.1,MOD,'#e9cf9a',32.8,-.01,-MOD/2))
  for(let i=0;i<3;i++)S.push(B(7.6,.02,.09,'#ffffff',22+i*0,.06,-3-i*6.5))
  const tree=(x,z,s,k)=>{S.push(P(tube(9),'#9a6a41',[x,1.1*s,z],[0,0,0],[.2*s,2.2*s,.2*s]));for(const [a,b,e,r] of [[0,3.1,0,1.3],[-.8,2.6,.3,.95],[.85,2.7,-.2,1.0],[.1,2.5,.9,.9],[0,3.9,-.2,.9]])S.push(P(new T3.IcosahedronGeometry(1,2),(X,Y,Z)=>new T3.Color(k).offsetHSL(0,0,.06*Y),[x+a*s,b*s,z+e*s],[0,0,0],[r*s,r*s*.92,r*s]))}
  tree(-7,-4,1.15,'#5fa84c');tree(-9.5,-12,1.4,'#74b74f');tree(-6.6,-17.5,1,'#4f9a4d');tree(7.6,v%2?-6:-14,1.05,'#6cb350');if(v%2)tree(-15,-8,1.7,'#5a9f49')
  for(let i=0;i<7;i++)S.push(P(ball(.8),i%2?'#5da24a':'#6fb257',[-5.7,.35,-1.6-i*2.9],[0,0,0],[.72,.55,1.35]));for(let i=0;i<14;i++)S.push(P(ball(.4),['#ff7f6e','#ffd34d','#fff','#f59ac0'][i%4],[-5.25+.18*sin(i*5),.62+.12*cos(i*3),-1-i*1.4],[0,0,0],[.12,.1,.12]))
  for(let i=0;i<5;i++){S.push(B(.09,1.15,.09,'#fff',5.4,.57,-i*4-1));}S.push(B(.05,.09,MOD,'#fff',5.4,1.05,-MOD/2),B(.05,.09,MOD,'#fff',5.4,.6,-MOD/2))
  if(v===0){S.push(B(.12,2.5,.12,'#fff',13,1.25,-6),B(.12,2.5,.12,'#fff',13,1.25,-13),B(.12,.12,7.1,'#fff',13,2.5,-9.5));for(let i=0;i<8;i++)S.push(B(.03,2.5,.03,'#ffffff',14.2,1.25,-6-i))}
  if(v===1){S.push(B(11,9,17,'#f3dfba',-27,4.5,-10),B(11.4,.5,17.4,'#cf6f4b',-27,9.1,-10));for(let i=0;i<4;i++)for(let j=0;j<3;j++)o.glow.push(pic('screen',2.8,1.7,[-21.45,1.9+j*2.7,-3.6-i*4.2],LEFT))}
  if(v===2){S.push(B(.16,5,.16,'#d8d8d2',11.5,2.5,-10),B(.1,1.3,1.9,'#fff',11.2,4.5,-10),P(ringG(.42,.04),'#ef4a32',[10.7,4.05,-10],[PI/2,0,0]),B(2.4,.12,.7,'#c08a52',-4.9,.62,-9.8),B(.12,.6,.6,'#6b6f6e',-5.8,.3,-9.8),B(.12,.6,.6,'#6b6f6e',-4.1,.3,-9.8))}
  return o},
 v=>{ // 급식실 앞
  const o={solid:[],glow:[],sheer:[]};shell(o,'#ffcb45','#fffaf0','#e8862c');windowsRight(o,'#ffcb45','#fffaf0','#ffffff',4)
  for(let i=0;i<7;i++)o.solid.push(B(.02,1.2,.03,'#f3b52c',-W+.06,.65,-1.4-i*2.86))
  if(v===0){o.solid.push(B(.08,2.0,1.6,'#c58d4e',-W+.06,2.4,-4),pic('menu',1.45,1.88,[-W+.11,2.4,-4],LEFT));poster(o,'to',2.2,1.1,2.5,-8);poster(o,'eat',2.2,1.28,2.5,-12.4);poster(o,'slow',1.0,1.4,2.5,-16.5)}
  else{for(let k=0;k<2;k++){const z=-5-k*8;o.solid.push(B(.7,1.5,2.2,'#b9c2c4',-W+.42,.75,z),B(.74,.06,2.3,'#e7eced',-W+.42,1.5,z));for(let i=0;i<9;i++)o.solid.push(B(.5,.045,.8,i%2?'#dfe6e7':'#c3cccd',-W+.42,1.57+i*.06,z-.5),B(.5,.045,.8,i%2?'#cdd6d7':'#e9eeef',-W+.42,1.57+i*.05,z+.5))}poster(o,'chicken',4.2,1.02,3.0,-9)}
  if(v===0)o.solid.push(B(6.4,.86,.06,'#fff',0,3.42,-10),pic('chicken',6.3,.8,[0,3.42,-9.96]));for(let i=0;i<11;i++)o.solid.push(P(cone(3),['#ef4a32','#ffd23e','#2f7d5b','#4d8fd6'][i%4],[-3.6+i*.72,3.62-.18*Math.sin(i/10*PI),-1.5],[PI,0,0],[.24,.42,.03]))
  return o}
]
function mesh(o){const g=new T3.Group();for(const [k,m] of [['solid',solid],['glow',glow],['sheer',sheer]])if(o[k].length)g.add(new T3.Mesh(Cast.merge(o[k]),m));return g}
// 바닥
function floorTex(z){
 const f=document.createElement('canvas');f.width=512;f.height=512;const q=f.getContext('2d'),R=Rules.rng(z+3),n=(a,k,s)=>{for(let i=0;i<k;i++){q.fillStyle=a[i%a.length];q.fillRect(R()*512,R()*512,1+R()*s,1+R()*s)}}
 if(z===0){q.fillStyle='#dcd6bd';q.fillRect(0,0,512,512);n(['#c3bfa4','#f3efdc','#b0ae96','#cfae8a'],2600,5);q.strokeStyle='#b7b198';q.lineWidth=3;for(let i=0;i<=4;i++){q.strokeRect(i*128,-5,0,522);q.strokeRect(-5,i*128,522,0)}}
 if(z===1){for(let i=0;i<8;i++)for(let j=0;j<4;j++){q.fillStyle=['#d9a066','#cf955a','#e0ab72','#c98c50'][(i*3+j*5)%4];q.fillRect(i*64,j*128+(i%2)*64-64,64,128);q.fillRect(i*64,j*128+(i%2)*64+448,64,128);q.strokeStyle='#a86f3c';q.lineWidth=2;q.strokeRect(i*64,j*128+(i%2)*64-64,64,128)}n(['#b97c45','#e8bd8a'],900,3)}
 if(z===2){q.fillStyle='#cf5f3f';q.fillRect(0,0,512,512);n(['#b84f33','#de7452','#c4573a','#e58a68'],5200,4)}
 if(z===3){q.fillStyle='#f0ece0';q.fillRect(0,0,512,512);for(let i=0;i<4;i++)for(let j=0;j<4;j++)if((i+j)%2){q.fillStyle='#f7c9a8';q.fillRect(i*128,j*128,128,128)}q.strokeStyle='#d9cfba';q.lineWidth=4;for(let i=0;i<=4;i++){q.strokeRect(i*128,-5,0,522);q.strokeRect(-5,i*128,522,0)}n(['#ffffff','#e2d8c4'],500,4)}
 const t=new T3.CanvasTexture(f);t.colorSpace=T3.SRGBColorSpace;t.wrapS=t.wrapT=T3.RepeatWrapping;t.anisotropy=8;return t
}
// 장애물 모형
const OBST={
 desk:()=>[B(1.35,.08,.8,'#e3b06d',0,.92,0),B(1.25,.2,.7,'#b9c4c6',0,.78,0),...[[-.58,-.32],[.58,-.32],[-.58,.32],[.58,.32]].map(([x,z])=>B(.07,.9,.07,'#8f9b9d',x,.45,z)),B(.8,.07,.7,'#e3b06d',.05,1.0+.42,0,[0,.3,0]),B(.8,.62,.07,'#e3b06d',.02,1.32+.5,.3,[0,.3,0]),...[[-.3,-.25],[.35,-.3],[-.25,.3],[.38,.25]].map(([x,z])=>B(.05,.46,.05,'#8f9b9d',x,1.2,z)),B(.4,.09,.3,'#d9614a',-.35,1.01,.1,[0,.4,0]),B(.36,.07,.28,'#3a67b8',-.35,1.09,.1,[0,.1,0])],
 easel:()=>[B(.08,2,.08,'#a5663c',-.45,1,.1,[0,0,-.13]),B(.08,2,.08,'#a5663c',.45,1,.1,[0,0,.13]),B(.08,1.9,.08,'#a5663c',0,.95,-.35,[-.25,0,0]),B(1.2,.09,.16,'#a5663c',0,.72,.16),B(1.3,1.0,.06,'#fff8ea',0,1.28,.14),pic('pic1',1.2,.9,[0,1.28,.18]),P(tube(10),'#4d8fd6',[.55,.12,.4],[0,0,0],[.12,.24,.12])],
 vault:()=>[...[0,1,2,3].map(i=>B(1.55-i*.13,.3,1-i*.09,i%2?'#e3b06d':'#d59a55',0,.16+i*.31,0)),B(1.2,.2,.76,'#f3ead2',0,1.4,0),B(1.22,.06,.78,'#ef4a32',0,1.3,0)],
 cart:()=>[B(1.45,.07,.95,'#d9e0e1',0,.35,0),B(1.45,.07,.95,'#d9e0e1',0,1.05,0),...[[-.68,-.42],[.68,-.42],[-.68,.42],[.68,.42]].flatMap(([x,z])=>[B(.06,1.35,.06,'#aeb8ba',x,.78,z),P(tube(10),'#3b3f40',[x,.09,z],[PI/2,0,PI/2],[.09,.07,.09])]),P(tube(20),'#c6d0d1',[-.36,1.32,0],[0,0,0],[.31,.46,.31]),P(tube(20),'#b2bdbf',[.36,1.27,0],[0,0,0],[.29,.38,.29]),P(tube(18),'#ef8f3c',[-.36,1.56,0],[0,0,0],[.27,.02,.27]),P(tube(18),'#fffdf5',[.36,1.47,0],[0,0,0],[.25,.02,.25]),P(tube(18),'#9fabad',[0,.62,0],[0,0,0],[.4,.42,.36])],
 trays:()=>[B(1.3,.62,.85,'#f2b83c',0,.31,0),...[...Array(15)].map((_,i)=>B(1.02,.045,.68,i%2?'#dbe3e4':'#bcc7c9',.05*sin(i*1.3),.65+i*.065,.03*cos(i*2),[0,.05*sin(i),0]))],
 bucket:()=>[P(new T3.CylinderGeometry(1,.8,1,18),'#4d8fd6',[0,.24,0],[0,0,0],[.33,.44,.33]),P(tube(18),'#dff1f7',[0,.44,0],[0,0,0],[.29,.03,.29]),P(ringG(.33,.03),'#3a75b8',[0,.46,0],[PI/2,0,0]),P(ringG(.3,.014,PI),'#b9c4c6',[0,.46,0],[.5,0,0]),P(ball(.6),'#ffffff',[.12,.47,.08],[0,0,0],[.08,.05,.08]),P(ball(.6),'#ffffff',[-.1,.47,.02],[0,0,0],[.1,.06,.09]),B(.7,.07,.5,'#ffd23e',.05,.04,.05)],
 puddle:()=>[P(tube(24),'#a9dcee',[0,.012,0],[0,0,0],[.85,.012,.6]),P(tube(20),'#d6f2fa',[-.2,.02,-.1],[0,0,0],[.4,.012,.24]),B(.5,.62,.03,'#ffd23e',.1,.33,.12,[-.26,0,0]),B(.5,.62,.03,'#f7bd1f',.1,.33,-.12,[.26,0,0]),B(.07,.24,.035,'#d6331f',.1,.4,.115,[-.26,0,0]),B(.07,.07,.035,'#d6331f',.1,.19,.17,[-.26,0,0])],
 paint:()=>[...[[-.35,0,'#e2574c'],[.3,-.12,'#4d8fd6'],[0,.3,'#f3b63c']].flatMap(([x,z,k])=>[P(tube(16),'#e6ecec',[x,.2,z],[0,0,0],[.24,.4,.24]),P(tube(16),k,[x,.41,z],[0,0,0],[.21,.03,.21]),P(tube(16),k,[x,.2,z],[0,0,0],[.245,.16,.245])]),P(tube(18),'#e2574c',[-.3,.012,.42],[0,0,0],[.34,.012,.2])],
 cone:()=>[B(.62,.06,.62,'#e9582b',0,.03,0),P(new T3.CylinderGeometry(.16,1,1,18),'#f4682f',[0,.32,0],[0,0,0],[.25,.56,.25]),P(new T3.CylinderGeometry(.72,1,1,18),'#fffaf0',[0,.3,0],[0,0,0],[.198,.13,.198])],
 crate:()=>[B(.95,.46,.7,'#2f9c74',0,.24,0),B(.85,.06,.6,'#1f7656',0,.45,0),...[0,1,2,3,4,5].map(i=>B(.2,.2,.18,i%3===1?'#ff9fb2':'#fffdf5',-.28+(i%3)*.28,.52,i<3?-.14:.14)),B(1.0,.08,.74,'#257e5d',0,.3,0)],
 mop:()=>[...[-2.75,2.75].flatMap(x=>[P(new T3.CylinderGeometry(1,.8,1,16),'#ef7a3c',[x,.24,0],[0,0,0],[.33,.46,.33]),P(tube(14),'#dff1f7',[x,.45,0],[0,0,0],[.28,.03,.28])]),P(tube(9),'#e3b06d',[0,.5,0],[0,0,PI/2],[.055,5.9,.055]),...[...Array(9)].map((_,i)=>P(ball(.5),i%2?'#fff':'#e6e2d4',[2.95+.05*(i%3),.42-.02*i,-.2+i*.05],[0,0,.3],[.07,.24,.05])),...[-1.4,0,1.4].map(x=>P(tube(9),'#d6331f',[x,.5,0],[0,0,PI/2],[.058,.36,.058]))],
 hurdle:()=>[-2,0,2].flatMap(x=>[B(1.8,.17,.06,'#fffdf5',x,.52,0),B(.5,.175,.065,'#ef4a32',x-.55,.52,0),B(.5,.175,.065,'#ef4a32',x+.55,.52,0),B(.06,.5,.06,'#8f9b9d',x-.82,.25,0),B(.06,.5,.06,'#8f9b9d',x+.82,.25,0),B(.06,.05,.6,'#8f9b9d',x-.82,.03,.2),B(.06,.05,.6,'#8f9b9d',x+.82,.03,.2)]),
 ball:()=>[P(new T3.SphereGeometry(1,20,14),(x,y,z)=>Math.abs(x)<.09||Math.abs(y)<.09||Math.abs(Math.hypot(x-.95,z)-.62)<.07||Math.abs(Math.hypot(x+.95,z)-.62)<.07?'#4a2413':'#ee7f33',[0,0,0],[0,0,0],[.36,.36,.36])],
 robot:()=>[P(tube(26),'#3c4448',[0,.11,0],[0,0,0],[.5,.16,.5]),P(tube(26),'#f7f5ee',[0,.21,0],[0,0,0],[.47,.06,.47]),P(tube(16),'#4fc3b0',[0,.25,.1],[0,0,0],[.12,.03,.12]),...[-1,1].flatMap(d=>[P(ball(.6),'#fff',[d*.15,.33,.3],[0,0,0],[.1,.12,.07]),P(ball(.5),'#1c1712',[d*.15,.33,.36],[0,0,0],[.045,.06,.03])]),B(.5,.03,.1,'#e6b34a',0,.04,.48)]
}
// 요구르트, 도시락 상자
const milkGeo=()=>Cast.merge([P(new T3.LatheGeometry([[0,-.24],[.115,-.24],[.13,-.2],[.13,-.06],[.095,-.02],[.095,.02],[.125,.06],[.125,.15],[.085,.2],[.085,.22]].map(p=>new T3.Vector2(...p)),14),(x,y)=>y<-.0?'#f2d2a4':'#efc793',[0,0,0]),P(tube(14),'#e23f2c',[0,.23,0],[0,0,0],[.092,.03,.092]),P(new T3.CylinderGeometry(.132,.132,.1,14,1,true),'#fff8ea',[0,-.13,0]),P(new T3.CylinderGeometry(.134,.134,.04,14,1,true),'#e23f2c',[0,-.13,0])])
const boxGeo=()=>{const s=.62,l=[];for(const [p,r] of [[[0,0,s/2],[0,0,0]],[[0,0,-s/2],[0,PI,0]],[[s/2,0,0],[0,PI/2,0]],[[-s/2,0,0],[0,-PI/2,0]],[[0,s/2,0],[-PI/2,0,0]],[[0,-s/2,0],[PI/2,0,0]]])l.push(pic('q',s,s,p,r));return Cast.merge(l)}
function hall(){ // 도착해서 들어가는 급식실
 const o={solid:[],glow:[],sheer:[]},S=o.solid,D=36
 o.glow.push(B(24,.1,D,'#f1e8d2',0,6.05,-D/2-.3));S.push(B(24,6,.2,'#fffaf0',0,3,-D),B(24,1.3,.24,'#ffcb45',0,.65,-D),B(.2,6,D,'#fffaf0',-12,3,-D/2),B(.24,1.3,D,'#ffcb45',-12,.65,-D/2),B(.2,6,D,'#fffaf0',12,3,-D/2),B(.24,1.3,D,'#ffcb45',12,.65,-D/2),B(8.1,6,.3,'#fffaf0',-8.0,3,-.2),B(8.1,6,.3,'#fffaf0',8.0,3,-.2),B(8.1,1.3,.34,'#ffcb45',-8,.65,-.2),B(8.1,1.3,.34,'#ffcb45',8,.65,-.2),B(8,2.1,.3,'#fffaf0',0,5,-.2))
 for(let i=0;i<3;i++)for(const x of [-6,0,6])o.glow.push(B(1,.05,5,'#fffef4',x,5.95,-6-i*11));for(let i=0;i<4;i++)o.glow.push(pic('sky',6,3.2,[11.85,3.3,-5-i*8.3],RIGHT))
 S.push(B(13,1.05,1.4,'#c9d3d5',0,.53,-20),B(13.3,.09,1.6,'#eef3f4',0,1.08,-20),B(13,.5,.05,'#ef4a32',0,.55,-19.28));for(let i=0;i<6;i++){const x=-5.4+i*2.16;S.push(B(1.7,.16,1,'#aab6b8',x,1.15,-20),B(1.5,.08,.82,['#fffdf5','#c9803c','#c98a3a','#d6472e','#6fae4e','#ffb0c0'][i],x,1.22,-20));for(let k=0;k<9;k++)S.push(P(ball(.5),['#ffffff','#b56a2c','#d99a3e','#e2573c','#8cc35a','#ffc4d0'][i],[x-.55+(k%5)*.28,1.28+.03*(k%2),-20.2+Math.floor(k/5)*.36],[0,k,0],[.15,.1,.13]))}
 S.push(pic('menu',2.6,3.4,[-7.5,3.2,-D+.15]),pic('menu',2.6,3.4,[7.5,3.2,-D+.15]),B(7.6,1.62,.1,'#c8281a',0,3.05,-D+.12),pic('goal',7.3,1.4,[0,3.05,-D+.2]))
 for(const [x,z] of [[-8.3,-6],[-8.3,-13],[8.3,-6],[8.3,-13]]){S.push(B(4.4,.1,1.5,'#e9c48f',x,.95,z),B(.1,.9,1.1,'#9aa6a8',x-1.8,.45,z),B(.1,.9,1.1,'#9aa6a8',x+1.8,.45,z),B(4.2,.08,.45,['#ef7a3c','#4fa3a0'][z<-10?1:0],x,.52,z+1.2),B(4.2,.08,.45,['#ef7a3c','#4fa3a0'][z<-10?1:0],x,.52,z-1.2));for(let i=0;i<3;i++)S.push(B(.8,.04,.55,'#d5dedf',x-1.4+i*1.4,1.02,z),P(ball(.5),'#fffdf5',[x-1.6+i*1.4,1.06,z+.1],[0,0,0],[.14,.07,.12]),P(ball(.5),'#c98a3a',[x-1.2+i*1.4,1.06,z+.1],[0,0,0],[.12,.07,.12]))}
 const g=mesh(o),f=new T3.Mesh(new T3.PlaneGeometry(24,D),new T3.MeshLambertMaterial({map:floorTex(3)}));f.material.map.repeat.set(6,9);f.rotation.x=-PI/2;f.position.set(0,.0,-D/2);g.add(f);return g
}
const gate=(low,hi)=>{const o={solid:[],glow:[],sheer:[]};o.solid.push(B(1.1,4.1,.5,hi,-4.3,2.05,0),B(1.1,4.1,.5,hi,4.3,2.05,0),B(9.8,.62,.5,hi,0,3.72,0),B(1.12,1.25,.54,low,-4.3,.62,0),B(1.12,1.25,.54,low,4.3,.62,0));return o}
let world
function build(scene,C){
 if(!atlas)textures()
 if(world){scene.remove(world.root);world.free()}
 const root=new T3.Group(),L=cfg.length,mods=[],k=L/900;scene.add(root)
 const variants=(build.v??=zones.map((f,z)=>[0,1,2,3].slice(0,z===3?2:z===2?3:4).map(v=>mesh(f(v)))))
 const lims=[0,240*k,430*k,690*k,L].map(x=>Math.round(x/MOD)*MOD);lims[4]=L
 const floors=(build.f??=[0,1,2,3].map(z=>new T3.MeshLambertMaterial({map:floorTex(z)})))
 for(let z=0;z<4;z++){
  const n=Math.ceil((lims[z+1]-lims[z])/MOD);for(let i=z?0:-2;i<n;i++){const m=variants[z][((i%variants[z].length)+variants[z].length)%variants[z].length].clone();m.position.z=-(lims[z]+i*MOD);root.add(m);mods.push({m,d:lims[z]+i*MOD+MOD/2})}
  const len=lims[z+1]-lims[z]+(z?0:40),g=new T3.PlaneGeometry(8,len),u=g.attributes.uv;for(let i=0;i<4;i++)u.setXY(i,u.getX(i)*2,u.getY(i)*len/4);const f=new T3.Mesh(g,floors[z]);f.rotation.x=-PI/2;f.position.set(0,0,-(lims[z]+lims[z+1]-(z?0:40))/2);root.add(f)
 }
 // 구역이 바뀌는 문
 const gates=(build.g??=[['#ea9a72','#fff3e1'],['#ea9a72','#fff3e1'],['#ffcb45','#fffaf0'],['#ffcb45','#fffaf0']].map(a=>mesh(gate(...a))))
 ;[lims[1],lims[2],lims[3],L].forEach((d,i)=>{const m=gates[i].clone();m.position.z=-d;root.add(m);mods.push({m,d})})
 const lines=[];for(const x of [-1,1])lines.push(B(.07,.012,lims[3]-lims[2],'#fff6ea',x,.012,-(lims[2]+lims[3])/2));for(const x of [-3.6,3.6])lines.push(B(.1,.012,lims[3]-lims[2],'#fff6ea',x,.012,-(lims[2]+lims[3])/2))
 for(let d=70;d<lims[1];d+=80)lines.push(pic('slow',1.3,1.8,[0,.016,-d],[-PI/2,0,0]));for(let d=lims[3]+16;d<L-10;d+=40)lines.push(pic('to',2.6,1.3,[0,.016,-d],[-PI/2,0,PI/2]))
 for(let i=0;i<20;i++)for(let j=0;j<2;j++)lines.push(B(.4,.012,.5,(i+j)%2?'#2b2a28':'#fffdf5',-3.8+i*.4,.014,-L+.25+j*.5))
 root.add(new T3.Mesh(Cast.merge(lines),solid))
 const sg=mesh({solid:[B(4.3,.72,.12,'#c8281a',0,3.42,-L+.4),pic('goal',4.1,.6,[0,3.42,-L+.47])],glow:[],sheer:[]});root.add(sg);mods.push({m:sg,d:L})
 const H=(build.h??=hall());H.position.z=-L;root.add(H);mods.push({m:H,d:L+10})
 const chefs=[0,1].map(i=>{const q=Cast.chef();q.g.position.set(i?2.6:-2.6,.1,-L-21.4);q.g.scale.setScalar(1.35);root.add(q.g);return q})
 // 하늘
 const sky=new T3.Mesh(build.sg??=new T3.SphereGeometry(160,24,14),build.sm??=(()=>{const q=document.createElement('canvas');q.width=8;q.height=256;const x=q.getContext('2d'),g=x.createLinearGradient(0,0,0,256);g.addColorStop(0,'#4ba7e0');g.addColorStop(.38,'#8fd0f0');g.addColorStop(.52,'#e2f5f6');g.addColorStop(1,'#e2f5f6');x.fillStyle=g;x.fillRect(0,0,8,256);const t=new T3.CanvasTexture(q);t.colorSpace=T3.SRGBColorSpace;return new T3.MeshBasicMaterial({map:t,side:T3.BackSide,fog:false,depthWrite:false})})());sky.renderOrder=-5;root.add(sky)
 const cl=[];for(const [x,y,z,s] of [[-50,34,-120,5],[30,40,-130,6],[85,30,-100,5],[-95,26,-90,6]])for(const [a,b,r] of [[-1.2,0,.8],[0,.35,1.15],[1.1,.1,.95],[2,-.1,.6]])cl.push(P(new T3.IcosahedronGeometry(1,2),'#fff',[x+a*s,y+b*s,z],[0,0,0],[r*s,r*s*.7,r*s]));const clouds=new T3.Mesh(build.c??=Cast.merge(cl),build.cm??=new T3.MeshBasicMaterial({map:atlas,vertexColors:true,fog:false}));root.add(clouds)
 // 장애물
 const og=(build.o??=Object.fromEntries(Object.entries(OBST).map(([n,f])=>[n,Cast.merge(f())]))),obs=C.obs.map(o=>{const m=new T3.Mesh(og[o.kind],solid);m.position.set((o.lane-1)*2,o.kind==='ball'?.36:0,-o.d);m.rotation.y=o.wide||o.move?0:.25*sin(o.ph);m.visible=false;root.add(m);return {o,m,fly:null}})
 const N=70,mg=build.mg??=milkGeo(),milk=new T3.InstancedMesh(mg,solid,N),bg=build.bg??=boxGeo(),boxes=new T3.InstancedMesh(bg,glow,12);milk.frustumCulled=boxes.frustumCulled=false;root.add(milk,boxes)
 const M=new T3.Matrix4(),Q=new T3.Quaternion(),E=new T3.Euler(),pos=new T3.Vector3(),one=new T3.Vector3()
 const fogC=['#fdf1d2','#ffe9cf','#cfeaf2','#fff0c9'].map(x=>new T3.Color(x)),fog=new T3.Fog('#fdf1d2',26,104);scene.fog=fog;scene.background=fog.color
 world={root,obs,free(){milk.dispose();boxes.dispose()},
  // focus: 보는 거리, me: 장애물과 요구르트를 치운 사람(없으면 다 보여 줍니다)
  update(focus,t,me,back=26){
   const z=Rules.zoneAt(focus+14),far=z===2?150:118;fog.color.lerp(fogC[z],.06);fog.near+=((z===2?60:30)-fog.near)*.06;fog.far+=((z===2?165:112)-fog.far)*.06
   for(const q of mods)q.m.visible=q.d>focus-back-14&&q.d<focus+far
   sky.position.z=clouds.position.z=-focus;sky.visible=clouds.visible=focus>lims[2]-90&&focus<lims[3]+20
   for(const q of obs){const o=q.o,near=o.d>focus-back&&o.d<focus+far-12
    if(q.fly){const u=t-q.fly.t;q.m.visible=u<1.1;if(u<1.1){q.m.position.set(q.fly.x+q.fly.vx*u,Math.max(0,q.fly.y+q.fly.vy*u-9*u*u),q.fly.z-q.fly.vz*u);q.m.rotation.set(u*q.fly.r,u*3,u*q.fly.r*.7)}continue}
    q.m.visible=near;if(!near)continue;if(o.move){const p=Rules.place(o,focus,t);q.m.position.set(p.x,o.kind==='ball'?.36+.1*Math.abs(sin(p.roll*1.1)):0,-p.d);if(o.kind==='ball')q.m.rotation.x=p.roll/.36;else q.m.rotation.y=.4*sin(t*3)}
   }
   let n=0;for(const m of C.milk){if(m.d<focus-back||m.d>focus+80||n>=N||me&&me.gone.has(m.id))continue;E.set(.18,t*2.6+m.d,0);M.compose(pos.set((m.lane-1)*2,m.y+.07*sin(t*4+m.d),-m.d),Q.setFromEuler(E),one.setScalar(1.35));milk.setMatrixAt(n++,M)}milk.count=n;milk.instanceMatrix.needsUpdate=true
   n=0;for(const b of C.box){if(b.d<focus-back||b.d>focus+100||n>=12||me&&me.gone.has(b.id))continue;E.set(0,t*1.7+b.lane,.12);M.compose(pos.set((b.lane-1)*2,.85+.1*sin(t*3+b.lane),-b.d),Q.setFromEuler(E),one.setScalar(1.12));boxes.setMatrixAt(n++,M)}boxes.count=n;boxes.instanceMatrix.needsUpdate=true
   if(focus>L-120)chefs.forEach((q,i)=>{q.g.visible=true;q.armR.rotation.set(-1.9+.5*sin(t*5+i),0,.2);q.armL.rotation.z=-.3-.2*sin(t*3+i);q.mid.position.y=.05*Math.abs(sin(t*5+i))});else chefs.forEach(q=>q.g.visible=false)
  },
  // 부딪힌 장애물이 날아갑니다
  kick(id,t,strong,x=0){const q=obs.find(q=>q.o.id===id);if(q&&!q.fly)q.fly={t,x:q.m.position.x,y:q.m.position.y,z:q.m.position.z,vx:(q.m.position.x-x||.5)*(strong?3:1.6)+(strong?2:0)*(id%2?1:-1),vy:strong?7:3.2,vz:strong?14:5,r:strong?7:2.5}}
 }
 return world
}
return {build,get atlasCanvas(){return cv},cell,get mats(){return {solid,glow}},textures:()=>atlas||textures(),B,P,pic}
})()
