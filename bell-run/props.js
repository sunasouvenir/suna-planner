// 아이템, 머리 위 효과, 급식 반찬 모형
const Props=(()=>{
const T3=THREE,PI=Math.PI,sin=Math.sin,cos=Math.cos,{ball,cone,tube,ringG}=Cast
let B,P;const M=(...l)=>Cast.merge(l.flat())
const lathe=(pts,n=20)=>new T3.LatheGeometry(pts.map(p=>new T3.Vector2(...p)),n)
const starG=(r=1,d=.3)=>{const s=new T3.Shape();for(let i=0;i<10;i++){const a=i*PI/5+PI/2,q=i%2?r*.5:r;i?s.lineTo(q*cos(a),q*sin(a)):s.moveTo(q*cos(a),q*sin(a))}const g=new T3.ExtrudeGeometry(s,{depth:d,bevelEnabled:true,bevelSize:r*.12,bevelThickness:r*.1,bevelSegments:2,steps:1});g.translate(0,0,-d/2);return g}
const heap=(n,r,f)=>[...Array(n)].map((_,i)=>{const a=i*2.4,q=r*Math.sqrt(i/n);return f(q*cos(a),q*sin(a),i)}).flat()
const MODEL={
 balloon:()=>M(P(ball(1.3),'#4aa8e8',[0,.05,0],[0,0,0],[.42,.46,.42]),P(cone(12),'#2f86c9',[0,.52,0],[PI,0,0],[.11,.14,.11]),P(ringG(.07,.03),'#2f86c9',[0,.57,0],[PI/2,0,0]),P(ball(.7),'#e2f5ff',[-.17,.2,.3],[0,0,.5],[.07,.12,.04])),
 banana:()=>M(...[0,1,2,3].map(i=>{const a=i*PI/2+.5;return Cast.tail([[0,.3,0],[.18*cos(a),.22,.18*sin(a)],[.4*cos(a),.04,.4*sin(a)],[.56*cos(a),.07,.56*sin(a)]],.13,.05,u=>u>.92?'#8a5a1d':'#ffd43b')}).map(g=>{const u=g.attributes.uv;for(let i=0;i<u.count;i++)u.setXY(i,4/2048,1-4/2048);g.userData.uvBody=1;return g}),P(tube(8),'#b9801f',[0,.36,0],[0,0,0],[.05,.14,.05])),
 pillow:()=>M(P(ball(1.4),(x,y,z)=>Math.floor((x+1.2)*6)%2?'#a9c8ef':'#fdfaf2',[0,0,0],[0,0,0],[.56,.2,.4]),...[[-1,-1],[1,-1],[-1,1],[1,1]].map(([a,b])=>P(ball(.6),'#fdfaf2',[a*.45,0,b*.31],[0,0,0],[.09,.07,.09]))),
 umbrella:()=>M(P(new T3.SphereGeometry(1,16,8,0,PI*2,0,PI*.42),(x,y,z)=>Math.floor((Math.atan2(z,x)+PI)/(PI/4))%2?'#ef4a32':'#fffaf0',[0,-.2,0],[0,0,0],[.95,.85,.95]),P(new T3.SphereGeometry(.98,16,8,0,PI*2,0,PI*.42).scale(-1,1,1),'#c83a26',[0,-.2,0],[0,0,0],[.95,.85,.95]),P(tube(8),'#8a6a4a',[0,.1,0],[0,0,0],[.022,1.1,.022]),P(ball(.5),'#ffd23e',[0,.68,0],[0,0,0],[.045,.06,.045])),
 board:()=>M(P(Cast.box(.42,.07,1.3),'#ef4a32',[0,.16,0]),P(Cast.box(.36,.02,1.1),'#2b2a28',[0,.205,0]),P(tube(8),'#d5dcdd',[0,.62,-.55],[-.16,0,0],[.035,.98,.035]),P(tube(8),'#2b2a28',[0,1.1,-.47],[0,0,PI/2],[.045,.62,.045]),...[-.52,.55].map(z=>P(tube(14),'#2b2a28',[0,.1,z],[0,0,PI/2],[.1,.08,.1]))),
 star:()=>M(P(starG(.17,.05),'#ffd23e')),
 zed:()=>M(B(.26,.06,.06,'#fff',0,.13,0),B(.26,.06,.06,'#fff',0,-.13,0),B(.33,.06,.06,'#fff',0,0,0,[0,0,.8])),
 milk:()=>M(P(lathe([[0,-.24],[.115,-.24],[.13,-.2],[.13,-.06],[.095,-.02],[.095,.02],[.125,.06],[.125,.15],[.085,.2],[.085,.22]]),(x,y)=>y<0?'#f2d2a4':'#efc793'),P(tube(16),'#e23f2c',[0,.23,0],[0,0,0],[.092,.03,.092]),P(new T3.CylinderGeometry(.132,.132,.1,16,1,true),'#fff8ea',[0,-.13,0]),P(new T3.CylinderGeometry(.134,.134,.04,16,1,true),'#e23f2c',[0,-.13,0])),
 bell:()=>M(P(lathe([[.0,.62],[.1,.6],[.2,.5],[.27,.3],[.31,.0],[.4,-.2],[.52,-.33],[.52,-.38],[.44,-.38],[0,-.3]],28),(x,y)=>y<-.3?'#c98a14':'#f7c331'),P(ball(),'#a66a10',[0,-.42,0],[0,0,0],[.12,.12,.12]),P(ringG(.1,.035),'#c98a14',[0,.7,0]),P(new T3.CylinderGeometry(.315,.33,.07,28,1,true),'#d6331f',[0,-.02,0])),
 // 반찬
 rice:()=>M(P(ball(1.3),'#fffdf6',[0,.02,0],[0,0,0],[.5,.34,.42]),heap(26,.42,(x,z,i)=>P(ball(.4),i%5?'#ffffff':'#4a3a4c',[x,.3-.5*(x*x+z*z),z*.85],[i,i,0],[.055,.035,.035]))),
 soup:()=>M(P(lathe([[0,-.2],[.3,-.2],[.46,.12],[.5,.14],[.45,.14]],26),'#dfe6e7'),P(tube(26),'#8a9a5a',[0,.08,0],[0,0,0],[.44,.02,.44]),heap(9,.32,(x,z,i)=>P(ball(.5),i%3?'#2f5237':'#9a5b3b',[x,.1,z],[0,i,0],[.12,.03,.07]))),
 chicken:()=>M(drum(0,0,0,.1)),
 chicken2:()=>M(drum(-.18,0,-.05,.5),drum(.2,.02,.08,-.5)),
 feast:()=>M(drum(-.3,0,0,.7),drum(.3,0,.04,-.7),drum(0,.2,.14,.05),drum(-.06,.05,-.25,1.7)),
 katsu:()=>M(...[0,1,2,3].map(i=>P(ball(),(x,y)=>y>.55?'#6e3a18':'#c98a3a',[-.36+i*.24,0,0],[0,0,-.12],[.13,.17,.38])),P(ball(.8),'#7a3d17',[0,.15,0],[0,0,0],[.36,.05,.14])),
 patty:()=>M(P(ball(1.2),'#8a4a24',[0,0,0],[0,.3,0],[.46,.14,.34]),...[-.2,0,.2].map(x=>P(tube(8),'#5b2d14',[x,.125,0],[PI/2,0,.4],[.025,.4,.02])),heap(8,.3,(x,z)=>P(ball(.3),'#fff3d0',[x,.14,z*.7],[0,0,0],[.025,.015,.018]))),
 tteok:()=>M(heap(9,.36,(x,z,i)=>P(new T3.CapsuleGeometry(1,2.4,4,10),i%2?'#ef5a3a':'#e24a2c',[x,.02+.07*(i%3),z*.8],[PI/2,0,i*1.3],[.085,.085,.085]))),
 kimchi:()=>M(heap(12,.34,(x,z,i)=>P(ball(.6),['#d8402a','#f0b27a','#c9301f','#ef6a45'][i%4],[x,.04+.05*(i%3),z*.8],[i,i*2,i],[.17,.05,.13]))),
 sprout:()=>M(heap(20,.36,(x,z,i)=>[P(tube(5),'#f7f0cf',[x,.05+.02*(i%4),z*.75],[PI/2,i,i*.7],[.02,.4,.02]),P(ball(.4),'#f3cf55',[x+.17*cos(i),.08+.02*(i%4),z*.75+.17*sin(i)],[0,0,0],[.045,.035,.035])])),
 egg:()=>M(P(ball(1.2),'#fffdf5',[0,-.04,0],[0,0,0],[.46,.05,.38]),P(ball(.7),'#fffdf5',[.25,-.04,.16],[0,0,0],[.2,.05,.2]),P(ball(),'#ffb91f',[-.03,.02,-.02],[0,0,0],[.18,.12,.18])),
 broccoli:()=>M(...[[-.22,0,.05],[.2,.03,-.08],[.03,.05,.2]].flatMap(([x,y,z])=>[P(tube(8),'#a8cf78',[x,y-.05,z],[0,0,0],[.06,.2,.06]),...[0,1,2,3,4,5].map(i=>P(new T3.IcosahedronGeometry(1,1),i%2?'#4f9a3c':'#3f8433',[x+.1*cos(i),y+.12+.04*(i%2),z+.1*sin(i)],[0,0,0],[.1,.09,.1]))])),
 pink:()=>M(B(.42,.52,.36,'#ff9fb4',0,-.02,0),B(.43,.18,.37,'#fff7f2',0,-.02,0),B(.42,.06,.2,'#ffc2cf',0,.34,0,[0,0,0]),P(cone(4),'#ff8fa8',[0,.27,0],[0,PI/4,0],[.3,.16,.25]),P(ball(.6),'#e2374a',[0,-.02,.19],[0,0,0],[.07,.08,.02])),
 orange:()=>M(P(ball(1.2),'#f59324',[0,0,0],[0,0,0],[.34,.3,.34]),P(ball(.5),'#5a9a47',[.08,.3,0],[0,0,-.4],[.13,.02,.07]),P(tube(6),'#5b3a1c',[0,.31,0],[0,0,0],[.02,.06,.02])),
 pudding:()=>M(P(new T3.CylinderGeometry(.24,.34,.36,24),'#ffd56b',[0,0,0]),P(new T3.CylinderGeometry(.245,.262,.08,24),'#9a4f17',[0,.15,0]),P(ball(.6),'#e2374a',[0,.24,0],[0,0,0],[.07,.07,.07])),
 sauce:()=>M(P(lathe([[0,-.14],[.22,-.14],[.34,.06],[.37,.07],[.33,.07]],24),'#fffaf0'),P(tube(24),'#c9571f',[0,.04,0],[0,0,0],[.32,.02,.32]),P(ball(.5),'#f3b63c',[.1,.06,.05],[0,0,0],[.07,.02,.05]),P(ball(.5),'#59a86a',[-.1,.06,-.06],[0,0,0],[.06,.02,.05])),
}
const drum=(x,y,z,r)=>{const m=new T3.Matrix4().compose(new T3.Vector3(x,y,z),new T3.Quaternion().setFromEuler(new T3.Euler(0,r,-.5)),new T3.Vector3(1,1,1));return [P(ball(1.2),(a,b,c)=>new T3.Color('#c4722a').offsetHSL(0,0,.05*sin(a*9)*sin(b*8+c*7)),[0,.14,0],[0,0,0],[.25,.27,.24]),P(new T3.CylinderGeometry(.13,.06,.3,12),'#c4722a',[0,-.14,0]),P(tube(10),'#fff6e2',[0,-.34,0],[0,0,0],[.045,.2,.045]),P(ball(.6),'#fff6e2',[-.04,-.45,0],[0,0,0],[.06,.05,.05]),P(ball(.6),'#fff6e2',[.04,-.45,0],[0,0,0],[.06,.05,.05])].map(g=>g.applyMatrix4(m))}
const geo={},get=n=>{B=School.B;P=School.P;School.textures();return geo[n]??=MODEL[n]()}
const mesh=n=>{const m=new T3.Mesh(get(n),School.mats.solid);m.frustumCulled=false;return m}
return {get,mesh,names:Object.keys(MODEL)}
})()
