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

Fecha del análisis: 2026-12-27  
Commit revisado: `48d6e5d` (`fix: keep session on tab focus`)  
Alcance: revisión completa de solo lectura. No se modificó código, base de datos ni dependencias, y no se hizo commit ni push.

---

## Resumen ejecutivo

La base del proyecto está bien planteada: `src/engine/` es lógica pura y clara, las reglas financieras están bien separadas de la interfaz y `npm test`, `npm run build` y `npm run lint` pasan.

**Resultados verificados en esta revisión:**
- `npm test`: **46 archivos / 583 tests en verde** (en realidad hay 23 archivos en `src/`; Vitest también está ejecutando la copia dentro de `.kilo/worktrees/spiky-sceptre/`).
- `npm run build`: **OK** (`dist/assets/index-CBhtEhse.js` **696.43 kB** / gzip **203.07 kB**; `dist/assets/index-BkRK22pV.css` **36.54 kB** / gzip **7.31 kB**; aviso de Vite por chunk mayor a 500 kB).
- `npm run lint`: **0 warnings y 0 errors** (70 archivos).

**Los 3 problemas más importantes:**
1. **Seguridad de datos y saldos:** hoy cualquier usuario autenticado puede editar su propio `saldo`, sus `posiciones` y su historial desde el navegador (`supabase/schema.sql`), porque no hay validación en servidor ni RPCs.
2. **Liquidaciones con la app cerrada:** solo se evalúan dentro del navegador (`ProveedorCartera.tsx`). Si el usuario cierra la pestaña, sus posiciones nunca se liquidan hasta que vuelva a abrirla.
3. **Sincronización y sesión con varios bordes sueltos:** errores de sesión/carga no serializados (`useCartera.ts`), `resultadoIncierto` que puede arrastrarse al siguiente usuario y operaciones sin sesión cuando Supabase está configurado que mutan solo en memoria y **no liquidan**.

**Conclusión sobre reescritura:** **no conviene reescribir el proyecto**. El motor (`src/engine/`) y la estructura visual ya sirven. Lo recomendable es aplicar mejoras pequeñas y ordenadas, empezando por corregir bordes de sesión/sincronización y tests duplicados, luego blindar Supabase y finalmente dividir archivos grandes y reducir el bundle.

---

## Leyenda de gravedad y verificación

- **Gravedad:** `Crítica` (riesgo de integridad/seguridad real o dinero/estado corrupto), `Alta` (fallo importante de comportamiento o mantenimiento), `Media` (problema real pero acotado o con impacto moderado), `Baja` (mejora menor o de limpieza).
- **Verificación:** `Comprobado` (leído directamente en código o salida de comando) vs. `Suposición` (inferencia que requiere prueba extra o entorno real).

---

## 1. Errores en cálculos, saldos, liquidaciones, sesión y sincronización

### Errores encontrados

1. **[Alta] Operaciones sin sesión cuando Supabase está configurado mutan en memoria y nunca liquidan**
   - **Archivo y línea:** `src/data/useCartera.ts:599-614` y `src/data/useCartera.ts:887-889`.
   - **Verificación:** Comprobado.
   - **Qué pasa:** cuando `remotoConfigurado` es `true` y `usuarioId` es `null`, `ejecutarAccion` permite comprar, vender y abrir posiciones apalancadas en memoria (sin guardarlas en ningún lado; al recargar se pierden). En cambio, `liquidarPorMark` devuelve `{ liquidadas: [], guardado: true, conflicto: false }`, así que una posición apalancada abierta sin sesión **nunca se liquida automáticamente**.
   - **Solución propuesta:** definir un solo comportamiento claro: o bloquear las operaciones cuando `remotoConfigurado && !usuarioId` devolviendo `'SIN_SESION'` (más seguro y consistente con el mensaje del banner), o permitir un modo demo temporal que también ejecute `liquidarConMarkPrice` en memoria y avise dentro del formulario que no se guarda.

2. **[Alta] `limpiarSesion` no limpia `resultadoIncierto` y puede arrastrar el bloqueo/error al siguiente usuario**
   - **Archivo y línea:** `src/data/useCartera.ts:273-285`.
   - **Verificación:** Comprobado.
   - **Qué pasa:** al cerrar sesión, `limpiarSesion` no llama a `actualizarResultadoIncierto(false)` y solo borra `avisoSincronizacion` si `!resultadoInciertoRef.current`. Si el usuario A tuvo un error `RESULTADO_INCIERTO` y luego inicia sesión el usuario B en el mismo navegador, B arranca con `resultadoIncierto = true`, ve `cargandoCartera = true` y ve el aviso del usuario A mientras carga (o permanentemente si su carga falla).
   - **Solución propuesta:** en `limpiarSesion`, resetear siempre `resultadoIncierto` a `false` y limpiar `avisoSincronizacion`.

3. **[Alta] `aplicarCargaDesdeNube` y `resolverMigracion` no pasan por la cola `encolar`**
   - **Archivo y línea:** `src/data/useCartera.ts:287-380`, `src/data/useCartera.ts:441-492` y `src/data/useCartera.ts:505-525`.
   - **Verificación:** Comprobado.
   - **Qué pasa:** si el usuario pulsa "Reintentar" (`recargarCartera`) mientras hay una compra/venta o una liquidación en vuelo, ambas corren en paralelo. La recarga puede pisar `registroRef.current` con una versión más vieja o interferir con el guardado en curso.
   - **Solución propuesta:** encolar `aplicarCargaDesdeNube` y `resolverMigracion` usando `obtenerEncolar()` igual que `ejecutarAccion` y `liquidarPorMark`.

4. **[Media] Error al crear cartera inicial deja la app en estado usable pero sin `registroRef`**
   - **Archivo y línea:** `src/data/useCartera.ts:378-379`.
   - **Verificación:** Comprobado.
   - **Qué pasa:** si `repo.cargar(uid)` devuelve `null` y luego `repo.crear(...)` falla por red o error inesperado, se deja `registroRef.current = null`, se muestra un aviso y aun así se ejecuta `setSesionCargada(sesion)`. Con eso `cargandoCartera` pasa a `false`, los formularios parecen habilitados y cualquier operación falla con `CARGANDO_CARTERA`.
   - **Solución propuesta:** no marcar `sesionCargada = sesion` (o mantener un estado `errorCarga = true` explícito) cuando no haya un `registroRef` válido cargado.

5. **[Media] `cerrarSesion` no usa `try/finally` y `PanelAcceso` limpia memoria antes de invalidar `versionSesion`**
   - **Archivo y línea:** `src/data/useAuth.ts:155-171` y `src/ui/PanelAcceso.tsx:36-39`.
   - **Verificación:** Comprobado.
   - **Qué pasa:** `cerrarSesion` llama `registrarUsuario(null)` y `limpiarAlmacenLocalSesion()` solo después de `await cliente.auth.signOut()`. Si `signOut()` lanza una excepción inesperada (sin devolver `{ error }`), el usuario queda activo. Además, `PanelAcceso` llama `limpiarSesion()` antes de que `versionSesion` se incremente, dejando una breve ventana mientras `signOut()` está en vuelo en la que una operación remota podría terminar y escribir de nuevo en `estadoRef`.
   - **Solución propuesta:** envolver `signOut()` en `try/finally` y subir la versión de sesión al iniciar el cierre (antes del `await`).

6. **[Media] Conflicto en liquidación automática no reevalúa el estado recién recargado con el mismo mark**
   - **Archivo y línea:** `src/ui/ProveedorCartera.tsx:52-67`.
   - **Verificación:** Comprobado.
   - **Qué pasa:** cuando `liquidarPorMark` devuelve `conflicto: true`, `ultimosEvaluados.current[pendiente.simbolo]` no se borra. El estado remoto recién cargado no se reevalúa contra ese mismo mark hasta que llegue otro precio (normalmente ~1 s después, salvo que el stream se corte).
   - **Solución propuesta:** borrar `ultimosEvaluados.current[pendiente.simbolo]` también cuando `resultado.conflicto` sea `true` (o reevaluar una vez tras recargar).

7. **[Media] `operacionesApalancadas` nuevas no reciben `id` único al sincronizar**
   - **Archivo y línea:** `src/data/sincronizacionCartera.ts:74-92` y `src/data/sincronizacionCartera.ts:242-268`.
   - **Verificación:** Comprobado.
   - **Qué pasa:** `asignarIdsOperacionesNuevas` solo asigna `id` a `operaciones` (Spot). Para `operacionesApalancadas`, `identidadOperacion` usa `${tipo}:${timestamp}:${posicion.id}`. Es bastante sólido, pero si ocurrieran dos cierres parciales en el mismo milisegundo (poco probable, pero posible en tests o automatización), colisionarían.
   - **Solución propuesta:** asignar `id` único también a los elementos nuevos de `operacionesApalancadas`.

8. **[Media] Inconsistencia de `guardando` y `registroRef` en `liquidarPorMark`**
   - **Archivo y línea:** `src/data/useCartera.ts:843-847` y `src/data/useCartera.ts:581-586`.
   - **Verificación:** Comprobado.
   - **Qué pasa:** ante `RESULTADO_INCIERTO`, `ejecutarAccion` pone `registroRef.current = null` y `setSesionCargada(-1)`, pero `liquidarPorMark` deja ambos intactos. Además, `liquidarPorMark` no incrementa `guardandoEstado`, así que el usuario puede ver el botón libre mientras una liquidación está guardando (la cola `encolar` evita la carrera, pero la UI no refleja que está ocupado).
   - **Solución propuesta:** unificar el manejo de `RESULTADO_INCIERTO` en una sola función auxiliar usada por `ejecutarAccion` y `liquidarPorMark`, y evaluar si conviene mostrar indicador de guardado también en liquidación.

9. **[Baja] `reiniciarAlmacenCartera` guarda el estado inicial y enseguida borra la misma clave**
   - **Archivo y línea:** `src/data/almacenCarteraUnificada.ts:501-533`.
   - **Verificación:** Comprobado.
   - **Qué pasa:** primero escribe `crearEstadoCarteraInicial()` en `crypto-demo:cartera:v2`, borra `v1`, y luego borra `crypto-demo:cartera:v2`. El resultado final al recargar es el mismo (estado inicial), pero el comentario dice "La cartera nueva contiene el estado inicial", contradiciendo la línea anterior.
   - **Solución propuesta:** decidir si se quiere dejar el estado inicial guardado o borrar la clave, y eliminar el paso redundante junto con el comentario confuso.

10. **[Baja] Validaciones defensivas incompletas en el motor (`src/engine/`)**
    - **Archivo y línea:** `src/engine/motor.ts:52-103`, `src/engine/motor.ts:113-129`, `src/engine/cartera.ts:25-79`, `src/engine/cartera.ts:81-156`, `src/engine/cartera.ts:158-203`.
    - **Verificación:** Comprobado.
    - **Qué pasa:**
      - `precioLiquidacion` divide por `1 - (mmr + taker)` sin comprobar que `mmr + taker < 1` (con `CONFIG_POR_DEFECTO` es `0.0055`, así que hoy no falla; solo fallaría si se pasa una configuración inválida).
      - `abrirPosicion` y `comprarActivo` no validan `simbolo` no vacío.
      - `venderActivo` y `valorCartera` no comprueban `Number.isFinite(cartera.saldo) && cartera.saldo >= 0`.
      - `TARIFA_TAKER = 0.0005` en `src/engine/cartera.ts:11` repite el valor de `CONFIG_POR_DEFECTO.takerFeeRate` (`src/engine/motor.ts:15`).
    - **Nota:** **no se detectaron errores en las fórmulas financieras** de PnL, comisiones, precio de liquidación, cierre total/parcial ni costo proporcional Spot frente a las reglas de `AGENTS.md`.
    - **Solución propuesta:** añadir validaciones defensivas opcionales si se habilita configuración dinámica, y reutilizar una constante compartida para la tarifa taker.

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

3. **[Media] No hay configuración de cabeceras de seguridad (CSP, HSTS, etc.)**
   - **Archivo y línea:** raíz del proyecto (no existe `vercel.json`) e `index.html:1-13`.
   - **Verificación:** Comprobado.
   - **Qué pasa:** al publicar en Vercel sin cabeceras, faltarán `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy` y una `Content-Security-Policy` ajustada a Binance (REST/WS) y Supabase (HTTPS).
   - **Solución propuesta:** crear `vercel.json` con cabeceras de seguridad (probándolas primero en preview para no bloquear los WebSockets de Binance ni Supabase).

4. **[Media] Falta verificación en Supabase Auth de protección contra abusos**
   - **Archivo y línea:** `src/data/useAuth.ts:131-153` y configuración del panel de Supabase (no está en el repo).
   - **Verificación:** Suposición (la configuración real del dashboard de Supabase no es visible desde el repo).
   - **Qué pasa:** si no hay confirmación de correo, límite de registros ni SMTP propio, el envío de correos del plan gratuito de Supabase tiene límites muy bajos y pueden crearse cuentas masivas. Esto coincide con la tarea de `TAREAS.md` (*Correo SMTP y recuperar contraseña — Kilo investiga*).
   - **Solución propuesta:** confirmar en el dashboard de Supabase: confirmación de correo activa, rate limits, URL de redirección exacta al dominio final y SMTP propio antes de abrir el registro al público.

5. **[Baja] No se exponen secretos en el repo**
   - **Archivo y línea:** `.env.example:1-5`, `.gitignore:13` (`*.local`).
   - **Verificación:** Comprobado (no se leyó `.env.local` para respetar la regla del equipo).
   - **Nota:** `.kilo/worktrees/spiky-sceptre/` contiene una copia local de `.env.local`. Verificar que `.kilo/` siga ignorado en Git (hoy `git status` está limpio).

6. **[Baja] Confirmar que no haya `service_role` ni políticas permisivas fuera del repo**
   - **Verificación:** Suposición. No se consultó la base de datos remota. Antes de publicar, revisar en Supabase que el esquema real coincida con `supabase/schema.sql` y que el cliente solo reciba `VITE_SUPABASE_PUBLISHABLE_KEY`.

---

## 3. Estructura del código

### Hallazgos

1. **[Alta] Vitest ejecuta tests duplicados dentro de `.kilo/worktrees/spiky-sceptre/`**
   - **Archivo y línea:** `vite.config.ts:1-7` (sin sección `test.exclude`).
   - **Verificación:** Comprobado en la salida de `npm test`: **46 archivos / 583 tests** (cada test corrió dos veces, con versiones distintas en el worktree antiguo).
   - **Riesgo:** falsos verdes o falsos rojos por código viejo en el worktree y el doble de tiempo de pruebas.
   - **Solución propuesta:** añadir `test: { exclude: ['**/node_modules/**', '**/dist/**', '**/.kilo/**'] }` (o `configDefaults.exclude` más `.kilo/**`) en `vite.config.ts`. Si el worktree ya no se necesita, eliminarlo aparte con aprobación.

2. **[Media] Archivos demasiado grandes que mezclan varias responsabilidades**
   - **Archivos y líneas comprobadas:**
     - `src/data/useCartera.ts` (**984 líneas**): mezcla estado React, cola remota, carga inicial, migración local→nube, errores, liquidación y acciones Spot/apalancadas.
     - `src/ui/PanelApalancamiento.tsx` (**916 líneas**): mezcla formulario de apertura, lista de posiciones abiertas, cierres totales/parciales e historial completo.
     - `src/ui/PanelSpot.tsx` (**815 líneas**): mezcla formulario de compra, formulario de venta, conversión de unidades e historial completo.
     - `src/ui/PanelCartera.css` (**~920 líneas**) y `src/ui/Aplicacion.css` (**699 líneas**): estilos compartidos y específicos mezclados.
     - `src/data/carteraUnificada.ts` (**786 líneas**): mezcla tipos, operaciones de cartera, liquidación, valoración y distribución.
   - **Verificación:** Comprobado.
   - **Solución propuesta:** dividir gradualmente (sin reescribir):
     - En `PanelSpot.tsx` y `PanelApalancamiento.tsx`: extraer primero el historial duplicado (o quitarlo si ya vive en `Historial.tsx`), luego separar subcomponentes (`FormularioCompra`, `FormularioVenta`, `ListaPosiciones`, `FormularioApertura`).
     - En `useCartera.ts`: separar los hooks o helpers de carga/migración remota del adaptador de acciones Spot/apalancadas.
     - En `carteraUnificada.ts`: separar `valoracionCartera.ts` (valoración y distribución) de las operaciones.

3. **[Media] Lógica e interfaz repetida (historial antiguo dentro de paneles)**
   - **Archivo y línea:** `src/ui/PanelSpot.tsx:140-189` y `src/ui/PanelApalancamiento.tsx:76-297` frente a `src/ui/Historial.tsx:1-166`.
   - **Verificación:** Comprobado. `Operar.tsx:170` y `Operar.tsx:184` pasan `mostrarHistorial={false}`, pero ambos paneles siguen manteniendo todo el código de renderizado de historial para tests o compatibilidad antigua.
   - **Solución propuesta:** si el historial oficial es la pantalla `Historial.tsx`, decidir si conservar esa prop solo en un componente aparte o eliminar el historial duplicado de los paneles y actualizar sus tests.

4. **[Baja] Archivos muertos o restos de la plantilla inicial de Vite**
   - **Archivos:** `src/ui/PanelCartera.tsx` (solo usado por `src/ui/PanelCartera.test.tsx`), `src/ui/TarjetaPrecio.tsx`, `src/data/useCarteraSpot.ts`, `src/App.css`, `src/assets/hero.png`, `src/assets/react.svg`, `src/assets/vite.svg`.
   - **Verificación:** Comprobado mediante búsqueda de referencias en `src/`.
   - **Solución propuesta:** revisar uno por uno y borrar los que ya no tengan uso para reducir ruido y confusión al equipo de agentes.

5. **[Baja] Buena separación base entre `src/engine/`, `src/data/` y `src/ui/`**
   - **Verificación:** Comprobado en `src/engine/*` (sin imports de React, `fetch`, `localStorage`, `Date.now()` ni `Math.random()`).
   - **Detalle menor:** `src/ui/Inicio.tsx:3` y `src/ui/PanelApalancamiento.tsx:5-6` llaman directamente a funciones puras de lectura del motor (`calcularPnL`, `precioLiquidacion`). Eso cumple `AGENTS.md` ("llaman al motor"), aunque `PanelApalancamiento.tsx` repite `posicion.margin * posicion.leverage` en línea 742 y `PanelSpot.tsx` / `PanelApalancamiento.tsx` llaman `Date.now()` en los manejadores de submit (correcto fuera de `src/engine/`).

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

### Rendimiento
1. **[Media] Toda la app se re-renderiza cada segundo y en cada mensaje WebSocket**
   - **Archivo y línea:** `src/ui/ProveedorCartera.tsx:36` y `src/ui/ProveedorCartera.tsx:81-84`; `src/data/contextoCartera.ts:6-11`.
   - **Verificación:** Comprobado.
   - **Qué pasa:** `ContextoCartera` junta en un único objeto `cartera`, `auth`, `spot`, `mark` y `ahora` (que cambia cada 1 s). En vivo, `spot` + `mark` de 4 activos + el reloj generan fácilmente varios re-renders completos por segundo de toda la pantalla activa, incluido `GraficoVelas` (aunque no use `ahora` ni `spot`), `Historial` y `PanelAcceso`.
   - **Solución propuesta:** separar `ContextoCartera` en al menos dos contextos: uno de **cartera/auth** (cambia poco) y otro de **mercado/reloj** (`spot`, `mark`, `ahora`), y envolver `GraficoVelas` con `React.memo`.

2. **[Baja] `formatearCantidadActivo` crea un `new Intl.NumberFormat` en cada llamada**
   - **Archivo y línea:** `src/ui/formato.ts:65-72`.
   - **Verificación:** Comprobado.
   - **Solución propuesta:** cachear los formateadores en un `Map<number, Intl.NumberFormat>` por cantidad de decimales (el resto de `formato.ts` ya lo hace así).

3. **[Baja] Reconexión lenta al volver a la pestaña en móvil**
   - **Archivo y línea:** `src/data/useConexionWebSocket.ts:66-70`.
   - **Verificación:** Comprobado (comportamiento en iOS/Android real es suposición basada en cómo suspenden sockets en segundo plano).
   - **Qué pasa:** el backoff exponencial llega a 15 s y no escucha eventos `online` ni `visibilitychange`.
   - **Solución propuesta:** escuchar `online` y `visibilitychange` (cuando vuelve a `visible`) para resetear `intentos` y reconectar enseguida si el socket no está abierto.

### Tamaño del build
1. **[Alta] Bundle JS único de 696.43 kB (gzip 203.07 kB), por encima del aviso de 500 kB de Vite**
   - **Archivo y línea:** `src/App.tsx:1-13`, `src/ui/Operar.tsx:8`, `vite.config.ts:1-7` y salida comprobada de `npm run build` (`dist/assets/index-CBhtEhse.js` **696.43 kB**).
   - **Verificación:** Total **comprobado**; el desglose exacto por librería (`lightweight-charts`, `@supabase/supabase-js`, `react`) es **suposición** pendiente de medir con un analizador de bundle.
   - **Qué pasa:** `App.tsx` importa `Operar` de forma estática, y `Operar` importa `GraficoVelas` (`lightweight-charts`). Así, alguien que abre `Inicio` o `Mercados` descarga el código de gráficos aunque nunca entre a `Operar`.
   - **Solución propuesta:**
     1. Cargar `Operar` (o al menos `GraficoVelas`) e `Historial` / `PantallaMercado` con `React.lazy` + `Suspense`.
     2. Configurar `build.rolldownOptions.output.codeSplitting` (Vite 8 usa Rolldown) para separar `react`, `supabase` y `lightweight-charts` en chunks cacheados por separado.
     3. Medir el peso exacto de cada chunk después del cambio.

### Experiencia en móvil
1. **[Media] Barra superior apretada en pantallas de 320px–375px**
   - **Archivo y línea:** `src/ui/Aplicacion.css:611-614` y `src/ui/Acceso.css:256-267`.
   - **Verificación:** Comprobado en CSS (desborde visual exacto en teléfono real es suposición, hay que probar en 320 px y 360 px).
   - **Qué pasa:** en `<= 760px` se oculta `.app-navigation` y `.auth-user__email`, pero `.demo-badge` ("Paper trading") sigue visible junto con la marca y el botón "Iniciar sesión" / "Cerrar sesión".
   - **Solución propuesta:** en `<= 420px` ocultar `.demo-badge` en la barra superior (o moverlo al pie/encabezado de pantalla) para dar aire al botón de sesión.

2. **[Media] Sin rutas por URL ni historial del navegador**
   - **Archivo y línea:** `src/App.tsx:25-26`.
   - **Verificación:** Comprobado.
   - **Qué pasa:** cambiar de pestaña solo usa `useState<Pantalla>`. En móvil, el botón "Atrás" del navegador cierra la app en lugar de volver a `Inicio`, y recargar la página siempre devuelve a `Inicio`.
   - **Solución propuesta:** sincronizar la pantalla y el símbolo seleccionado con el hash (`#operar/ETHUSDT`) o con `history.pushState` (si se usa `pushState`, añadir rewrite SPA en `vercel.json`).

3. **[Baja] Precisión fija de 2 decimales en `GraficoVelas`**
   - **Archivo y línea:** `src/ui/GraficoVelas.tsx:188-193`.
   - **Verificación:** Comprobado. Hoy BTC/ETH/SOL/BNB valen más de 1 USDT, así que funciona, pero si en el futuro se añaden activos más baratos hará falta definir `decimalesPrecio` en `src/data/activos.ts`.

4. **[Baja] Sin `ErrorBoundary` en React**
   - **Archivo y línea:** `src/main.tsx:1-10` y `src/App.tsx:24-68`.
   - **Verificación:** Comprobado. Si falla un render inesperado (p. ej. un gráfico o un dato corrupto), la app queda en blanco.
   - **Solución propuesta:** envolver `<App />` (y idealmente `GraficoVelas`) en un `ErrorBoundary` sencillo con botón "Recargar".

### Pruebas que faltan
- **Pruebas unitarias/integración faltantes (Comprobado revisando la lista de archivos `*.test.*`):**
  1. `useCartera` + `useAuth` ante **cambio de usuario tras `RESULTADO_INCIERTO`**, **cierre de sesión con operación en vuelo** y **operaciones sin sesión con Supabase configurado**.
  2. `recargarCartera` ejecutándose **en paralelo** con `comprar`/`abrir`/`liquidarPorMark`.
  3. `ProveedorCartera` cuando `liquidarPorMark` devuelve **`conflicto: true`**.
  4. `PanelSpot` y `PanelApalancamiento` con **doble clic rápido** en botones de confirmar/cerrar.
  5. `useConexionWebSocket` (reconexión al volver a `online` / `visible`, una vez se implemente).
  6. `GraficoVelas` (no hay tests de humo/montaje).
  7. **Pruebas end-to-end (E2E) en navegador** (p. ej. Playwright en un entorno de prueba separado): flujo completo de login → comprar → abrir posición → recargar → ver en móvil (360 px) → cerrar sesión. *Nota: añadir Playwright requiere aprobar una dependencia nueva según `AGENTS.md`.*
  8. **Pruebas de RLS/SQL** en un proyecto de staging (nunca contra datos reales): verificar que un usuario no pueda leer ni editar la cartera de otro ni saltarse reglas de servidor cuando existan RPCs.

---

## 6. Liquidaciones con la app cerrada y preparación para publicar en internet

### Liquidaciones con la app cerrada (coordinar con tarea de OpenCode en `TAREAS.md`)

**Situación actual (Comprobado):** las liquidaciones solo corren en `src/ui/ProveedorCartera.tsx:42-77`. Si el usuario abre un Long 100x y cierra el navegador, la posición no se liquida aunque el precio se desplome; recién se liquida si el mark sigue en zona de liquidación cuando vuelva a abrirla (y si el precio rebotó antes de que vuelva, se salva injustamente).

**Opciones realistas (de más simple a más fiel):**

1. **Opción A — Tarea programada en backend (Supabase Cron / Edge Function cada 1 min)**
   - Cada minuto consulta el mark price público de Binance USDⓈ-M Futures (`GET https://fapi.binance.com/fapi/v1/premiumIndex`, sin API keys) para los 4 símbolos del catálogo.
   - Busca en la BD solo las posiciones abiertas en zona de liquidación (mucho más rápido y seguro con la tabla `posiciones_abiertas` normalizada) y las liquida en una transacción usando las mismas reglas del motor.
   - **Limitación educativa:** resolución de ~1 minuto (no captura mechas de 2 segundos entre ejecuciones).

2. **Opción B — Catch-up con velas históricas de mark price al abrir + cron**
   - Si además se quiere detectar si el mark tocó el precio de liquidación *entre* ejecuciones del cron o mientras la app estuvo cerrada, se puede consultar `GET /fapi/v1/markPriceKlines` (velas de mark price de 1m) desde `ultimo_chequeo` hasta ahora y liquidar si el `low` (Long) o `high` (Short) cruzó `precioLiquidacion`.
   - **Ventaja:** funciona incluso con un cron más espaciado y no depende de tener un servidor WebSocket prendido 24/7.
   - **Desventaja:** requiere manejar bien zona de liquidación exacta (recordar que la regla real usa `quantity * markPrice * (mmr + taker)`).

3. **Opción C — Worker 24/7 escuchando el WebSocket de mark price**
   - Fiel al segundo, pero introduce infraestructura permanente (costo, monitoreo, reinicios). **Excesivo para una app educativa en esta etapa.**

**Recomendación:** combinar **tablas normalizadas + RPC `liquidar_posicion` + Opción A (Edge Function + Cron cada 1 min)**. Si luego quieren detectar mechas mientras el servidor estuvo dormido o entre minutos, sumar `markPriceKlines` (Opción B).

*Nota importante:* si las liquidaciones ocurren en el servidor, también debe guardarse el `timestamp` y el `precioMark` que la dispararon, y mantener el motor de referencia idéntico (documentar y testear la fórmula con los mismos casos de `src/engine/motor.test.ts`).

### Preparación para publicar en internet (Vercel)

Checklist comprobado que hoy falta o requiere confirmación:
1. **`vercel.json`** con cabeceras de seguridad (`X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, CSP probada con Binance y Supabase) y rewrites si se agrega enrutamiento por URL.
2. **Variables de entorno en Vercel:** configurar `VITE_SUPABASE_URL` y `VITE_SUPABASE_PUBLISHABLE_KEY` (nunca `service_role`).
3. **Configuración de Supabase Auth:**
   - `Site URL` y `Redirect URLs` apuntando al dominio real de Vercel (y previews si se usan).
   - SMTP propio configurado (evita el límite de correos por hora del SMTP de prueba de Supabase).
   - Recuperación de contraseña implementada en la UI (`PanelAcceso.tsx` + `useAuth.ts`).
4. **Resiliencia ante fallos:**
   - `ErrorBoundary` en React.
   - Verificar que `index.html` tenga meta description y aviso claro de que es un simulador educativo (no dinero real).
   - Revisar si el dominio final o región tiene bloqueos hacia Binance (algunos países/redes bloquean `api.binance.com` o `fstream.binance.com`; mostrar mensaje claro cuando falle). *(Suposición: depende de dónde estén los usuarios.)*
5. **Monitoreo básico (opcional al principio):** logs de Edge Functions en Supabase y, cuando haya usuarios reales, decidir si vale la pena añadir monitoreo de errores del cliente.

---

## Plan por etapas pequeñas (ordenado por prioridad)

Regla del equipo (`AGENTS.md`): **solo un agente edita código a la vez**; **Codex y Kilo no editan**.

### Etapa 1 — Evitar tests duplicados y limpiar archivo redundante
- **Qué hacer:** excluir `.kilo/**` en `vite.config.ts` (`test.exclude`); corregir `reiniciarAlmacenCartera` (`src/data/almacenCarteraUnificada.ts`); confirmar qué archivos muertos (`App.css`, `TarjetaPrecio.tsx`, `useCarteraSpot.ts`, assets plantilla) se borran.
- **Beneficio:** `npm test` vuelve a correr solo los 23 archivos reales (~la mitad de tiempo y sin falsos resultados por el worktree antiguo) y el repo queda más limpio.
- **Riesgo:** muy bajo.
- **Cómo probarla:** `npm test` debe reportar ~23 archivos (no 46); `npm run build` y `npm run lint` en verde.
- **Agente recomendado:** OpenCode (edita) + Codex (revisa diff y `git status` sin editar).

### Etapa 2 — Corregir bordes de sesión, sincronización y liquidación local
- **Qué hacer:**
  - En `useCartera.ts`: limpiar `resultadoIncierto` y `avisoSincronizacion` en `limpiarSesion`; pasar `aplicarCargaDesdeNube` y `resolverMigracion` por `encolar`; no marcar `sesionCargada` si `repo.crear` falla; unificar manejo de `RESULTADO_INCIERTO` entre `ejecutarAccion` y `liquidarPorMark`; definir bloqueo `'SIN_SESION'` (o liquidación en memoria) cuando `remotoConfigurado && !usuarioId`.
  - En `useAuth.ts` y `PanelAcceso.tsx`: `try/finally` en `cerrarSesion` y subir `versionSesion` antes de esperar `signOut()`.
  - En `ProveedorCartera.tsx`: reevaluar mark tras `conflicto: true`.
  - En `sincronizacionCartera.ts`: asignar `id` único a `operacionesApalancadas` nuevas.
- **Beneficio:** elimina condiciones de carrera, bloqueos arrastrados entre usuarios y posiciones sin liquidar.
- **Riesgo:** medio (toca el flujo crítico de sincronización).
- **Cómo probarla:** añadir tests para cada caso en `sincronizacionCartera.test.ts` y `useCartera`; probar manualmente login → operar → logout → login con otro usuario; correr `npm test`, `npm run build` y `npm run lint`.
- **Agente recomendado:** OpenCode (edita) + Codex (auditoría de sesión y sincronización, alineado con `TAREAS.md`).

### Etapa 3 — Investigación de SMTP, recuperar contraseña y diseño de despliegue
- **Qué hacer:** documentar proveedor SMTP recomendado para Supabase, flujo de `resetPasswordForEmail` y actualización de contraseña, y requisitos de `vercel.json` (cabeceras CSP compatibles con Binance y Supabase).
- **Beneficio:** destraba la publicación real sin tocar código ni exponer credenciales.
- **Riesgo:** ninguno (solo investigación y documentación).
- **Cómo probarla:** checklist revisada por el usuario antes de configurar Supabase y Vercel.
- **Agente recomendado:** Kilo (investiga, alineado con `TAREAS.md`).

### Etapa 4 — Reducir el tamaño del build y mejorar móvil
- **Qué hacer:**
  - `React.lazy` + `Suspense` para `Operar` (aisla `lightweight-charts`) y pantallas secundarias; configurar `codeSplitting` en `vite.config.ts`.
  - Añadir `ErrorBoundary` sencillo.
  - Ocultar `.demo-badge` en `<= 420px` para mejorar la barra superior en móvil.
  - Reconexión inmediata al evento `online` / `visibilitychange` en `useConexionWebSocket.ts`.
  - Cachear `Intl.NumberFormat` en `src/ui/formato.ts`.
- **Beneficio:** desaparece el aviso de chunk > 500 kB, carga inicial más rápida y mejor experiencia en teléfonos.
- **Riesgo:** bajo.
- **Cómo probarla:** `npm run build` mostrando chunks separados y principales < 500 kB; probar en navegador con vista de 320 px, 360 px y escritorio; `npm test` y `npm run lint` en verde.
- **Agente recomendado:** OpenCode (edita) + revisión visual manual del usuario en móvil.

### Etapa 5 — Recuperar contraseña y primera publicación en Vercel (preview)
- **Qué hacer:** agregar flujo "Olvidé mi contraseña" en `useAuth.ts` y `PanelAcceso.tsx`; añadir `vercel.json` con cabeceras de seguridad; configurar variables públicas y URLs de redirección en Vercel y Supabase.
- **Beneficio:** app usable por personas reales desde cualquier dispositivo, con recuperación de acceso.
- **Riesgo:** medio (depende de configuración externa de SMTP/Auth y CSP).
- **Cómo probarla:** en entorno preview de Vercel, verificar registro → confirmación → login → recuperación de contraseña → conexión a Binance (Spot, Mark y velas) sin errores CSP en consola.
- **Agente recomendado:** OpenCode (código) + usuario (configuración en paneles de Vercel/Supabase) + Kilo/Codex (verificación).

### Etapa 6 — Blindaje rápido del esquema actual en Supabase (mientras se diseña v2)
- **Qué hacer:** redactar una migración SQL aditiva (solo con aprobación del usuario antes de ejecutarla en Supabase): `CHECK (version >= 1)`, `CHECK (jsonb_typeof(estado) = 'object')`, límite de tamaño `pg_column_size(estado) <= 1048576` y trigger de `version = OLD.version + 1` y `updated_at = now()`.
- **Beneficio:** evita corrupción accidental de `version`, crecimiento infinito por abuso y errores de reloj del cliente, sin romper el cliente actual.
- **Riesgo:** bajo (si se prueba antes en staging).
- **Cómo probarla:** en staging, comprobar que las operaciones normales siguen guardando y que un `UPDATE` con `version` repetida o `estado` inválido es rechazado.
- **Agente recomendado:** OpenCode (prepara SQL) + Codex (revisa SQL sin ejecutar) + usuario (aprueba y ejecuta en Supabase).

### Etapa 7 — Tablas normalizadas + RPCs en servidor (seguridad del saldo)
- **Qué hacer:** crear tablas `activos_spot`, `posiciones_abiertas`, `movimientos` y RPCs `security definer` para cada operación, más backfill idempotente y flag `VITE_MODO_BD` para migrar con rollback instantáneo (ver Sección 4). Revocar `insert`/`update` directos a `authenticated` al completar la transición.
- **Beneficio:** cierra el fallo crítico de manipulación de saldo desde el navegador y deja la base lista para liquidaciones con la app cerrada y paginación del historial.
- **Riesgo:** alto (cambio de arquitectura de persistencia); se mitiga manteniendo `estado jsonb` intacto y usando el flag de rollback.
- **Cómo probarla:** tests de paridad entre el motor TS y las funciones SQL/RPC con los mismos casos de `src/engine/motor.test.ts` y `src/engine/cartera.test.ts`; pruebas RLS en staging (usuario A no puede tocar datos de usuario B, ni alterar su propio saldo sin RPC).
- **Agente recomendado:** OpenCode (implementa) + Codex (auditoría de seguridad y paridad) + usuario (aprueba SQL y corte).

### Etapa 8 — Liquidaciones con la app cerrada (Edge Function + Cron)
- **Qué hacer:** implementar Edge Function que cada 1 minuto obtenga el mark price público de Binance (`fapi/v1/premiumIndex`), consulte en `posiciones_abiertas` las posiciones en zona de liquidación y llame a la RPC `liquidar_posicion` en transacción. Evaluar después sumar chequeo con `markPriceKlines` si se desea detectar mechas entre minutos.
- **Beneficio:** la simulación es justa y realista aunque el usuario cierre la pestaña o el teléfono.
- **Riesgo:** medio (depende de disponibilidad de Binance desde los servidores de Supabase y de evitar doble liquidación).
- **Cómo probarla:** en staging, abrir una posición cercana al precio de liquidación, cerrar la app y confirmar que el cron la liquida una sola vez con `origen = 'automatica'` y los mismos números del motor.
- **Agente recomendado:** OpenCode (implementa, alineado con `TAREAS.md`) + Codex (revisa idempotencia y fórmulas).

### Etapa 9 — Modularizar archivos grandes y separar contextos de React
- **Qué hacer:** dividir `useCartera.ts`, `PanelSpot.tsx`, `PanelApalancamiento.tsx` y `carteraUnificada.ts` en módulos más chicos; quitar el historial duplicado de los paneles (o aislarlo); separar `ContextoCartera` en contexto de sesión/cartera y contexto de precios/reloj; añadir `React.memo` a `GraficoVelas`.
- **Beneficio:** menor consumo de CPU en móvil y cambios futuros mucho más fáciles y seguros para agentes.
- **Riesgo:** bajo/medio (refactor interno sin cambiar reglas de negocio).
- **Cómo probarla:** todos los tests existentes en verde, build y lint OK, y verificar que las pantallas respondan igual y con menos re-renders.
- **Agente recomendado:** OpenCode (edita en PRs/commits chicos, uno por archivo) + Codex (revisión).

### Etapa 10 — Mejoras opcionales de producto y pruebas E2E
- **Qué hacer:** rutas por URL/hash (para botón "Atrás" en móvil y recarga en la misma vista), filtro detallado en `Historial` (compra, venta, apertura, cierre, liquidación), `decimalesPrecio` por activo en el catálogo, y (si el usuario aprueba añadir dependencia) suite E2E mínima en Playwright.
- **Beneficio:** experiencia más pulida y mayor confianza antes de cada publicación.
- **Riesgo:** bajo.
- **Cómo probarla:** navegación por hash, historial con todos los tipos de movimiento y suite E2E pasando en CI o local.
- **Agente recomendado:** OpenCode (con aprobación previa antes de añadir Playwright).
