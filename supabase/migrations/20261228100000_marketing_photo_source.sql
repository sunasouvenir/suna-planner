-- 구글 드라이브에서 가져온 사진의 파일 id. 같은 사진을 두 번 넣지 않게 한다.
alter table public.mk_photos add column source text unique;
