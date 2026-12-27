// 도착 순서로 정하는 급식과, 달린 모습으로 정하는 별명. 말을 바꾸고 싶으면 아래 글자만 고치면 됩니다
// 급식: [이름, 큰 반찬 그림, 나머지 반찬, 한마디]
const MENU={
 first:['치킨 산더미','feast',['rice','soup','kimchi','pink'],'조리사님이 엄지를 척 들었어요.'],
 second:['치킨 두 조각','chicken2',['rice','soup','kimchi','pink'],'다리만 두 개 골랐어요.'],
 third:['치킨 한 조각','chicken',['rice','soup','kimchi','orange'],'마지막 치킨을 지켜 냈어요.'],
 rest:[['돈가스','katsu',['rice','soup','kimchi','orange'],'소스는 듬뿍 받았어요.'],['떡갈비','patty',['rice','soup','broccoli','orange'],'이쪽 줄이 더 맛있대요.'],['떡볶이','tteok',['egg','soup','broccoli','pink'],'국물까지 싹싹!'],['달걀 프라이','egg',['rice','soup','kimchi','orange'],'노른자는 반숙이에요.'],['콩나물 산더미','sprout',['rice','soup','kimchi','pink'],'아삭아삭, 건강해지는 맛!']],
 last:['조리사님 비밀 특식','katsu',['rice','sauce','pudding','pudding'],'치킨은 떠났지만, 푸딩을 두 개나 숨겨 두셨대요!']}
const TOP=['급식왕','바람보다 빠른 발','마지막 치킨의 주인']
const MODEL='복도의 모범생'
// [별명, 점수(클수록 받음, 0 이하면 안 받음), 이유]
const FUNNY=[
 ['복도 단속 단골손님',s=>s.caught-1,s=>`선생님한테 ${s.caught}번이나 걸렸어요`],
 ['양동이랑 친한 사이',s=>s.bump-3,s=>`${s.bump}번이나 부딪혔어요`],
 ['아이템 자석',s=>s.took-1,s=>`아이템을 ${s.took}번이나 맞았어요`],
 ['역전의 용사',s=>s.climb-2,s=>`${s.climb}명을 따라잡았어요`],
 ['브레이크의 신',s=>s.close-1,s=>`들키기 직전에 ${s.close}번 멈췄어요`],
 ['던지기 국가대표',s=>s.shots-1,s=>`친구에게 ${s.shots}번 던졌어요`],
 ['우산 장인',s=>s.block,s=>`날아오는 걸 ${s.block}번 막았어요`],
 ['요구르트 사장님',s=>s.milk-24,s=>`요구르트를 ${s.milk}개 모았어요`],
 ['점프 중독',s=>s.jump-13,s=>`${s.jump}번이나 뛰어올랐어요`],
 ['로켓 배송 기사님',s=>s.boost-2,s=>`${s.boost}번이나 로켓이 됐어요`]]
const COMMON=['숟가락 요정','밥심 충전 완료','급식 냄새 탐지기','식판 챙기기 선수','한 그릇 더 주세요','반찬 탐험가','국물 지킴이','오늘의 메뉴 박사','줄 서기 달인','배꼽시계 정확함']
const Awards=(()=>{
const reasons=s=>[[s.milk/20,`요구르트를 ${s.milk}개 모았어요`],[s.jump/12,`${s.jump}번 뛰어올랐어요`],[s.close/1.2,`들키기 직전에 ${s.close}번 멈췄어요`],[s.boost/2.2,`${s.boost}번 로켓이 됐어요`],[s.shots/2,`친구에게 ${s.shots}번 던졌어요`]].sort((a,b)=>b[0]-a[0])[0][1]
function menu(rank,total){if(rank===1)return MENU.first;if(total>2&&rank===total)return MENU.last;if(rank===2)return MENU.second;if(rank===3)return MENU.third;return MENU.rest[Math.min(4,Math.floor((rank-4)/Math.max(1,total-4)*5))]}
// people: 등수 순서로 놓인 [{id,name,ft,st}]
function give(people){
 const got=new Map(),stage=[],left=people.slice(3);const put=(p,title,why,kind)=>{const g={p,title,why,kind,rank:people.indexOf(p)+1};got.set(p.id,g);return g}
 people.slice(0,3).forEach((p,i)=>put(p,TOP[i],p.ft?time(p.ft)+'에 도착':'거의 다 왔어요','top'))
 let star=null;const good=people.filter(p=>!p.st.caught&&p.ft);const kind=good.find(p=>left.includes(p))||good[0]
 if(kind){star={p:kind,title:MODEL,why:'한 번도 안 걸리고 도착했어요',kind:'star',rank:people.indexOf(kind)+1};if(left.includes(kind)){left.splice(left.indexOf(kind),1);got.set(kind.id,star)}}
 for(const [t,score,why] of FUNNY){const b=left.filter(p=>score(p.st)>0).sort((a,b)=>score(b.st)-score(a.st))[0];if(b){left.splice(left.indexOf(b),1);stage.push(put(b,t,why(b.st),'funny'))}}
 left.forEach((p,i)=>put(p,COMMON[(i*3+people.length)%COMMON.length],reasons(p.st),'funny'))
 return {people,got,star,stage:[...stage.slice(0,4),...(star?[star]:[])]}
}
const time=s=>{const m=Math.floor(s/60),q=(s%60).toFixed(1);return (m?m+'분 ':'')+q+'초'}
return {menu,give,time}
})()
