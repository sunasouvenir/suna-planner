-- 글은 클로드가 밖에서 써 넣는다. 서버가 AI를 부르지 않으므로 API 키 칸과 사진 분석용 칸을 없앤다.
alter table public.mk_settings drop column anthropic_key;
alter table public.mk_photos drop column attempts, drop column lease_until;

-- 할 일을 한 건만 잡는다. 아직 쓰지 않은 글(new)은 클로드를 기다리므로 잡지 않는다.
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
                 and not (select s.paused from public.mk_settings s where s.id = 1)))
      order by (q.status in ('ready', 'publishing')) desc, q.scheduled_at
      limit 1 for update skip locked)
  returning p.*;
$$;
