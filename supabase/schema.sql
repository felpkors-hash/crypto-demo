-- Esquema real ejecutado en el SQL Editor de Supabase (proyecto crypto-demo).

create table public.carteras (
  user_id uuid primary key default auth.uid()
    references auth.users(id) on delete cascade,
  estado jsonb not null,
  version integer not null default 1,
  updated_at timestamptz not null default now()
);

alter table public.carteras enable row level security;

revoke all on public.carteras from anon, authenticated;
grant select, insert, update on public.carteras to authenticated;

create policy "ver mi cartera" on public.carteras
  for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "crear mi cartera" on public.carteras
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy "actualizar mi cartera" on public.carteras
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- Nota sobre concurrencia:
-- El cliente guarda con control optimista usando la columna `version`:
--   UPDATE public.carteras
--      SET estado = ..., version = version_actual + 1, updated_at = now()
--    WHERE user_id = auth.uid() AND version = version_actual
-- Si otro dispositivo guardó antes, la actualización afecta 0 filas y el cliente
-- recarga la cartera más reciente sin pisar ni duplicar operaciones o liquidaciones.
