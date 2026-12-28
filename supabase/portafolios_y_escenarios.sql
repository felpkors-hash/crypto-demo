-- Migración aditiva para datos personales de seguimiento y escenarios educativos.
-- Ejecutar una sola vez, después de revisión y prueba en staging.
-- No modifica public.carteras, public.perfiles ni datos existentes.

create table public.portafolios_seguimiento (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid()
    references auth.users(id) on delete cascade,
  nombre text not null,
  moneda_base text not null default 'USD',
  version integer not null default 1,
  creado_en timestamptz not null default now(),
  actualizado_en timestamptz not null default now(),
  constraint portafolios_seguimiento_nombre_check
    check (char_length(btrim(nombre)) between 1 and 80),
  constraint portafolios_seguimiento_moneda_check
    check (moneda_base ~ '^[A-Z0-9]{3,10}$'),
  constraint portafolios_seguimiento_version_check
    check (version >= 1),
  constraint portafolios_seguimiento_id_user_unique
    unique (id, user_id)
);

comment on table public.portafolios_seguimiento is
  'Carteras de seguimiento declaradas por el usuario; no acreditan titularidad ni custodia.';

create table public.activos_seguimiento (
  id uuid primary key default gen_random_uuid(),
  portafolio_id uuid not null,
  user_id uuid not null default auth.uid()
    references auth.users(id) on delete cascade,
  simbolo text not null,
  cantidad_declarada numeric(30, 12) not null,
  costo_promedio_declarado numeric(30, 12),
  moneda_costo text,
  fuente_referencia text not null default 'declarado_por_usuario',
  fecha_referencia timestamptz,
  creado_en timestamptz not null default now(),
  actualizado_en timestamptz not null default now(),
  constraint activos_seguimiento_simbolo_check
    check (simbolo ~ '^[A-Z0-9._/-]{1,32}$'),
  constraint activos_seguimiento_cantidad_check
    check (cantidad_declarada > 0),
  constraint activos_seguimiento_costo_check
    check (costo_promedio_declarado is null or costo_promedio_declarado >= 0),
  constraint activos_seguimiento_moneda_costo_check
    check (moneda_costo is null or moneda_costo ~ '^[A-Z0-9]{3,10}$'),
  constraint activos_seguimiento_costo_moneda_pair_check
    check (
      (costo_promedio_declarado is null and moneda_costo is null)
      or (costo_promedio_declarado is not null and moneda_costo is not null)
    ),
  constraint activos_seguimiento_fuente_check
    check (char_length(btrim(fuente_referencia)) between 1 and 120),
  constraint activos_seguimiento_portafolio_simbolo_unique
    unique (portafolio_id, simbolo),
  constraint activos_seguimiento_portafolio_owner_fk
    foreign key (portafolio_id, user_id)
    references public.portafolios_seguimiento(id, user_id)
    on delete cascade
);

comment on table public.activos_seguimiento is
  'Cantidades y costos declarados por el usuario; fuente y fecha son referencias no verificadas.';

create table public.escenarios_cfd (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid()
    references auth.users(id) on delete cascade,
  nombre text not null,
  simbolo text not null,
  lado text not null,
  precio_referencia numeric(30, 12) not null,
  capital_simulado numeric(30, 12) not null,
  apalancamiento numeric(8, 4) not null,
  horizonte_horas integer not null,
  parametros jsonb not null default '{}'::jsonb,
  modelo_version text not null,
  creado_en timestamptz not null default now(),
  actualizado_en timestamptz not null default now(),
  constraint escenarios_cfd_nombre_check
    check (char_length(btrim(nombre)) between 1 and 80),
  constraint escenarios_cfd_simbolo_check
    check (simbolo ~ '^[A-Z0-9._/-]{1,32}$'),
  constraint escenarios_cfd_lado_check
    check (lado in ('long', 'short')),
  constraint escenarios_cfd_precio_check
    check (precio_referencia > 0),
  constraint escenarios_cfd_capital_check
    check (capital_simulado > 0),
  constraint escenarios_cfd_apalancamiento_check
    check (apalancamiento between 1 and 100),
  constraint escenarios_cfd_horizonte_check
    check (horizonte_horas between 1 and 8760),
  constraint escenarios_cfd_parametros_check
    check (
      jsonb_typeof(parametros) = 'object'
      and pg_column_size(parametros) <= 32768
    ),
  constraint escenarios_cfd_modelo_version_check
    check (char_length(btrim(modelo_version)) between 1 and 64)
);

comment on table public.escenarios_cfd is
  'Entradas de escenarios hipotéticos educativos. No almacena resultados calculados como valores autoritativos.';

comment on column public.escenarios_cfd.apalancamiento is
  'Límite técnico provisional del prototipo; no describe una condición de mercado real.';

create index portafolios_seguimiento_user_actualizado_idx
  on public.portafolios_seguimiento (user_id, actualizado_en desc);

create index activos_seguimiento_user_portafolio_idx
  on public.activos_seguimiento (user_id, portafolio_id);

create index escenarios_cfd_user_actualizado_idx
  on public.escenarios_cfd (user_id, actualizado_en desc);

alter table public.portafolios_seguimiento enable row level security;
alter table public.portafolios_seguimiento force row level security;
alter table public.activos_seguimiento enable row level security;
alter table public.activos_seguimiento force row level security;
alter table public.escenarios_cfd enable row level security;
alter table public.escenarios_cfd force row level security;

revoke all on public.portafolios_seguimiento from public;
revoke all on public.portafolios_seguimiento from anon, authenticated;
revoke all on public.activos_seguimiento from public;
revoke all on public.activos_seguimiento from anon, authenticated;
revoke all on public.escenarios_cfd from public;
revoke all on public.escenarios_cfd from anon, authenticated;

grant select, insert, update, delete on public.portafolios_seguimiento to authenticated;
grant select, insert, update, delete on public.activos_seguimiento to authenticated;
grant select, insert, update, delete on public.escenarios_cfd to authenticated;

create policy portafolios_seguimiento_select_own
  on public.portafolios_seguimiento
  for select to authenticated
  using ((select auth.uid()) = user_id);

create policy portafolios_seguimiento_insert_own
  on public.portafolios_seguimiento
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy portafolios_seguimiento_update_own
  on public.portafolios_seguimiento
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy portafolios_seguimiento_delete_own
  on public.portafolios_seguimiento
  for delete to authenticated
  using ((select auth.uid()) = user_id);

create policy activos_seguimiento_select_own
  on public.activos_seguimiento
  for select to authenticated
  using ((select auth.uid()) = user_id);

create policy activos_seguimiento_insert_own
  on public.activos_seguimiento
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy activos_seguimiento_update_own
  on public.activos_seguimiento
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy activos_seguimiento_delete_own
  on public.activos_seguimiento
  for delete to authenticated
  using ((select auth.uid()) = user_id);

create policy escenarios_cfd_select_own
  on public.escenarios_cfd
  for select to authenticated
  using ((select auth.uid()) = user_id);

create policy escenarios_cfd_insert_own
  on public.escenarios_cfd
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy escenarios_cfd_update_own
  on public.escenarios_cfd
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy escenarios_cfd_delete_own
  on public.escenarios_cfd
  for delete to authenticated
  using ((select auth.uid()) = user_id);
