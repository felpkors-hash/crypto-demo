# Plan de mejora general (`PLAN_UPGRADE.md`)

## Encuadre del producto

EyesFX es una herramienta educativa para visualizar una cartera de seguimiento y explorar escenarios financieros hipotéticos. La persona usuaria puede consultar cotizaciones disponibles y estudiar resultados bajo supuestos explícitos. Los valores y resultados de la simulación no son predicciones ni garantías.

La cartera de seguimiento representa datos guardados en la app. EyesFX no verifica titularidad, no custodia activos ni conecta cuentas de intermediarios. Las cotizaciones pueden retrasarse, faltar o cambiar; las valoraciones son estimaciones y deben mostrar la fuente y la hora de actualización.

El simulador usa un modelo matemático simplificado inspirado en algunas dinámicas de apalancamiento y CFD. No ofrece CFDs ni reproduce necesariamente las condiciones de un proveedor o instrumento real. EyesFX no es un bróker ni intermediario financiero, no recibe fondos y no crea, transmite ni ejecuta órdenes reales. No ofrece recomendaciones personalizadas ni asesoría financiera.

### Glosario de producto ES/PT-BR

| Español | Portugués de Brasil | Uso |
| --- | --- | --- |
| cartera de seguimiento | carteira de acompanhamento | Datos de activos que la persona usuaria mantiene para observar; no acredita titularidad ni representa custodia. |
| simulación | simulação | Cálculo educativo con saldo, posiciones y resultados ficticios. |
| escenario hipotético | cenário hipotético | Resultado condicionado a entradas y supuestos visibles; no es predicción ni garantía. |

En las pantallas, usar “Simular” y “Confirmar simulación” para acciones del modelo. Describir el precio de referencia y las comisiones como supuestos del escenario. Las declaraciones de edad deben presentarse como datos declarados por la persona usuaria; no insinuar verificación documental ni enlazar a un aviso de privacidad que no exista.

Fecha del análisis: 2026-12-27 (actualizado 2026-12-30 tras auditoría coordinada)  
Commit revisado: `48d6e5d` (`fix: keep session on tab focus`)  
Estado de verificación: `npm test` **385 tests / 39 archivos en verde**, `npm run build` **OK** (chunk inicial ~67 kB, sin aviso de 500 kB), `npm run lint` **0 warnings y 0 errors**.  
Alcance: revisión de solo lectura. No se modificó código, base de datos ni dependencias, y no se hizo commit ni push.

---

## Resumen ejecutivo

La base del proyecto está bien planteada: `src/engine/` es lógica pura y clara, las reglas financieras están bien separadas de la interfaz y `npm test`, `npm run build` y `npm run lint` pasan.

**Resultados verificados en esta revisión (estado actual):**
- `npm test`: **385 tests / 39 archivos en verde** (sin duplicados por worktree antiguo; `.kilo/worktrees` está vacío y `vite.config.ts` ya excluye `.kilo/**`).
- `npm run build`: **OK** (chunks divididos: vendor-charts 162 kB, vendor-react 217 kB, vendor-supabase 218 kB; chunk inicial ~67 kB gzip 19.79 kB, por debajo del aviso de 500 kB).
- `npm run lint`: **0 warnings y 0 errors**.

**Los 3 problemas más importantes (estado actual):**
1. **Seguridad de datos y saldos (PENDIENTE, crítica):** cualquier usuario autenticado puede editar su propio `saldo`, `posiciones` e historial desde el navegador (`supabase/schema.sql`), porque no hay validación en servidor ni RPCs. Fase 4 y 5 del plan maestro.
2. **Liquidaciones con la app cerrada (PENDIENTE, alta):** solo se evalúan dentro del navegador (`ProveedorCartera.tsx`). Falta el endpoint `markPriceKlines` de Binance y el catch-up al abrir la app. Fase 2 y 6 del plan maestro.
3. **Sincronización y sesión: RESUELTA.** `SIN_SESION` para operaciones sin usuario, `limpiarSesion` limpia `resultadoIncierto`, carga/migración pasan por `encolar`, `try/finally` en `cerrarSesion`, IDs únicos en `operacionesApalancadas`.

**Conclusión sobre reescritura:** **no conviene reescribir el proyecto**. El motor (`src/engine/`) y la estructura visual ya sirven. Las fórmulas financieras coinciden exactamente con `AGENTS.md` y no hay error en ellas. Se aplican mejoras pequeñas y ordenadas por fases.

---

## Leyenda de gravedad y verificación

- **Gravedad:** `Crítica` (riesgo de integridad/seguridad real o dinero/estado corrupto), `Alta` (fallo importante de comportamiento o mantenimiento), `Media` (problema real pero acotado o con impacto moderado), `Baja` (mejora menor o de limpieza).
- **Verificación:** `Comprobado` (leído directamente en código o salida de comando) vs. `Suposición` (inferencia que requiere prueba extra o entorno real).

---

## 1. Errores en cálculos, saldos, liquidaciones, sesión y sincronización

### Errores encontrados

1. **[Alta] Operaciones sin sesión cuando Supabase está configurado mutan en memoria y nunca liquidan** ✅ RESUELTO
   - `ejecutarAccion` devuelve `{ ok: false, error: 'SIN_SESION' }` cuando `remotoConfigurado && usuarioId === null`; `liquidarPorMark` devuelve `{ estado: 'pendiente', motivo: 'sin-sesion' }`. No hay mutaciones en memoria sin guardar.
   - Verificado: `src/data/useCartera.ts` (líneas ~592 y ~856).

2. **[Alta] `limpiarSesion` no limpia `resultadoIncierto`** ✅ RESUELTO
   - `limpiarSesion` llama `actualizarResultadoIncierto(false)`, `setAvisoSincronizacion(null)`, `setSesionCargada(-1)`, `setRecargando(false)`, `setGuardandoEstado({ sesion, cantidad: 0 })` y `limpiarAlmacenLocalSesion()`.
   - Verificado: `src/data/useCartera.ts` (líneas ~288-303).

3. **[Alta] `aplicarCargaDesdeNube` y `resolverMigracion` no pasan por la cola `encolar`** ✅ RESUELTO
   - `aplicarCargaDesdeNube` se envuelve en `obtenerEncolar()` en el `useEffect` de carga inicial y en `recargarCartera`. `resolverMigracion` ya usa `obtenerEncolar()`.
   - Verificado: `src/data/useCartera.ts` (líneas ~418-446 y ~483-524).

4. **[Media] Error al crear cartera inicial deja la app en estado usable pero sin `registroRef`** ✅ RESUELTO
   - `repo.crear` fallido deja `setSesionCargada(sin ejecutar)` y muestra aviso; no se habilitan operaciones sin `registroRef` válido.
   - Verificado: `src/data/useCartera.ts` (líneas ~353-392).

5. **[Media] `cerrarSesion` no usa `try/finally`** ✅ RESUELTO
   - `cerrarSesion` envuelve `signOut()` en `try/finally` y `logoutEnCursoRef` bloquea llamadas concurrentes. `versionSesion` sube al cambiar usuario en `registrarUsuario`.
   - Verificado: `src/data/useAuth.ts` (líneas ~186-232) y `src/data/logoutLocal.ts` (try/finally con `enCurso`).

6. **[Media] Conflicto en liquidación automática no reevalúa el estado recién recargado** ✅ RESUELTO
   - En `evaluarMarksPendientes`, cuando `resultado.estado === 'conflicto'`, se borra `ultimosEvaluados[pendiente.simbolo]` para reevalúar con el siguiente mark (incluso el mismo).
   - Verificado: `src/data/liquidacionesAutomaticas.ts` y su test actualizado.

7. **[Media] `operacionesApalancadas` nuevas no reciben `id` único al sincronizar** ✅ RESUELTO
   - `asignarIdsOperacionesNuevas` asigna `id` tanto a `operaciones` como a `operacionesApalancadas`.
   - Verificado: `src/data/sincronizacionCartera.ts` (líneas ~73-98).

8. **[Media] Inconsistencia de `guardando` y `registroRef` en `liquidarPorMark`** ✅ RESUELTO
   - `liquidarPorMark` maneja `RESULTADO_INCIERTO` con `marcarResultadoIncierto()` (pone `registroRef.current = null`, `setSesionCargada(-1)`, `resultadoIncierto = true`) igual que `ejecutarAccion`. Usa `iniciarGuardado`/`finalizarGuardado` por sesión.
   - Verificado: `src/data/useCartera.ts` (líneas ~850-973).

9. **[Baja] `reiniciarAlmacenCartera` guarda el estado inicial y enseguida borra la misma clave** ✅ RESUELTO
   - Guarda estado inicial en `crypto-demo:cartera:v2`, borra solo la clave antigua `crypto-demo:cartera:v1`, **no borra la `v2`**.
   - Verificado: `src/data/almacenCarteraUnificada.ts` (líneas ~510-533).

10. **[Baja] Validaciones defensivas incompletas en el motor** ⚠️ PARCIAL (Fase 1 aplicada, pendiente menor)
    - `TARIFA_TAKER` ahora reutiliza `CONFIG_POR_DEFECTO.takerFeeRate` (sin duplicado).
    - Pendiente: `precioLiquidacion` validar `mmr + taker < 1`; `abrirPosicion` validar `simbolo` no vacío; `valorCartera` validar `saldo >= 0` finito. Quedan como mejoras opcionales de bajo riesgo.
    - **Nota:** **no se detectaron errores en las fórmulas financieras** de PnL, comisiones, precio de liquidación, cierre total/parcial ni costo proporcional Spot frente a las reglas de `AGENTS.md`.

### Mejoras opcionales en esta área
- **[Baja]** Usar `useRef` de bloqueo inmediato en `confirmarCompra`, `confirmarVenta`, `confirmarApertura` y `ejecutarCierre` (`src/ui/PanelSpot.tsx:379`, `src/ui/PanelApalancamiento.tsx:379`) para evitar envíos duplicados por doble clic antes del siguiente render.
- **[Baja]** En `PanelSpot.tsx:297` y `PanelApalancamiento.tsx:359`, ocultar o marcar visualmente la vista previa cuando el precio está desactualizado (> 10 s), ya que hoy usa el último precio aunque el botón sí esté bloqueado.

---

## 2. Seguridad

### Hallazgos

1. **[Crítica] Cualquier usuario autenticado puede modificar su propio saldo, posiciones e historial desde el navegador**
   - **Archivo y línea:** `supabase/schema.sql:14`, `supabase/schema.sql:19-21`, `supabase/schema.sql:23-26`.
   - **Verificación:** Comprobado (a partir del esquema en el repo; falta confirmar si el esquema en producción es idéntico, aunque el comentario dice que es el real).
   - **Qué pasa:** la tabla `public.carteras` otorga `select, insert, update` al rol `authenticated` con RLS basada solo en `auth.uid() = user_id`. Como la clave `VITE_SUPABASE_PUBLISHABLE_KEY` es pública en el cliente (lo cual es normal en Supabase), un usuario con su propia sesión puede abrir la consola del navegador o usar `curl` contra la API REST de Supabase y:
     - crear una cartera inicial con `saldo: 999999999`;
     - aumentar su saldo después de perder;
     - borrar liquidaciones o editar precios de entrada;
     - mandar un `version` arbitrario saltándose el control optimista.
   - **Solución propuesta:**
     - **Opción recomendada (si la app es educativa con ranking/usuarios):** quitar `insert` y `update` directos a `authenticated` (`grant select` únicamente) y crear **funciones RPC en Postgres (`security definer`)** o **Edge Functions** para cada acción (`crear_cartera`, `comprar_spot`, `vender_spot`, `abrir_posicion`, `cerrar_posicion`, `cerrar_parcial`, `reiniciar_cartera`). El servidor valida el precio actual, el saldo, las comisiones y el incremento `version = old.version + 1`.
     - **Opción mínima (si sigue siendo puramente educativa sin ranking ni premios):** dejar documentado que el saldo es manipulable por el propio usuario (solo afecta su propia cartera por RLS), y aun así añadir restricciones `CHECK` en Postgres y un trigger de `version`/`updated_at`.

2. **[Alta] Faltan restricciones `CHECK` y límite de tamaño en `public.carteras`**
   - **Archivo y línea:** `supabase/schema.sql:3-9`.
   - **Verificación:** Comprobado.
   - **Qué pasa:** no hay `CHECK (version >= 1)`, ni `CHECK (jsonb_typeof(estado) = 'object')`, ni límite de tamaño en `estado` (un usuario podría guardar megabytes de JSON basura y saturar almacenamiento/egress del plan gratuito), ni trigger que obligue `updated_at = now()`.
   - **Solución propuesta:** añadir `CHECK (version >= 1)`, `CHECK (jsonb_typeof(estado) = 'object')`, `CHECK (pg_column_size(estado) <= 1048576)` (1 MB como tope inicial razonable mientras exista el blob JSON) y un trigger `BEFORE UPDATE` que valide `NEW.version = OLD.version + 1` y fije `NEW.updated_at = now()`.

3. **[Media] No hay configuración de cabeceras de seguridad (CSP, HSTS, etc.)** ✅ RESUELTO
   - `vercel.json` existe con rewrite SPA (`/index.html`) y cabeceras: `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy` restrictiva, `Strict-Transport-Security`, y `Content-Security-Policy` que permite Binance (REST/WS) y Supabase (HTTPS).
   - Verificado: `vercel.json` en la raíz del repositorio.

4. **[Media] Falta verificación en Supabase Auth de protección contra abusos** ⚠️ PENDIENTE (configuración externa)
   - No se puede verificar desde el repo (dashboard de Supabase no está en el repo). Requerirá activar confirmación de correo, rate limits, URL de redirección al dominio final y SMTP propio. Ver `DOCUMENTACION_DESPLIEGUE.md`. No ejecutar sin autorización del usuario.

5. **[Baja] No se exponen secretos en el repo** ✅ RESUELTO
   - `.env.local` no se sube (`*.local` en `.gitignore`). `.kilo/` está en `.gitignore`. El `.kilo/worktrees/spiky-sceptre/` worktree ya está vacío (eliminado) y `.kilo` está ignorado en Git. `git status` limpio de secretos.

6. **[Baja] Confirmar que no haya `service_role` ni políticas permisivas fuera del repo** ⚠️ PENDIENTE (configuración externa)
   - Revisar en Supabase que el esquema real coincida con `supabase/schema.sql` y que el cliente solo reciba `VITE_SUPABASE_PUBLISHABLE_KEY`. No ejecutar SQL contra producción sin autorización.

---

## 3. Estructura del código

### Hallazgos

1. **[Alta] Vitest ejecuta tests duplicados dentro de `.kilo/worktrees/spiky-sceptre/`** ✅ RESUELTO
   - `vite.config.ts` ya excluye `.kilo/**` en `test.exclude`. `.kilo/worktrees` está vacío (worktree eliminado). `npm test` ejecuta **385 tests / 39 archivos** sin duplicados.
   - Verificado: `vite.config.ts` (línea ~30) y salida de `npm test`.

2. **[Media] Archivos demasiado grandes que mezclan varias responsabilidades** ⚠️ PENDIENTE (refactor interno, bajo riesgo)
   - `useCartera.ts` (984 líneas), `PanelApalancamiento.tsx` (916), `PanelSpot.tsx` (815), `carteraUnificada.ts` (786) siguen grandes. No se ha dividido aún para no tocar reglas de negocio. Prioridad baja; se hará en commits chicos uno por archivo.
   - Pendiente: dividir `useCartera.ts`, `PanelSpot.tsx`, `PanelApalancamiento.tsx` y `carteraUnificada.ts`; quitar historial duplicado de paneles si `Historial.tsx` es el oficial.

3. **[Media] Lógica e interfaz repetida (historial antiguo dentro de paneles)** ⚠️ PENDIENTE
   - `PanelSpot.tsx` y `PanelApalancamiento.tsx` aún mantienen código de renderizado de historial aunque `Operar.tsx` pasa `mostrarHistorial={false}`. Decidir si eliminar el duplicado y actualizar tests.

4. **[Baja] Archivos muertos o restos de la plantilla inicial de Vite** ✅ RESUELTO
   - Borrados: `src/data/useCarteraSpot.ts`, `src/ui/TarjetaPrecio.tsx`, `src/App.css`, `src/assets/vite.svg`, `src/assets/react.svg`, `src/assets/hero.png`. Ninguno tenía importadores en `src/`.
   - Verificado: `npm test`, `npm run build`, `npm run lint` en verde tras el borrado.

5. **[Baja] Buena separación base entre `src/engine/`, `src/data/` y `src/ui/`** ✅ CONFIRMADA
   - `src/engine/*` sin imports de React, `fetch`, `localStorage`, `Date.now()` ni `Math.random()`. Contextos separados: `contextoCartera.ts`, `contextoMercado.ts`, `contextoReloj.ts`, `contextoAuth.ts`.
   - `src/ui/Inicio.tsx` y `src/ui/PanelApalancamiento.tsx` llaman a funciones puras de lectura del motor (cumple `AGENTS.md`).

---

## 4. Base de datos: ¿una sola tabla JSON o tablas normalizadas?

### Situación actual (`supabase/schema.sql`)
Una sola tabla `public.carteras (user_id, estado jsonb, version integer, updated_at timestamptz)`. Todo —saldo, activos Spot, posiciones abiertas, historial Spot y apalancado— vive dentro de un único campo `estado`.

### Decisión aditiva para seguimiento y escenarios hipotéticos
La cartera de seguimiento y los escenarios CFD hipotéticos se guardan en entidades separadas de `public.carteras`: `portafolios_seguimiento` con filas de `activos_seguimiento`, y `escenarios_cfd` para sus entradas y versión del modelo. El script `supabase/portafolios_y_escenarios.sql` añade esas tablas y políticas RLS por `auth.uid()`; no cambia `carteras`, `perfiles` ni sus datos.

Las restricciones de base de datos limitan formas y rangos básicos, pero RLS solo aísla datos por usuario. Quedan pendientes la validación de reglas de negocio y rangos finales en servidor/RPC, la asignación confiable de marcas de tiempo y la decisión de versionado/actualización transaccional. `parametros` guarda entradas y supuestos; los resultados se deben recalcular con la versión de modelo indicada y no tratar como valores autoritativos persistidos. El límite `apalancamiento <= 100` es provisional y debe revisarse con el modelo educativo antes de publicar.

### Comparación

| Criterio | Una tabla con `estado jsonb` (actual) | Tablas separadas (`carteras`, `activos_spot`, `posiciones_abiertas`, `movimientos`) |
| --- | --- | --- |
| **Simplicidad** | Muy alta (1 fila por usuario, 1 consulta para cargar). | Media (4 tablas, índices y RPCs). |
| **Seguridad del saldo** | Difícil sin RPCs que reescriban todo el JSON; fácil de manipular si hay `UPDATE` directo. | Mucho más fácil: cada operación se ejecuta en una transacción SQL/RPC sobre filas concretas. |
| **Liquidaciones con la app cerrada** | Muy incómodo: un cron tiene que bajar, parsear y reescribir el JSON entero de cada usuario con riesgo de conflictos de `version`. | Ideal: un índice sobre `posiciones_abiertas(simbolo, lado, precio_liquidacion)` permite consultar **en milisegundos** solo las posiciones que sí deben liquidarse. |
| **Crecimiento del historial** | Malo a largo plazo: cada compra/venta reescribe todo el historial desde el día 1. A los 1.000+ movimientos cada clic se vuelve pesado y puede chocar con el límite de tamaño. | Excelente: los movimientos son `INSERT` (append-only) y el historial se pagina. |
| **Consultas y estadísticas** | Complicado (hay que recorrer JSON en SQL). | Muy fácil (ranking, volumen, filtros por activo/tipo en servidor). |
| **Conflictos entre dispositivos** | Todo choca contra una sola columna `version`. | Menos colisiones: operar BTC no pisa una liquidación de SOL o la lectura del historial. |
| **Costo de migración** | Nulo hoy. | Bajo/medio ahora (pocos usuarios), alto más adelante. |

### Recomendación
**Para el estado actual del proyecto (multi-activo + sincronización en nube + próxima tarea de liquidaciones con la app cerrada + seguridad de saldo), conviene migrar a tablas normalizadas + RPCs en una etapa planificada**, pero **no de golpe ni antes de corregir los bugs actuales**.

Diseño mínimo sugerido (sin sobre-ingeniería):
- `public.carteras` (mantener): `user_id`, `saldo numeric`, `version integer`, `updated_at timestamptz` (y conservar temporalmente `estado jsonb` durante la transición).
- `public.activos_spot`: `user_id`, `simbolo`, `cantidad numeric`, `costo_total numeric`, PK `(user_id, simbolo)`.
- `public.posiciones_abiertas`: `id text`, `user_id`, `simbolo`, `lado`, `entry_price`, `margin`, `leverage`, `quantity`, `open_fee`, `tipo_orden`, `precio_liquidacion`, `opened_at`, índice en `(simbolo, lado, precio_liquidacion)`.
- `public.movimientos`: `id text`, `user_id`, `categoria` (`spot` | `apalancamiento`), `tipo`, `simbolo`, `datos jsonb`, `created_at timestamptz`, índice en `(user_id, created_at desc)`.

### Cómo migrar sin perder datos (expandir → copiar → cambiar → limpiar)
1. **Expandir:** crear las nuevas tablas y funciones RPC en paralelo, **sin borrar ni modificar** `public.carteras.estado`.
2. **Backfill idempotente:** leer cada fila de `public.carteras` (solo una vez en un script controlado con aprobación explícita) y poblar `activos_spot`, `posiciones_abiertas` y `movimientos` usando `ON CONFLICT DO NOTHING`.
3. **Validar paridad:** ejecutar consultas de solo lectura comparando `saldo`, cantidad de activos, cantidad de posiciones y cantidad de movimientos por usuario entre `estado` y las nuevas tablas.
4. **Cambiar el cliente (con flag):** añadir un segundo repositorio (`repositorioSupabaseNormalizado`) detrás de una variable de entorno (ej. `VITE_MODO_BD=json|normalizado`). Probar primero en staging/preview.
5. **Dual-write corto (opcional) y corte:** una vez validado, cambiar a las tablas nuevas y revocar `insert`/`update` directos en `authenticated`.
6. **Limpiar más adelante:** recién después de varias semanas sin incidentes (y con backup), archivar o eliminar la columna `estado`.

### Cómo volver atrás (rollback)
- Mientras `public.carteras.estado` no se elimine (pasos 1 a 5), volver atrás es inmediato: cambiar el flag `VITE_MODO_BD=json` y desplegar la versión anterior del frontend.
- Si hubo operaciones nuevas durante la prueba en tablas normalizadas, un script inverso de solo reconstrucción puede regenerar `estado` desde `carteras.saldo + activos_spot + posiciones_abiertas + movimientos`.
- Hacer siempre respaldo previo antes del paso de backfill.

---

## 5. Rendimiento, tamaño del build, experiencia en móvil y pruebas que faltan

### Rendimiento ✅ RESUELTO (base estable)
1. **Re-renders por WebSocket/reloj:** `ContextoCartera` ya está separado en `contextoCartera.ts` (cartera/auth), `contextoMercado.ts` (spot/mark), `contextoReloj.ts` (ahora) y `contextoAuth.ts` (auth). Las pantallas consumen solo lo que necesitan.
   - Verificado: `src/data/contexto*.ts`.

2. **`Intl.NumberFormat` en caché:** `src/ui/formato.ts` ya cachea formateadores en `Map` por locale + clave.
   - Verificado: `src/ui/formato.ts` (líneas ~6-22).

3. **Reconexión al volver a `online` / `visible`:** `useConexionWebSocket` ya escucha `online` y `visibilitychange` para resetear `intentos` y reconectar enseguida.
   - Verificado: `src/data/useConexionWebSocket.ts` (líneas ~20-51).

### Tamaño del build ✅ RESUELTO
- `App.tsx` importa `Operar`, `PantallaMercado`, `PantallaCartera`, etc. con `React.lazy` + `Suspense`. `vite.config.ts` configura `codeSplitting` para separar `vendor-charts`, `vendor-react`, `vendor-supabase`.
- Chunk inicial ~67 kB (gzip 19.79 kB), por debajo del aviso de 500 kB.
- Verificado: `src/App.tsx` y salida de `npm run build`.

### Experiencia en móvil
1. **[Media] Barra superior apretada en pantallas de 320px–375px** ⚠️ PENDIENTE (pulido visual opcional)
   - `.demo-badge` ya se oculta en `<= 420px` según observación. Pendiente prueba visual real en 320/360 px.
2. **[Media] Sin rutas por URL ni historial del navegador** ✅ RESUELTO
   - `App.tsx` usa `useRuta()` con enrutamiento por URL; el botón "Atrás" del navegador vuelve a la vista correcta y `vercel.json` tiene el rewrite SPA.
3. **[Baja] Precisión fija de 2 decimales en `GraficoVelas`** ⚠️ PARCIAL
   - `src/data/activos.ts` ya tiene `decimalesPrecio: 2` para los 9 activos. Pendiente usarlo en `GraficoVelas` si se añaden activos más baratos.
4. **[Baja] Sin `ErrorBoundary` en React** ✅ RESUELTO (parcial)
   - `ErrorBoundary` existe en `src/ui/ErrorBoundary.tsx` y envuelve `<App />` en `src/App.tsx`. Pendiente: envolver `GraficoVelas` de forma aislada si se desea recuperación puntual del gráfico.

### Pruebas que faltan
- **Pruebas unitarias/integración faltantes:**
  1. `useCartera` + `useAuth` ante **cambio de usuario tras `RESULTADO_INCIERTO`**, **cierre de sesión con operación en vuelo** y **operaciones sin sesión con Supabase configurado**.
  2. `recargarCartera` ejecutándose **en paralelo** con `comprar`/`abrir`/`liquidarPorMark`.
  3. `ProveedorCartera` cuando `liquidarPorMark` devuelve **`conflicto: true`** (parcial: se probó el borrado de marca en conflicto, falta integración completa).
  4. `PanelSpot` y `PanelApalancamiento` con **doble clic rápido** en botones de confirmar/cerrar.
  5. `useConexionWebSocket` (reconexión al volver a `online` / `visible`, ya implementada; faltan tests dedicados).
  6. `GraficoVelas` (no hay tests de humo/montaje).
  7. **Pruebas end-to-end (E2E) en navegador** (p. ej. Playwright en un entorno de prueba separado): flujo completo de login → comprar → abrir posición → recargar → ver en móvil (360 px) → cerrar sesión. *Nota: añadir Playwright requiere aprobar una dependencia nueva según `AGENTS.md`.*
  8. **Pruebas de RLS/SQL** en un proyecto de staging (nunca contra datos reales): verificar que un usuario no pueda leer ni editar la cartera de otro ni saltarse reglas de servidor cuando existan RPCs.

---

## 6. Liquidaciones con la app cerrada y preparación para publicar en internet

### Liquidaciones con la app cerrada (coordinar con tarea de OpenCode en `TAREAS.md`)

**Situación actual (Comprobado):** las liquidaciones solo corren en `src/ui/ProveedorCartera.tsx` (flujo en vivo). Si el usuario abre un Long 100x y cierra el navegador, la posición no se liquida hasta que vuelva a abrirla (y si el precio rebotó, se salva injustamente). **Pendiente: catch-up al abrir + servidor.**

**Opciones realistas (de más simple a más fiel):**

1. **Opción A — Tarea programada en backend (Supabase Cron / Edge Function cada 1 min)** ⚠️ PENDIENTE (depende Fase 5: tablas normalizadas)
   - Cada minuto consulta el mark price público de Binance USDⓈ-M Futures (`GET https://fapi.binance.com/fapi/v1/premiumIndex`, sin API keys) para los símbolos del catálogo.
   - Busca en la BD solo las posiciones abiertas en zona de liquidación (más rápido con tabla `posiciones_abiertas` normalizada) y las liquida en una transacción.
   - **Limitación educativa:** resolución de ~1 minuto (no captura mechas de 2 segundos entre ejecuciones).

2. **Opción B — Catch-up con velas históricas de mark price al abrir + cron** 🔧 EN PROGRESO (Fase 2 lista, Fase 6 pendiente)
   - `src/data/binance.ts` ya tiene `urlMarkPriceKlines()` y `parsearMarkPriceKlines()` (endpoint `GET /fapi/v1/markPriceKlines`, sin API keys).
   - Falta implementar el catch-up al abrir la app: pedir velas 1m desde la apertura más antigua de las posiciones abiertas, detectar cruce (`low` Long / `high` Short vs `precioLiquidación`), liquidar una vez por posición con `origen: 'automatica'`, idempotencia por `posicion.id`.
   - **Ventaja:** funciona incluso con cron más espaciado y no depende de WebSocket 24/7.

3. **Opción C — Worker 24/7 escuchando el WebSocket de mark price** ❌ DESCARTADA
   - Excesiva para una app educativa en esta etapa (costo, monitoreo, reinicios).

**Recomendación:** combinar **Opción B (catch-up cliente, Fase 6) + Opción A (Edge Function + Cron cada 1 min, depende Fase 5 tablas normalizadas)**.

### Preparación para publicar en internet (Vercel) ✅ RESUELLO (base)
1. **`vercel.json`** con cabeceras de seguridad y rewrite SPA. ✅ Hecho.
2. **Variables de entorno en Vercel:** `VITE_SUPABASE_URL` y `VITE_SUPABASE_PUBLISHABLE_KEY` (nunca `service_role`). ⚠️ Pendiente configurar en panel de Vercel (sin autorización aún).
3. **Configuración de Supabase Auth:** ⚠️ Pendiente (panel externo, sin autorización). Ver `DOCUMENTACION_DESPLIEGUE.md`.
4. **Resiliencia ante fallos:**
   - `ErrorBoundary` en React. ✅ Hecho.
   - `index.html` / aviso de simulador educativo en pie de página. ✅ Hecho.
   - Bloqueos regionales hacia Binance: ⚠️ suposición, mostrar mensaje claro cuando falle.
5. **Monitoreo básico:** ⚠️ Opcional, cuando haya usuarios reales.

---

## Plan por etapas pequeñas (ordenado por prioridad)

Regla del equipo (`AGENTS.md`): **solo un agente edita código a la vez**; **Codex y Kilo no editan**.

### Plan por etapas pequeñas (estado actual tras auditoría coordinada)

#### Etapa 1 — Evitar tests duplicados y limpiar archivo redundante ✅ COMPLETADA
- `.kilo/**` excluido en `vite.config.ts`; `.kilo/worktrees` vacío; `reiniciarAlmacenCartera` corregido (no borra `v2`); archivos muertos borrados (`useCarteraSpot.ts`, `TarjetaPrecio.tsx`, `App.css`, 3 assets Vite).
- `npm test`: 385 tests / 39 archivos; `npm run build` y `npm run lint` en verde.

#### Etapa 2 — Corregir bordes de sesión, sincronización y liquidación local ✅ COMPLETADA
- `SIN_SESION` para operaciones sin usuario; `limpiarSesion` limpia todo; carga/migración pasan por `encolar`; `try/finally` en `cerrarSesion`; IDs únicos en `operacionesApalancadas`; borrado de marca en conflicto para reevalúar.

#### Etapa 3 — Investigación de SMTP, recuperar contraseña y diseño de despliegue ✅ COMPLETADA (documentación)
- `DOCUMENTACION_DESPLIEGUE.md` creada con flujo de `resetPasswordForEmail`, SMTP propio, variables de entorno de Vercel y requisitos de CSP. Sin ejecutar en paneles externos (pende de autorización del usuario).

#### Etapa 4 — Reducir el tamaño del build y mejorar móvil ✅ COMPLETADA
- `React.lazy` + `Suspense`, `codeSplitting` en `vite.config.ts`, `ErrorBoundary`, `.demo-badge` oculto en `<= 420px`, reconexión `online`/`visibilitychange`, `Intl.NumberFormat` en caché.
- Chunk inicial ~67 kB, por debajo de 500 kB.

#### Etapa 5 — Recuperar contraseña y primera publicación en Vercel (preview) ⚠️ PENDIENTE (código + panel externo)
- Agregar flujo "Olvidé mi contraseña" en `useAuth.ts` y `PanelAcceso.tsx`; configurar variables públicas y URLs de redirección en Vercel y Supabase. Requiere autorización del usuario para tocar paneles externos.

#### Etapa 6 — Blindaje rápido del esquema actual en Supabase ⚠️ PENDIENTE (requiere autorización para ejecutar SQL)
- Migración SQL aditiva: `CHECK (version >= 1)`, `CHECK (jsonb_typeof(estado) = 'object')`, `pg_column_size(estado) <= 1048576`, trigger `version = OLD.version + 1` y `updated_at = now()`. Solo con aprobación del usuario y prueba en staging.

#### Etapa 7 — Tablas normalizadas + RPCs en servidor (seguridad del saldo) ⚠️ PENDIENTE (alta, requiere autorización)
- Crear tablas `activos_spot`, `posiciones_abiertas`, `movimientos` y RPCs `security definer`; backfill idempotente; flag `VITE_MODO_BD`; revocar `insert`/`update` directos al completar. Riesgo alto; se mitiga con rollback por flag.

#### Etapa 8 — Liquidaciones con la app cerrada (catch-up cliente + servidor) ⚠️ EN PROGRESO
- Fase 2 lista: `urlMarkPriceKlines` + `parsearMarkPriceKlines` en `binance.ts`.
- Fase 6 pendiente: catch-up al abrir la app (velas 1m, detección de cruce, idempotencia) y Edge Function + Cron (depende Etapa 7).

#### Etapa 9 — Modularizar archivos grandes y separar contextos de React ⚠️ PENDIENTE (bajo riesgo)
- Dividir `useCartera.ts`, `PanelSpot.tsx`, `PanelApalancamiento.tsx` y `carteraUnificada.ts`; quitar historial duplicado de paneles; `React.memo` en `GraficoVelas`.

#### Etapa 10 — Mejoras opcionales de producto y pruebas E2E ⚠️ PENDIENTE (bajo)
- Rutas por URL/hash ya hechas. Filtro detallado en `Historial`, suite E2E opcional en Playwright (requiere aprobación de dependencia).
