-- 주 3회 글: 회색 노트 디자인(note)과, 잡지 표지 뒤에 자막 영상을 붙이는 특별수업 글(story)
alter table public.mk_posts drop constraint mk_posts_kind_check, drop constraint mk_posts_style_check;
update public.mk_posts set style = 'wall' where style = 'wall-light';
alter table public.mk_posts
  add constraint mk_posts_kind_check check (kind in ('photo', 'card', 'week', 'story')),
  add constraint mk_posts_style_check check (style in ('wall', 'magazine', 'note')),
  add column video text;   -- 마지막 장에 붙이는 영상 파일
update storage.buckets set allowed_mime_types = '{image/jpeg,video/mp4}', file_size_limit = 52428800 where id = 'mk-images';
