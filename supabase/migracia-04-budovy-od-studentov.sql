-- Študenti môžu pri pridávaní učebne pridať aj novú budovu.

alter table buildings add column if not exists user_id uuid references auth.users(id);
alter table buildings add column if not exists created_at timestamptz not null default now();
alter table buildings add constraint buildings_code_format check (code ~ '^[A-Z0-9]{1,16}$');
alter table buildings add constraint buildings_name_length check (char_length(name) between 2 and 60);

create policy "add building" on buildings for insert to authenticated with check (user_id = auth.uid());
