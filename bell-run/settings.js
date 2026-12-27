// 게임 규칙. 거리는 미터, 시간은 초입니다. 숫자만 바꾸면 됩니다.
const cfg={
 length:900,          // 교실에서 급식실까지 거리
 run:[13,17.5],       // 처음 달리는 빠르기, 안 부딪히고 달릴 때 가장 빠르기
 warm:13,             // 가장 빨라지는 데 걸리는 시간
 walk:3.4,            // 얌전히 걷는 빠르기
 rocket:25,           // 요구르트를 다 모았을 때 빠르기
 rocketTime:2.4,      // 그 시간
 milk:10,             // 모아야 하는 요구르트 수
 grace:1.05,          // 선생님이 나타난 뒤 걷기 시작해야 하는 시간
 watch:[1.7,2.9],     // 선생님이 지켜보는 시간
 rest:[5.5,9],        // 다음에 나타날 때까지 쉬는 시간
 fake:.3,             // 나오는 척만 할 확률
 limit:170,           // 한 판의 가장 긴 시간
 lastCall:25          // 1등이 도착한 뒤 기다려 주는 시간
}
// 반 전체가 함께할 때 쓰는 연결 정보입니다. 도자기 게임과 같은 게임 전용 프로젝트를 쓰고, 방 이름을 따로 씁니다.
// 공개용 키(sb_publishable_)만 넣으세요. 비밀 키는 넣지 마세요.
const room_connection={address:'https://wuzsstjgbkocffogmjqa.supabase.co',key:'sb_publishable_t8zKDvNTu4dTC55cxUB0Sw_El2uzaHv'}
