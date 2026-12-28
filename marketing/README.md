# 수나공방 자동 홍보

주제나 사진을 넣으면 클로드가 인스타 글, 카드뉴스 문구, 네이버 블로그 원고를 쓰고, 서버가 카드를 그려 인스타그램에 예약한 시간에 자동으로 올립니다. 글은 클로드 대화에서 쓰므로 API 키와 추가 요금이 없습니다.

- 화면: `marketing/index.html` (GitHub Pages)
- 서버: `supabase/functions/marketing` (Supabase Edge Function, 1분마다 실행)
- 데이터: `supabase/migrations` (`mk_` 표 세 개와 `mk-images` 저장소)

네이버 블로그는 공식 글쓰기 API가 없어 원고까지만 만들고 발행은 직접 합니다. 인스타그램 비밀번호는 받지 않고 Meta 공식 토큰만 씁니다.

## 카드

- 카드뉴스: 주제를 주면(또는 비워 두면) 클로드가 정보 카드를 만듭니다. 표지, 한 장에 한 가지씩, 마지막 장으로 나뉩니다.
- 주간 수업: 요일별 수업 이름과 시간·가격을 넣으면 요일마다 한 장씩 만듭니다. 수업 이름, 날짜, 가격은 클로드가 고치지 않고 입력한 그대로 들어갑니다. 올리는 날에 따라 "이번 주"와 "다음 주"를 구분합니다.
- 특별수업: 잡지 표지 한 장 뒤에 자막 영상 하나를 붙입니다. 클로드가 드라이브의 "특별수업" 폴더를 보고 만듭니다.
- 내 사진: 올린 사진을 그대로 게시합니다.

디자인은 전시 벽(초록), 잡지, 베이지 노트 중에서 글마다 고릅니다. 베이지 노트는 교육 미술 지식을 쓰는 디자인이고, 사진을 액자에 걸지 않으며, 마지막 장에 참고한 자료를 적습니다. 클로드가 주제를 정해 채우는 글은 베이지 노트를 씁니다. 전시 벽은 이어진 벽에 작품을 거는 모양이고, 표지 그림이 다음 장으로 넘어갑니다. 수업 글(week)의 순서는 정해져 있습니다. 첫 장은 그달의 메인 사진을 가득 깔고 수업 이름을 `1_ 이름`처럼 나열하고, 둘째 장은 초록 표지, 셋째 장은 이어지는 그림 옆에 이달의 한마디, 그 뒤는 작품만 보여 줍니다(작품 밑에 이름을 쓰지 않습니다). 메인 사진은 드라이브 사진처럼 넣고 설명에 "메인 사진"이라고 적습니다. 없으면 `marketing/assets/leaf.jpg`의 나뭇잎이 들어가고, 서버는 저장소(mk-images)에 올려 둔 같은 파일을 씁니다. 둘째 장에서 셋째 장으로 이어지는 그림은 첫 수업의 작품입니다.

작품 사진은 화면의 사진 탭에 넣습니다. 새 사진은 클로드가 한 번 살펴보고 설명과 중심 위치를 적어 둡니다. 얼굴을 알아볼 수 있는 사진은 자동으로 쓰지 않도록 표시합니다. 맞는 사진이 없는 수업은 이름만 적습니다.

## 클로드가 글 쓰는 방법

화면에서 예약한 글은 클로드가 쓸 때까지 기다립니다. 클로드에게 "글 써줘"라고 하면 아래 순서로 합니다. 함수를 부를 때는 `x-owner-key`(접속 열쇠)나 `x-cron-secret`을 씁니다. Supabase에 연결된 클로드는 비밀 값을 꺼내 보지 않고 데이터베이스 안에서 부를 수 있습니다.

```sql
select net.http_post(
  url := 'https://<프로젝트>.supabase.co/functions/v1/marketing',
  headers := jsonb_build_object('Content-Type', 'application/json', 'x-cron-secret', (select cron_secret from public.mk_settings)),
  body := '{"action":"toWrite"}'::jsonb, timeout_milliseconds := 30000);   -- 요청 번호가 나온다
select status_code, content from net._http_response where id = <요청 번호>;
```

1. `{"action":"toWrite"}`를 부릅니다. `done`이 나오면 끝입니다.
2. `photos`가 나오면 `instructions`대로 사진을 하나씩 열어 보고 `{"action":"updateLibrary","id","label","fx","fy","auto"}`로 저장합니다.
3. `post`가 나오면 `instructions`와 `input`을 읽고 `schema` 모양으로 글을 씁니다. `{"action":"submitDraft","id":post.id,"shelf":받은 shelf 그대로,"draft"}`로 냅니다. 틀린 곳이 있으면 어디인지 알려 주므로 고쳐서 다시 냅니다.
4. 1번으로 돌아갑니다. 낸 글은 서버가 카드로 그리고 예약한 시간에 올립니다.

### 구글 드라이브 사진 넣기

드라이브의 "수나공방 인스타" 폴더에 있는 작품 사진과 강의계획서를 씁니다. 사진은 클로드가 내려받아 직접 보고, 계획서의 수업과 짝을 맞춘 뒤 넣습니다.

1. `select source from mk_photos where source is not null`로 이미 넣은 드라이브 파일 id를 확인하고 빼 둡니다.
2. 새 사진마다 `{"action":"photoTicket","source":드라이브 파일 id}`를 부르면 한 번만 쓸 수 있는 업로드 주소 두 개(`full`, `half`)가 나옵니다.
3. `python3 marketing/upload_photo.py 사진.jpg <full> <half> [--crop 왼쪽,위,오른쪽,아래]`로 올립니다. 자를 곳은 0~1 비율로 적고, 작품이 작게 나온 사진의 빈 배경을 덜어낼 때만 씁니다. 네트워크에서 `<프로젝트>.supabase.co`가 허용되어 있어야 합니다.
4. `{"action":"photoDone","path","source","label","fx","fy","auto"}`로 등록합니다. 얼굴을 알아볼 수 있으면 `auto`는 false입니다.

### 특별수업 글 만들기

1. "특별수업" 폴더의 사진으로 위와 같이 표지 사진을 넣습니다.
2. 그날 메모에 있는 사실만으로 자막을 `[[0, 3, "자막"], …]` 모양의 JSON 파일로 적습니다. 메모에 없는 이야기나 아이 이름은 쓰지 않습니다.
3. `python3 marketing/subtitle_video.py 영상 자막.json 결과.mp4`로 자막을 넣습니다. 자막은 작품을 가리지 않게 화면 위쪽에 놓입니다. 장면을 보고 작품과 겹치면 `--y`로 높이를 바꿉니다. 아이 목소리나 저작권 있는 음악을 빼야 하면 `--mute`를, 다른 음악으로 바꾸려면 `--music 음악.wav`를 붙입니다.
4. `{"action":"fileTicket","type":"mp4"}`로 받은 주소에 결과 파일을 `content-type: video/mp4`로 PUT 합니다.
5. `createPost`에 `kind: "story"`, `style: "magazine"`과 받은 영상 경로 `videos: ["….mp4"]`를 넣어 글을 만들고, 나머지는 다른 글과 같이 씁니다.

### 완성된 파일을 그대로 올리기

이미 만든 이미지와 영상은 카드를 새로 그리지 않고 올릴 수 있습니다. 이미지가 먼저, 영상이 그 뒤에 차례로 붙고, 합쳐서 열 장까지입니다.

1. 파일마다 `{"action":"fileTicket","type":"jpg"}`(영상은 `"mp4"`)를 부르고, 받은 `url`에 파일을 PUT 합니다. `content-type`은 `image/jpeg`나 `video/mp4`이고 파일 하나는 50MB까지입니다.
2. `{"action":"createPost","kind":"photo","photos":["….jpg"],"videos":["….mp4"],"caption":"해시태그까지 넣은 완성된 글"}`을 부르면 글의 `id`가 나옵니다. `caption`을 넣으면 클로드가 쓸 차례를 건너뛰고 바로 준비 상태가 됩니다.
   세로 영상 하나를 릴스로 올리려면 `"reel":true`를 더합니다. `photos`에는 표지 한 장, `videos`에는 영상 하나만 넣습니다.
3. 예약 시간을 기다리지 않고 그 글만 올리려면 `{"action":"publishOne","id"}`를 부릅니다. `"scheduled_at":"2026-12-28T09:30:00+09:00"`처럼 시각을 넣으면 그때 올립니다. 전체 업로드를 멈춰 두어도 이 글은 올라가고, 다른 글은 멈춘 그대로입니다. 되돌릴 수 없으므로 올려도 된다는 답을 받은 글에만 씁니다.
4. `select status, permalink, error from mk_posts where id = …`로 결과를 봅니다. 영상 처리에 몇 분 걸릴 수 있고, 그동안은 1분 작업이 이어서 기다립니다. `publishOne`을 다시 부르지 않습니다.

지난 수업의 날짜로 주간 수업 글을 만들면 표지가 "수업에서 만든 작품"으로 바뀝니다.

"예약이 비면 채우기"를 켜 두면 `toWrite`가 앞으로 7일 안에 있는 그 주 마지막 올리는 날의 교육 미술 글도 만들어 줍니다.

## 설치

카드를 그릴 때 `marketing/assets`의 글꼴과 그림을 GitHub Pages에서 불러오므로, 이 폴더가 먼저 공개되어 있어야 합니다. 다른 곳에 두면 함수의 `MARKETING_ASSETS` 환경 변수에 주소를 넣습니다.

1. 마이그레이션 SQL을 순서대로 적용합니다.
2. 함수를 `marketing` 이름으로 배포합니다. 함수가 접속 열쇠를 직접 확인하므로 JWT 확인은 끕니다(`--no-verify-jwt`). 지금 서버에는 아래 한 줄만 올려 두었습니다. 코드를 고치면 커밋 주소를 바꿔 다시 배포해야 반영됩니다.

   ```ts
   import "https://raw.githubusercontent.com/sunasouvenir/suna-planner/<커밋>/supabase/functions/marketing/index.ts";
   ```

3. 무작위로 만든 긴 접속 열쇠의 해시를 저장합니다. 열쇠 원문은 저장소에 올리지 않습니다.

   ```sql
   update mk_settings set owner_key_hash = encode(sha256('접속 열쇠'::bytea), 'hex');
   ```

4. 1분마다 실행하도록 등록합니다.

   ```sql
   select cron.schedule('marketing-tick', '* * * * *', $$
     with old as (delete from cron.job_run_details where end_time < now() - interval '7 days')
     select net.http_post(
       url := 'https://<프로젝트>.supabase.co/functions/v1/marketing',
       headers := jsonb_build_object('Content-Type', 'application/json',
         'x-cron-secret', (select cron_secret from public.mk_settings)),
       body := '{}'::jsonb,
       timeout_milliseconds := 30000)   -- 쉬던 함수가 깨어나는 데 몇 초 걸린다
   $$);
   ```

5. `marketing/index.html`의 `API` 값을 함수 주소로 맞춥니다.
6. 화면의 설정에서 공방 정보와 인스타그램 토큰을 넣습니다.

인스타그램 토큰은 두 종류를 모두 받습니다. 새로 만든 Meta 앱은 통합 로그인(Unified Login) 토큰을 주고 `graph.facebook.com`을 쓰며, 구성에서 만료 기간을 따로 정하지 않으면 만료되지 않습니다. 예전 방식(Instagram Login)의 토큰은 `IG`로 시작하고 `graph.instagram.com`을 쓰며, 서버가 자동으로 갱신합니다.

서버 함수의 CPU 제한(2초)은 켜져 있는 동안 그린 카드 전체에 합산됩니다. 그래서 700ms를 넘게 쓴 서버는 카드를 더 그리지 않고 다음 서버에 넘깁니다. 이 값은 `MARKETING_CPU_MS`로 바꿀 수 있습니다.

## 테스트

```
node --experimental-strip-types --test tests/marketing.test.mjs
```
