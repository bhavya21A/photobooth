-- SnapBooth live rooms. Run in Supabase SQL Editor.
create extension if not exists pgcrypto;

create table if not exists public.rooms (
  id uuid primary key default gen_random_uuid(),
  room_code text not null unique,
  created_by uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '24 hours'
);
create table if not exists public.room_members (
  room_id uuid not null references public.rooms(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  display_name text not null default 'Guest',
  joined_at timestamptz not null default now(),
  primary key(room_id,user_id)
);
create table if not exists public.room_photos (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.rooms(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  shot_number int not null check (shot_number between 1 and 5),
  storage_path text not null,
  created_at timestamptz not null default now(),
  unique(room_id,user_id,shot_number)
);
create index if not exists room_photos_room_created_idx on public.room_photos(room_id,created_at);

alter table public.rooms enable row level security;
alter table public.room_members enable row level security;
alter table public.room_photos enable row level security;

create or replace function public.is_room_member(target_room uuid)
returns boolean language sql stable security definer set search_path=public
as $$ select exists(select 1 from public.room_members where room_id=target_room and user_id=auth.uid()) $$;

create or replace function public.join_room_by_code(input_code text, input_name text default 'Guest')
returns uuid language plpgsql security definer set search_path=public
as $$
declare found_room uuid;
begin
  if auth.uid() is null then raise exception 'Sign in is required'; end if;
  select id into found_room from public.rooms
    where room_code=upper(trim(input_code)) and expires_at>now();
  if found_room is null then raise exception 'Room not found or expired'; end if;
  insert into public.room_members(room_id,user_id,display_name)
    values(found_room,auth.uid(),left(coalesce(nullif(trim(input_name),''),'Guest'),32))
    on conflict(room_id,user_id) do update set display_name=excluded.display_name;
  return found_room;
end $$;

create or replace function public.create_photo_room(input_name text default 'Guest')
returns table(id uuid, room_code text)
language plpgsql security definer set search_path=public
as $$
declare new_room uuid; new_code text;
begin
  if auth.uid() is null then raise exception 'Sign in is required'; end if;
  loop
    new_code := upper(substr(encode(gen_random_bytes(6),'hex'),1,8));
    exit when not exists(select 1 from public.rooms where rooms.room_code=new_code);
  end loop;
  insert into public.rooms(room_code,created_by) values(new_code,auth.uid()) returning rooms.id into new_room;
  insert into public.room_members(room_id,user_id,display_name)
    values(new_room,auth.uid(),left(coalesce(nullif(trim(input_name),''),'Guest'),32));
  return query select new_room,new_code;
end $$;

grant execute on function public.join_room_by_code(text,text) to authenticated;
grant execute on function public.create_photo_room(text) to authenticated;

create policy "members can read their rooms" on public.rooms for select to authenticated using (public.is_room_member(id));
create policy "members can read room members" on public.room_members for select to authenticated using (public.is_room_member(room_id));
create policy "members can read room photos" on public.room_photos for select to authenticated using (public.is_room_member(room_id));
create policy "members can upload own photo records" on public.room_photos for insert to authenticated with check (user_id=auth.uid() and public.is_room_member(room_id));
create policy "members can replace own photo records" on public.room_photos for update to authenticated using (user_id=auth.uid() and public.is_room_member(room_id)) with check (user_id=auth.uid() and public.is_room_member(room_id));

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('room-photos','room-photos',false,10485760,array['image/jpeg','image/png','image/webp'])
on conflict(id) do nothing;

create policy "room members can upload their own room photos"
on storage.objects for insert to authenticated
with check (
  bucket_id='room-photos'
  and (storage.foldername(name))[1] in (
    select room_id::text from public.room_members where user_id=auth.uid()
  )
);
create policy "room members can read room photos"
on storage.objects for select to authenticated
using (
  bucket_id='room-photos'
  and (storage.foldername(name))[1] in (
    select room_id::text from public.room_members where user_id=auth.uid()
  )
);

alter publication supabase_realtime add table public.room_photos;
alter publication supabase_realtime add table public.room_members;
