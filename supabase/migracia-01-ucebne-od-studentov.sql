-- Spusti v Supabase → SQL Editor, ak už máš databázu vytvorenú zo staršieho schema.sql.
-- Pridá možnosť, aby študenti sami pridávali učebne a potvrdzovali ich existenciu.

alter table rooms add column if not exists user_id uuid references auth.users(id);
alter table rooms add column if not exists created_at timestamptz not null default now();
alter table rooms add constraint rooms_number_format check (number ~ '^[A-Z0-9]{1,8}$');
alter table rooms add constraint rooms_name_length check (char_length(coalesce(name, '')) <= 60);

create table if not exists room_confirmations (
  room_id    text not null references rooms(id) on delete cascade,
  user_id    uuid not null references auth.users(id) default auth.uid(),
  created_at timestamptz not null default now(),
  primary key (room_id, user_id)
);

alter table room_confirmations enable row level security;

create policy "read room confirmations" on room_confirmations for select using (true);
create policy "add room" on rooms for insert to authenticated with check (user_id = auth.uid());
create policy "confirm room" on room_confirmations for insert to authenticated
  with check (user_id = auth.uid() and not exists (select 1 from rooms r where r.id = room_id and r.user_id = auth.uid()));
create policy "remove own room confirmation" on room_confirmations for delete to authenticated using (user_id = auth.uid());
