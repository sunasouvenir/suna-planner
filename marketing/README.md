# 수나공방 자동 홍보

주제나 사진을 넣으면 AI가 인스타 글, 카드뉴스, 네이버 블로그 원고를 만들고, 인스타그램에는 예약한 시간에 자동으로 올립니다.

- 화면: `marketing/index.html` (GitHub Pages)
- 서버: `supabase/functions/marketing` (Supabase Edge Function, 1분마다 실행)
- 데이터: `supabase/migrations` (`mk_` 표 두 개와 `mk-images` 저장소)

네이버 블로그는 공식 글쓰기 API가 없어 원고까지만 만들고 발행은 직접 합니다. 인스타그램 비밀번호는 받지 않고 Meta 공식 토큰만 씁니다.

## 설치

1. 마이그레이션 SQL을 적용합니다.
2. 함수를 `marketing` 이름으로 배포합니다. 함수가 접속 열쇠를 직접 확인하므로 JWT 확인은 끕니다(`--no-verify-jwt`).
3. 무작위로 만든 긴 접속 열쇠의 해시를 저장합니다. 열쇠 원문은 저장소에 올리지 않습니다.

   ```sql
   update mk_settings set owner_key_hash = encode(sha256('접속 열쇠'::bytea), 'hex');
   ```

4. 1분마다 실행하도록 등록합니다.

   ```sql
   select cron.schedule('marketing-tick', '* * * * *', $$
     select net.http_post(
       url := 'https://<프로젝트>.supabase.co/functions/v1/marketing',
       headers := jsonb_build_object('Content-Type', 'application/json',
         'x-cron-secret', (select cron_secret from public.mk_settings)),
       body := '{}'::jsonb)
   $$);
   ```

5. `marketing/index.html`의 `__MARKETING_API_URL__`을 함수 주소로 바꿉니다.
6. 화면의 설정에서 공방 정보, Claude API 키, 인스타그램 토큰을 넣습니다.

## 테스트

```
node --experimental-strip-types --test tests/marketing.test.mjs
```
