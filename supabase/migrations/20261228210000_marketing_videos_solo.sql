-- 표지 뒤에 영상을 여러 개 붙이고, 전체를 멈춰 둔 동안에도 고른 글 하나만 올릴 수 있게 한다
alter table public.mk_posts drop column video;
alter table public.mk_posts
  add column videos text[] not null default '{}',       -- 이미지 뒤에 차례로 붙이는 영상 파일
  add column ig_children text[] not null default '{}',  -- 인스타가 처리 중인 각 장의 번호
  add column solo boolean not null default false;       -- 업로드를 멈춰 두어도 올리는 글
create or replace function public.mk_claim(lease_seconds int default 300)
returns setof public.mk_posts
language sql security invoker set search_path = ''
as $$
  update public.mk_posts p
     set lease_until = date_trunc('milliseconds', now()) + make_interval(secs => lease_seconds)
   where p.id = (
     select q.id from public.mk_posts q
      where q.lease_until < now() and q.next_try_at <= now()
        and (q.status = 'rendering'
             or (q.status in ('ready', 'publishing') and q.scheduled_at <= now()
                 and (q.solo or not (select s.paused from public.mk_settings s where s.id = 1))))
      order by (q.status in ('ready', 'publishing')) desc, q.scheduled_at
      limit 1 for update skip locked)
  returning p.*;
$$;
