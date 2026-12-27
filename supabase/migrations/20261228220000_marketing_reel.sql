-- 영상 하나를 릴스로 올리는 글. 이미지는 표지로 쓴다
alter table public.mk_posts add column reel boolean not null default false;
