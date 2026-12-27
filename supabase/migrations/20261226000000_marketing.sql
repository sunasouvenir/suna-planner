-- 마케팅 자동화. 다른 앱과 같은 프로젝트에 있어도 섞이지 않도록 mk_ 접두사를 쓴다.
create extension if not exists pg_cron;
create extension if not exists pg_net with schema extensions;

create table public.mk_settings (
  id int primary key default 1 check (id = 1),
  brand_name text not null default '수나공방',
  brand_info text not null default '',
  tone text not null default '다정하고 차분한 존댓말',
  keywords text not null default '',
  end_text text not null default E'수업 신청은\nDM으로 받아요',     -- 카드 마지막 장 문구
  end_en text not null default 'Book your spot by DM',
  week_info text[] not null default '{}',           -- 주간 안내 표지에 넣는 시간·가격 두 칸
  post_days int[] not null default '{1,3,5}',      -- 0=일 … 6=토 (한국 시간)
  post_time text not null default '19:00' check (post_time ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'),
  auto_topic boolean not null default false,
  paused boolean not null default false,
  anthropic_key text,
  ig_token text,
  ig_user_id text,
  ig_username text,
  ig_expires_at timestamptz,
  ig_refreshed_at timestamptz,
  ig_error text,
  owner_key_hash text,                              -- 접속 열쇠의 sha256(hex)
  cron_secret text not null default replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '')
);
insert into public.mk_settings (id) values (1);

create table public.mk_posts (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  kind text not null check (kind in ('photo', 'card', 'week')),
  style text not null default 'wall' check (style in ('wall', 'wall-light', 'magazine')),   -- 카드 디자인
  topic text not null default '',
  note text not null default '',
  photos text[] not null default '{}',
  brief jsonb,                                      -- 주간 안내: { info, days: [{ date, classes }] }
  scheduled_at timestamptz not null,
  status text not null default 'new'
    check (status in ('new', 'rendering', 'ready', 'publishing', 'published', 'failed')),
  resume_status text,
  caption text not null default '',
  slides jsonb not null default '[]',
  images text[] not null default '{}',
  blog jsonb,
  blog_done boolean not null default false,
  ig_container text,
  ig_media_id text,
  permalink text,
  published_at timestamptz,
  error text,
  attempts int not null default 0,
  next_try_at timestamptz not null default now(),
  lease_until timestamptz not null default '-infinity'
);
create index mk_posts_due on public.mk_posts (status, scheduled_at);

-- 카드에 쓰는 작품 사진
create table public.mk_photos (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  path text not null unique,                          -- 카드 전체 크기. 절반 크기는 이름 끝에 -s가 붙는다
  w int not null,                                     -- 절반 크기 사진의 가로·세로
  h int not null,
  label text not null default '',
  fx real not null default 0.5 check (fx between 0 and 1),   -- 잘라도 남아야 하는 중심
  fy real not null default 0.5 check (fy between 0 and 1),
  auto boolean not null default true,                         -- AI가 골라 써도 되는지
  status text not null default 'new' check (status in ('new', 'ready')),
  attempts int not null default 0,
  lease_until timestamptz not null default '-infinity',
  used_at timestamptz
);

-- 화면은 서버 함수를 통해서만 접근한다. 정책이 없으므로 공개 키로는 아무것도 읽을 수 없다.
alter table public.mk_settings enable row level security;
alter table public.mk_posts enable row level security;
alter table public.mk_photos enable row level security;
revoke all on public.mk_settings, public.mk_posts, public.mk_photos from public, anon, authenticated;
grant select, insert, update, delete on public.mk_settings, public.mk_posts, public.mk_photos to service_role;

-- 할 일을 한 건만 잡는다. 동시에 실행돼도 같은 글을 두 번 올리지 않게 하는 잠금이다.
create function public.mk_claim(lease_seconds int default 300)
returns setof public.mk_posts
language sql security invoker set search_path = ''
as $$
  update public.mk_posts p
     set lease_until = date_trunc('milliseconds', now()) + make_interval(secs => lease_seconds)
   where p.id = (
     select q.id from public.mk_posts q
      where q.lease_until < now() and q.next_try_at <= now()
        -- 새로 넣은 사진을 AI가 다 살펴본 뒤에 글을 쓴다
        and ((q.status = 'new' and not exists (select 1 from public.mk_photos f where f.status = 'new'))
             or q.status = 'rendering'
             or (q.status in ('ready', 'publishing') and q.scheduled_at <= now()
                 and not (select s.paused from public.mk_settings s where s.id = 1)))
      order by (q.status in ('ready', 'publishing')) desc, q.scheduled_at
      limit 1 for update skip locked)
  returning p.*;
$$;
revoke all on function public.mk_claim(int) from public, anon, authenticated;
grant execute on function public.mk_claim(int) to service_role;

-- 인스타그램이 사진을 가져가려면 공개 주소여야 한다. 목록 조회·쓰기는 서버만 가능하다.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('mk-images', 'mk-images', true, 5242880, '{image/jpeg}');
