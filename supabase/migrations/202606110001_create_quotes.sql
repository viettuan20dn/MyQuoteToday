create table if not exists public.quotes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  text text not null check (length(trim(text)) > 0),
  author text,
  categories text[] not null default '{}',
  background_path text,
  audio_path text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint quotes_categories_valid check (
    categories <@ array[
      'Cuộc sống',
      'Động lực',
      'Công việc',
      'Học tập',
      'Tình yêu',
      'Gia đình',
      'Tình bạn',
      'Thành công',
      'Chữa lành',
      'Phát triển bản thân'
    ]::text[]
  )
);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists quotes_set_updated_at on public.quotes;
create trigger quotes_set_updated_at
before update on public.quotes
for each row execute function public.set_updated_at();

alter table public.quotes enable row level security;

drop policy if exists "Users can read own quotes" on public.quotes;
create policy "Users can read own quotes"
on public.quotes
for select
to authenticated
using ((select auth.uid()) = user_id);

drop policy if exists "Users can create own quotes" on public.quotes;
create policy "Users can create own quotes"
on public.quotes
for insert
to authenticated
with check ((select auth.uid()) = user_id);

drop policy if exists "Users can update own quotes" on public.quotes;
create policy "Users can update own quotes"
on public.quotes
for update
to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);

drop policy if exists "Users can delete own quotes" on public.quotes;
create policy "Users can delete own quotes"
on public.quotes
for delete
to authenticated
using ((select auth.uid()) = user_id);

grant select, insert, update, delete on public.quotes to authenticated;

insert into storage.buckets (
  id,
  name,
  public,
  file_size_limit,
  allowed_mime_types
)
values (
  'quote-media',
  'quote-media',
  false,
  15728640,
  array[
    'image/jpeg',
    'image/png',
    'image/webp',
    'audio/mpeg',
    'audio/mp4',
    'audio/x-m4a',
    'audio/wav',
    'audio/x-wav'
  ]
)
on conflict (id) do update
set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Users can read own quote media" on storage.objects;
create policy "Users can read own quote media"
on storage.objects
for select
to authenticated
using (
  bucket_id = 'quote-media'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);

drop policy if exists "Users can upload own quote media" on storage.objects;
create policy "Users can upload own quote media"
on storage.objects
for insert
to authenticated
with check (
  bucket_id = 'quote-media'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);

drop policy if exists "Users can update own quote media" on storage.objects;
create policy "Users can update own quote media"
on storage.objects
for update
to authenticated
using (
  bucket_id = 'quote-media'
  and (storage.foldername(name))[1] = (select auth.uid())::text
)
with check (
  bucket_id = 'quote-media'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);

drop policy if exists "Users can delete own quote media" on storage.objects;
create policy "Users can delete own quote media"
on storage.objects
for delete
to authenticated
using (
  bucket_id = 'quote-media'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);
