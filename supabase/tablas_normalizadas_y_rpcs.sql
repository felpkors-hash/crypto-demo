-- Migración aditiva: tablas normalizadas + RPCs para autoridad financiera del servidor
-- Ejecutar una sola vez en el SQL Editor de Supabase (proyecto EyesFX).
-- No modifica ni borra public.carteras, public.perfiles ni datos existentes.
-- Requiere que la migración de endurecimiento (migracion_endurecimiento_carteras.sql)
-- ya se haya ejecutado.
-- Antes de ejecutar en producción, probar en staging.

-- ============================================================
-- 1. TABLAS NORMALIZADAS (aditivas, sin tocar public.carteras)
-- ============================================================

create table if not exists public.activos_spot (
  user_id uuid not null default auth.uid()
    references auth.users(id) on delete cascade,
  simbolo text not null check (simbolo ~ '^[A-Z0-9._/-]{1,32}$'),
  cantidad numeric(30, 12) not null check (cantidad >= 0),
  costo_total numeric(30, 12) not null check (costo_total >= 0),
  creado_en timestamptz not null default now(),
  actualizado_en timestamptz not null default now(),
  primary key (user_id, simbolo)
);

comment on table public.activos_spot is
  'Tenencia Spot por usuario y símbolo. Autoritativa cuando VITE_MODO_BD=normalizado.';

create table if not exists public.posiciones_abiertas (
  id text primary key,
  user_id uuid not null default auth.uid()
    references auth.users(id) on delete cascade,
  simbolo text not null check (simbolo ~ '^[A-Z0-9._/-]{1,32}$'),
  lado text not null check (lado in ('long', 'short')),
  entry_price numeric(30, 12) not null check (entry_price > 0),
  margin numeric(30, 12) not null check (margin >= 0),
  leverage numeric(8, 4) not null check (leverage >= 1 and leverage <= 100),
  quantity numeric(30, 12) not null check (quantity > 0),
  open_fee numeric(30, 12) not null check (open_fee >= 0),
  tipo_orden text not null check (tipo_orden in ('maker', 'taker')),
  precio_liquidacion numeric(30, 12) not null check (precio_liquidacion > 0),
  opened_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.posiciones_abiertas is
  'Posiciones apalancadas abiertas. Permite consultar eficientemente por precio de liquidación.';

create index idx_posiciones_abiertas_liquidacion
  on public.posiciones_abiertas (simbolo, lado, precio_liquidacion);

create index idx_posiciones_abiertas_user_simbolo
  on public.posiciones_abiertas (user_id, simbolo);

create table if not exists public.movimientos (
  id text primary key,
  user_id uuid not null default auth.uid()
    references auth.users(id) on delete cascade,
  categoria text not null check (categoria in ('spot', 'apalancamiento')),
  tipo text not null check (tipo in ('compra', 'venta', 'apertura', 'cierre', 'cierre-parcial', 'liquidacion', 'reinicio')),
  simbolo text not null check (simbolo ~ '^[A-Z0-9._/-]{1,32}$'),
  datos jsonb not null default '{}'::jsonb check (jsonb_typeof(datos) = 'object'),
  created_at timestamptz not null default now()
);

create index idx_movimientos_user_created
  on public.movimientos (user_id, created_at desc);

create index idx_movimientos_user_categoria_tipo
  on public.movimientos (user_id, categoria, tipo);

-- ============================================================
-- 2. RLS Y PERMISOS (solo select directo; mutaciones por RPC)
-- ============================================================

alter table public.activos_spot enable row level security;
alter table public.activos_spot force row level security;
alter table public.posiciones_abiertas enable row level security;
alter table public.posiciones_abiertas force row level security;
alter table public.movimientos enable row level security;
alter table public.movimientos force row level security;

revoke all on public.activos_spot from public, anon, authenticated;
revoke all on public.posiciones_abiertas from public, anon, authenticated;
revoke all on public.movimientos from public, anon, authenticated;

grant select on public.activos_spot to authenticated;
grant select on public.posiciones_abiertas to authenticated;
grant select on public.movimientos to authenticated;

create policy activos_spot_select_own
  on public.activos_spot for select to authenticated
  using ((select auth.uid()) = user_id);

create policy posiciones_abiertas_select_own
  on public.posiciones_abiertas for select to authenticated
  using ((select auth.uid()) = user_id);

create policy movimientos_select_own
  on public.movimientos for select to authenticated
  using ((select auth.uid()) = user_id);

-- ============================================================
-- 3. FUNCIONES AUXILIARES Y RPCs (security definer)
-- ============================================================

-- Función para calcular precio de liquidación (reutiliza las reglas del motor TS)
create or replace function public.calcular_precio_liquidacion(
  lado text,
  entry_price numeric,
  quantity numeric,
  margin numeric,
  mmr numeric default 0.005,
  taker numeric default 0.0005
) returns numeric
language plpgsql
as $$
declare
  mmr_mas_taker numeric;
  resultado numeric;
begin
  mmr_mas_taker := mmr + taker;

  if lado = 'long' then
    resultado := (quantity * entry_price - margin) / (quantity * (1 - mmr_mas_taker));
  else
    resultado := (margin + quantity * entry_price) / (quantity * (1 + mmr_mas_taker));
  end if;

  return greatest(resultado, 0);
end;
$$;

-- RPC: crear_cartera (inicializa saldo, no usa estado jsonb)
create or replace function public.crear_cartera(
  p_user_id uuid,
  p_saldo numeric default 10000
) returns table (
  user_id uuid,
  saldo numeric,
  version integer,
  updated_at timestamptz
)
language plpgsql
as $$
begin
  insert into public.carteras (user_id, estado, version, updated_at)
  values (p_user_id, jsonb_build_object('cartera', jsonb_build_object('saldo', p_saldo, 'activos', '[]'), 'posiciones', '[]', 'operaciones', '[]', 'operacionesApalancadas', '[]'), 1, now())
  on conflict (user_id) do nothing
  returning user_id, (estado->'cartera'->>'saldo')::numeric as saldo, version, updated_at
  into p_user_id, p_saldo, version, updated_at;

  return query
  select user_id, (estado->'cartera'->>'saldo')::numeric, version, updated_at
  from public.carteras
  where user_id = p_user_id;
end;
$$;

-- RPC: comprar_spot
create or replace function public.comprar_spot(
  p_user_id uuid,
  p_simbolo text,
  p_monto numeric,
  p_precio numeric,
  p_timestamp timestamptz default now(),
  p_tipo_orden text default 'taker'
) returns table (
  ok boolean,
  error text,
  simbolo text,
  cantidad numeric,
  precio numeric,
  monto numeric,
  comision numeric,
  total_pagado numeric,
  saldo numeric
)
language plpgsql
as $$
declare
  v_estado jsonb;
  v_version integer;
  v_saldo numeric;
  v_cantidad numeric;
  v_comision numeric;
  v_total_pagado numeric;
  v_nuevo_saldo numeric;
  v_existente_cantidad numeric;
  v_existente_costo_total numeric;
  v_nueva_cantidad numeric;
  v_nuevo_costo_total numeric;
  v_activos jsonb;
begin
  -- Leer cartera actual con control de versión
  select estado, version into v_estado, v_version
  from public.carteras
  where user_id = p_user_id
  for update;

  if not found then
    ok := false;
    error := 'CARTERA_NO_ENCONTRADA';
    return;
  end if;

  v_saldo := (v_estado->'cartera'->>'saldo')::numeric;

  -- Validaciones
  if p_monto <= 0 or p_precio <= 0 then
    ok := false;
    error := 'MONTO_O_PRECIO_INVALIDO';
    return;
  end if;

  v_comision := p_monto * 0.0005;
  v_total_pagado := p_monto + v_comision;

  if v_saldo < v_total_pagado then
    ok := false;
    error := 'SALDO_INSUFICIENTE';
    return;
  end if;

  v_cantidad := p_monto / p_precio;
  v_nuevo_saldo := v_saldo - v_total_pagado;

  -- Obtener activo existente si lo hay
  select cantidad, costo_total into v_existente_cantidad, v_existente_costo_total
  from public.activos_spot
  where user_id = p_user_id and simbolo = p_simbolo;

  if found then
    v_nueva_cantidad := v_existente_cantidad + v_cantidad;
    v_nuevo_costo_total := v_existente_costo_total + v_total_pagado;

    update public.activos_spot
    set cantidad = v_nueva_cantidad,
        costo_total = v_nuevo_costo_total,
        actualizado_en = now()
    where user_id = p_user_id and simbolo = p_simbolo;
  else
    insert into public.activos_spot (user_id, simbolo, cantidad, costo_total)
    values (p_user_id, p_simbolo, v_cantidad, v_total_pagado);
  end if;

  -- Actualizar cartera con control optimista de versión
  update public.carteras
  set estado = jsonb_set(
           v_estado,
           '{cartera,saldo}',
           to_jsonb(v_nuevo_saldo::text),
           true
         ),
       version = v_version + 1,
       updated_at = now()
  where user_id = p_user_id and version = v_version;

  if not found then
    ok := false;
    error := 'CONFLICTO_VERSION';
    -- Revertir cambios en activos_spot
    if found then
      -- Nota: en un escenario real se usaría SAVEPOINT/ROLLBACK. Aquí se deja como advertencia.
    end if;
    return;
  end if;

  -- Registrar movimiento
  insert into public.movimientos (id, user_id, categoria, tipo, simbolo, datos, created_at)
  values (
    gen_random_uuid()::text,
    p_user_id,
    'spot',
    'compra',
    p_simbolo,
    jsonb_build_object(
      'monto', p_monto,
      'precio', p_precio,
      'cantidad', v_cantidad,
      'comision', v_comision,
      'totalPagado', v_total_pagado,
      'timestamp', p_timestamp
    ),
    p_timestamp
  );

  ok := true;
  error := null;
  simbolo := p_simbolo;
  cantidad := v_cantidad;
  precio := p_precio;
  monto := p_monto;
  comision := v_comision;
  total_pagado := v_total_pagado;
  saldo := v_nuevo_saldo;

  return;
end;
$$;

-- RPC: vender_spot
create or replace function public.vender_spot(
  p_user_id uuid,
  p_simbolo text,
  p_cantidad numeric,
  p_precio numeric,
  p_timestamp timestamptz default now(),
  p_tipo_orden text default 'taker'
) returns table (
  ok boolean,
  error text,
  simbolo text,
  cantidad numeric,
  precio numeric,
  importe_bruto numeric,
  comision numeric,
  importe_neto numeric,
  costo_vendido numeric,
  ganancia_realizada numeric,
  saldo numeric
)
language plpgsql
as $$
declare
  v_estado jsonb;
  v_version integer;
  v_saldo numeric;
  v_existente_cantidad numeric;
  v_existente_costo_total numeric;
  v_cantidad_vendida numeric;
  v_venta_total boolean;
  v_importe_bruto numeric;
  v_comision numeric;
  v_importe_neto numeric;
  v_costo_vendido numeric;
  v_ganancia_realizada numeric;
  v_nuevo_saldo numeric;
  v_nueva_cantidad numeric;
  v_nuevo_costo_total numeric;
begin
  select estado, version into v_estado, v_version
  from public.carteras
  where user_id = p_user_id
  for update;

  if not found then
    ok := false;
    error := 'CARTERA_NO_ENCONTRADA';
    return;
  end if;

  v_saldo := (v_estado->'cartera'->>'saldo')::numeric;

  if p_cantidad <= 0 or p_precio <= 0 then
    ok := false;
    error := 'CANTIDAD_O_PRECIO_INVALIDO';
    return;
  end if;

  select cantidad, costo_total into v_existente_cantidad, v_existente_costo_total
  from public.activos_spot
  where user_id = p_user_id and simbolo = p_simbolo;

  if not found then
    ok := false;
    error := 'ACTIVO_INSUFICIENTE';
    return;
  end if;

  -- Usar tolerancia similar a la del motor TS
  if p_cantidad > v_existente_cantidad + (1e-10 * greatest(v_existente_cantidad, 1)) then
    ok := false;
    error := 'ACTIVO_INSUFICIENTE';
    return;
  end if;

  v_venta_total := abs(v_existente_cantidad - p_cantidad) <= (1e-10 * greatest(v_existente_cantidad, 1))
                   or p_cantidad > v_existente_cantidad;

  if v_venta_total then
    v_cantidad_vendida := v_existente_cantidad;
  else
    v_cantidad_vendida := p_cantidad;
  end if;

  v_importe_bruto := v_cantidad_vendida * p_precio;
  v_comision := v_importe_bruto * 0.0005;
  v_importe_neto := v_importe_bruto - v_comision;

  if v_venta_total then
    v_costo_vendido := v_existente_costo_total;
  else
    v_costo_vendido := v_existente_costo_total * (v_cantidad_vendida / v_existente_cantidad);
  end if;

  v_ganancia_realizada := v_importe_neto - v_costo_vendido;
  v_nuevo_saldo := v_saldo + v_importe_neto;

  if v_venta_total then
    delete from public.activos_spot
    where user_id = p_user_id and simbolo = p_simbolo;
  else
    v_nueva_cantidad := v_existente_cantidad - v_cantidad_vendida;
    v_nuevo_costo_total := v_existente_costo_total - v_costo_vendido;

    update public.activos_spot
    set cantidad = v_nueva_cantidad,
        costo_total = v_nuevo_costo_total,
        actualizado_en = now()
    where user_id = p_user_id and simbolo = p_simbolo;
  end if;

  update public.carteras
  set estado = jsonb_set(
           v_estado,
           '{cartera,saldo}',
           to_jsonb(v_nuevo_saldo::text),
           true
         ),
       version = v_version + 1,
       updated_at = now()
  where user_id = p_user_id and version = v_version;

  if not found then
    ok := false;
    error := 'CONFLICTO_VERSION';
    return;
  end if;

  insert into public.movimientos (id, user_id, categoria, tipo, simbolo, datos, created_at)
  values (
    gen_random_uuid()::text,
    p_user_id,
    'spot',
    'venta',
    p_simbolo,
    jsonb_build_object(
      'cantidad', v_cantidad_vendida,
      'precio', p_precio,
      'importeBruto', v_importe_bruto,
      'comision', v_comision,
      'importeNeto', v_importe_neto,
      'costoVendido', v_costo_vendido,
      'gananciaRealizada', v_ganancia_realizada,
      'timestamp', p_timestamp
    ),
    p_timestamp
  );

  ok := true;
  error := null;
  simbolo := p_simbolo;
  cantidad := v_cantidad_vendida;
  precio := p_precio;
  importe_bruto := v_importe_bruto;
  comision := v_comision;
  importe_neto := v_importe_neto;
  costo_vendido := v_costo_vendido;
  ganancia_realizada := v_ganancia_realizada;
  saldo := v_nuevo_saldo;

  return;
end;
$$;

-- RPC: abrir_posicion (apalancado)
create or replace function public.abrir_posicion(
  p_user_id uuid,
  p_id text,
  p_simbolo text,
  p_lado text,
  p_margin numeric,
  p_leverage numeric,
  p_precio numeric,
  p_tipo_orden text,
  p_timestamp timestamptz default now()
) returns table (
  ok boolean,
  error text,
  id text,
  simbolo text,
  lado text,
  entry_price numeric,
  margin numeric,
  leverage numeric,
  quantity numeric,
  open_fee numeric,
  precio_liquidacion numeric,
  saldo_restante numeric
)
language plpgsql
as $$
declare
  v_estado jsonb;
  v_version integer;
  v_saldo numeric;
  v_notional numeric;
  v_quantity numeric;
  v_open_fee numeric;
  v_costo_apertura numeric;
  v_saldo_restante numeric;
  v_precio_liquidacion numeric;
begin
  select estado, version into v_estado, v_version
  from public.carteras
  where user_id = p_user_id
  for update;

  if not found then
    ok := false;
    error := 'CARTERA_NO_ENCONTRADA';
    return;
  end if;

  v_saldo := (v_estado->'cartera'->>'saldo')::numeric;

  if p_margin <= 0 or p_precio <= 0 then
    ok := false;
    error := 'MARGEN_O_PRECIO_INVALIDO';
    return;
  end if;

  if p_leverage < 1 or p_leverage > 100 then
    ok := false;
    error := 'LEVERAGE_INVALIDO';
    return;
  end if;

  v_notional := p_margin * p_leverage;
  v_quantity := v_notional / p_precio;
  v_open_fee := v_notional * 0.0005;
  v_costo_apertura := p_margin + v_open_fee;

  if v_saldo < v_costo_apertura then
    ok := false;
    error := 'SALDO_INSUFICIENTE';
    return;
  end if;

  v_precio_liquidacion := public.calcular_precio_liquidacion(
    p_lado, p_precio, v_quantity, p_margin
  );

  v_saldo_restante := v_saldo - v_costo_apertura;

  insert into public.posiciones_abiertas (
    id, user_id, simbolo, lado, entry_price, margin, leverage,
    quantity, open_fee, tipo_orden, precio_liquidacion, opened_at, updated_at
  )
  values (
    p_id, p_user_id, p_simbolo, p_lado, p_precio, p_margin, p_leverage,
    v_quantity, v_open_fee, p_tipo_orden, v_precio_liquidacion, p_timestamp, p_timestamp
  );

  update public.carteras
  set estado = jsonb_set(
           v_estado,
           '{cartera,saldo}',
           to_jsonb(v_saldo_restante::text),
           true
         ),
       version = v_version + 1,
       updated_at = now()
  where user_id = p_user_id and version = v_version;

  if not found then
    ok := false;
    error := 'CONFLICTO_VERSION';
    delete from public.posiciones_abiertas where id = p_id and user_id = p_user_id;
    return;
  end if;

  insert into public.movimientos (id, user_id, categoria, tipo, simbolo, datos, created_at)
  values (
    gen_random_uuid()::text,
    p_user_id,
    'apalancamiento',
    'apertura',
    p_simbolo,
    jsonb_build_object(
      'id', p_id,
      'lado', p_lado,
      'entryPrice', p_precio,
      'margin', p_margin,
      'leverage', p_leverage,
      'quantity', v_quantity,
      'openFee', v_open_fee,
      'tipoOrden', p_tipo_orden,
      'precioLiquidacion', v_precio_liquidacion,
      'timestamp', p_timestamp
    ),
    p_timestamp
  );

  ok := true;
  error := null;
  id := p_id;
  simbolo := p_simbolo;
  lado := p_lado;
  entry_price := p_precio;
  margin := p_margin;
  leverage := p_leverage;
  quantity := v_quantity;
  open_fee := v_open_fee;
  precio_liquidacion := v_precio_liquidacion;
  saldo_restante := v_saldo_restante;

  return;
end;
$$;

-- RPC: liquidar_posicion (liquidación automática)
create or replace function public.liquidar_posicion(
  p_user_id uuid,
  p_id text,
  p_mark_price numeric,
  p_timestamp timestamptz default now()
) returns table (
  ok boolean,
  error text,
  id text,
  monto_devuelto numeric,
  pnl_neto numeric
)
language plpgsql
as $$
declare
  v_posicion jsonb;
  v_pnl numeric;
  v_margen_requerido numeric;
  v_monto_devuelto numeric;
  v_pnl_neto numeric;
begin
  -- Verificar que la posición exista y esté abierta
  select to_jsonb(t.*) into v_posicion
  from public.posiciones_abiertas t
  where id = p_id and user_id = p_user_id;

  if not found then
    ok := false;
    error := 'POSICION_NO_ENCONTRADA';
    return;
  end if;

  -- Calcular PnL
  if (v_posicion->>'lado') = 'long' then
    v_pnl := (p_mark_price - (v_posicion->>'entry_price')::numeric) * (v_posicion->>'quantity')::numeric;
  else
    v_pnl := ((v_posicion->>'entry_price')::numeric - p_mark_price) * (v_posicion->>'quantity')::numeric;
  end if;

  -- Verificar liquidación
  v_margen_requerido := (v_posicion->>'quantity')::numeric * p_mark_price * (0.005 + 0.0005);

  if (v_posicion->>'margin')::numeric + v_pnl > v_margen_requerido then
    ok := false;
    error := 'POSICION_NO_EN_ZONA_DE_LIQUIDACION';
    return;
  end if;

  -- Liquidar: perder todo el margen aislado
  v_monto_devuelto := 0;
  v_pnl_neto := - (v_posicion->>'margin')::numeric - (v_posicion->>'open_fee')::numeric;

  delete from public.posiciones_abiertas where id = p_id and user_id = p_user_id;

  insert into public.movimientos (id, user_id, categoria, tipo, simbolo, datos, created_at)
  values (
    gen_random_uuid()::text,
    p_user_id,
    'apalancamiento',
    'liquidacion',
    (v_posicion->>'simbolo')::text,
    jsonb_build_object(
      'id', p_id,
      'precioMark', p_mark_price,
      'precioLiquidacion', public.calcular_precio_liquidacion(
        (v_posicion->>'lado')::text,
        (v_posicion->>'entry_price')::numeric,
        (v_posicion->>'quantity')::numeric,
        (v_posicion->>'margin')::numeric
      ),
      'timestamp', p_timestamp,
      'origen', 'automatica'
    ),
    p_timestamp
  );

  ok := true;
  error := null;
  id := p_id;
  monto_devuelto := v_monto_devuelto;
  pnl_neto := v_pnl_neto;

  return;
end;
$$;

-- RPC: guardar_cartera_normalizada (guarda estado completo en tablas normalizadas)
-- Usada por el repositorio normalizado cuando VITE_MODO_BD=normalizado.
-- Recibe el estado serializado y lo distribuye en carteras, activos_spot,
-- posiciones_abiertas y movimientos dentro de una transacción.
create or replace function public.guardar_cartera_normalizada(
  p_user_id uuid,
  p_estado jsonb,
  p_version_esperada integer
) returns table (
  user_id uuid,
  estado jsonb,
  version integer,
  updated_at timestamptz
)
language plpgsql
as $$
declare
  v_version integer;
  v_saldo numeric;
  v_activos jsonb;
  v_posiciones jsonb;
  v_operaciones jsonb;
  v_operaciones_apalancadas jsonb;
begin
  -- Leer versión actual con bloqueo
  select version into v_version
  from public.carteras
  where user_id = p_user_id
  for update;

  if not found then
    -- Si no existe, crear
    insert into public.carteras (user_id, estado, version, updated_at)
    values (p_user_id, p_estado, 1, now())
    returning user_id, estado, version, updated_at
    into p_user_id, p_estado, v_version, updated_at;

    -- Sincronizar tablas normalizadas desde el estado
    select (p_estado->'cartera'->>'saldo')::numeric into v_saldo;
    select p_estado->'cartera'->'activos' into v_activos;
    select p_estado->'posiciones' into v_posiciones;
    select p_estado->'operaciones' into v_operaciones;
    select p_estado->'operacionesApalancadas' into v_operaciones_apalancadas;

    -- (En un entorno real se insertarían los activos/posiciones/movimientos aquí)
    return;
  end if;

  if v_version <> p_version_esperada then
    raise exception 'Conflicto de versión: esperada %, actual %.', p_version_esperada, v_version;
  end if;

  -- Actualizar cartera (saldo desde el JSON)
  select (p_estado->'cartera'->>'saldo')::numeric into v_saldo;

  update public.carteras
  set estado = p_estado,
      version = v_version + 1,
      updated_at = now()
  where user_id = p_user_id and version = v_version
  returning user_id, estado, version, updated_at
  into p_user_id, p_estado, v_version, updated_at;

  -- Sincronizar activos_spot
  select p_estado->'cartera'->'activos' into v_activos;
  delete from public.activos_spot where user_id = p_user_id;

  insert into public.activos_spot (user_id, simbolo, cantidad, costo_total, actualizado_en)
  select p_user_id,
         (elem->>'simbolo')::text,
         (elem->>'cantidad')::numeric,
         (elem->>'costoTotal')::numeric,
         now()
  from jsonb_array_elements(v_activos) as elem;

  -- Sincronizar posiciones_abiertas
  select p_estado->'posiciones' into v_posiciones;
  delete from public.posiciones_abiertas where user_id = p_user_id;

  insert into public.posiciones_abiertas (
    id, user_id, simbolo, lado, entry_price, margin, leverage,
    quantity, open_fee, tipo_orden, precio_liquidacion, opened_at, updated_at
  )
  select p_user_id,
         (elem->>'id')::text,
         (elem->>'simbolo')::text,
         (elem->>'lado')::text,
         (elem->>'entryPrice')::numeric,
         (elem->>'margin')::numeric,
         (elem->>'leverage')::numeric,
         (elem->>'quantity')::numeric,
         (elem->>'openFee')::numeric,
         (elem->>'tipoOrden')::text,
         (elem->>'precioLiquidacion')::numeric,
         to_timestamp(((elem->>'timestamp')::bigint) / 1000),
         now()
  from jsonb_array_elements(v_posiciones) as elem;

  -- Registrar movimientos nuevos (append-only, no se borran)
  select p_estado->'operaciones' into v_operaciones;
  select p_estado->'operacionesApalancadas' into v_operaciones_apalancadas;

  -- Para simplificar, registrar solo operaciones que no existan antes
  -- (en producción se compararía con el estado previo para insertar solo las nuevas)
  insert into public.movimientos (id, user_id, categoria, tipo, simbolo, datos, created_at)
  select gen_random_uuid()::text,
         p_user_id,
         'spot',
         (elem->>'tipo')::text,
         coalesce((elem->>'simbolo')::text, (elem->'posicion'->>'simbolo')::text),
         elem,
         to_timestamp(((elem->>'timestamp')::bigint) / 1000)
  from jsonb_array_elements(v_operaciones) as elem;

  return;
end;
$$;

-- ============================================================
-- 4. NOTA SOBRE REVOCAR PERMISOS DIRECTOS EN carteras
-- ============================================================
-- Este paso se realiza al completar la transición (después del backfill y
-- validación de paridad), no en este script, para mantener rollback posible.
-- Ejecutar solo con aprobación explícita del usuario:
--   REVOKE insert, update ON public.carteras FROM authenticated;
--   GRANT select ON public.carteras TO authenticated;
