# EyesFX: plan de evolución hacia simulación, proyección y análisis financiero

**Fecha de análisis:** 29/12/2026  
**Rama revisada:** `docs/plan-upgrade`, commit `c760b82`  
**Referencia:** `main` y `origin/main` apuntan al mismo commit `c760b82`; esta rama no tiene commits propios.

Este es un documento de planificación, no una implementación. No se modificaron el código, los archivos de dependencias, SQL ni la configuración de despliegue, y no se hizo commit ni push. Para ejecutar las comprobaciones se instalaron localmente las versiones fijadas por `package-lock.json`. Su propósito es ordenar el producto sin convertirlo en asesor financiero, bróker, custodio ni sistema de recomendaciones. **EyesFX no recomienda qué comprar o vender y no promete ganancias.**

Existe un [`PLAN_UPGRADE.md`](../PLAN_UPGRADE.md) anterior en la raíz, fechado el 27/12/2026 y basado en el commit `48d6e5d`. Se conserva intacto. Este documento es el plan propuesto para la siguiente etapa del producto y no debe confundirse con aquel diagnóstico histórico.

---

## Resumen ejecutivo

EyesFX ya no es solo un paper trading: es una aplicación educativa con saldo ficticio, precios públicos de Binance, cartera de seguimiento declarada y un escenario financiero hipotético de un solo activo. Tiene una base útil: motores deterministas para Spot y margen aislado, pruebas unitarias, rutas por URL, internacionalización español/portugués y separación razonable entre datos, interfaz y parte del cálculo.

Lo que falta es una capa analítica confiable. Hoy no existen métricas de serie temporal, simulación de compras periódicas, escenarios multi-activo, Monte Carlo, tamaño de posición, análisis de caída máxima ni backtesting. Tampoco existe una conexión de solo lectura a una cartera externa ni una integración con wallets u órdenes reales.

La prioridad recomendada es:

1. **Análisis:** construir primero motores puros, versionados y con tests; la IA no calcula, solo explica resultados ya calculados.
2. **Portafolio de solo lectura:** después, observar direcciones públicas o cuentas externas sin pedir llaves privadas, sin firmar transacciones y sin mover fondos.
3. **Wallet sin custodia u órdenes mediante un tercero autorizado:** solo como etapa separada, con revisión legal y de seguridad previa. No debe mezclarse con el simulador ni iniciarse por inercia.

Las tres primeras tareas propuestas son pequeñas y verificables: métricas de camino y caída máxima, simulador de compras periódicas y cargador histórico paginado de velas Spot. Están detalladas en la sección 5.

---

## 1. Contraste de `AGENTS.md` con el código y el historial de Git

`AGENTS.md` fue actualizado por última vez en `b2add73` (`docs: update AGENTS.md`). Desde entonces hay **10 commits** en `main`, incluidos `d714b4f` (aviso de demo centralizado), `b23a707` (Cómo funciona), `8e9535c` (selector de idioma accesible), `ee0ac1d` (cartera de seguimiento y escenarios CFD) y `c760b82` (sincronización de catálogo y precios con Binance). El documento quedó, por tanto, por detrás del producto.

### 1.1 Desactualizaciones comprobadas

| Tema | Lo que dice `AGENTS.md` | Estado comprobado en código e historial | Veredicto |
| --- | --- | --- | --- |
| Fecha y estado | Estado al 28/12/2026 | `main` ya tiene commits del 29/12/2026; el último cambio de `AGENTS.md` es anterior a 10 commits | Desactualizado |
| Catálogo | BTC, ETH, SOL y BNB contra USDT | Hay 9 activos: BTC, ETH, SOL, BNB, ADA, DOT, DOGE, POL y PAXG, todos contra USDT y marcados como apalancables; verificado en vivo | Desactualizado |
| Pantallas principales | Inicio, Mercados, Operar e Historial | La navegación es Mercados, Operar, Cartera y Herramientas. Cartera tiene Resumen, Seguimiento y Actividad. `/inicio` y `/historial` redirigen. Existen Información, Privacidad y Términos | Desactualizado |
| Cartera de seguimiento y escenarios | No aparecen | `ee0ac1d` añadió cartera declarada, escenarios CFD hipotéticos de un activo, tablas nuevas y RLS. Están integrados en Cartera y Herramientas | No documentado |
| Pendientes de interfaz | Selector de idioma más cuidado, Cómo funciona y aviso de demo centralizado | Los tres cambios están en commits posteriores y las pantallas existen. El aviso de demo está centralizado en el pie de la aplicación | Ya resuelto; la lista está obsoleta |
| Tamaño del build | «El build supera 500 kB» | `npm run build` termina sin ese aviso; el mayor chunk verificado es `vendor-supabase` con 218,68 kB (gzip 56,64 kB). Hay carga diferida y división de vendors | Obsoleto |
| Referencias SQL | `schema.sql` y `perfiles.sql` | Existe además [`supabase/portafolios_y_escenarios.sql`](../supabase/portafolios_y_escenarios.sql), con `portafolios_seguimiento`, `activos_seguimiento` y `escenarios_cfd` | Incompleto |
| Validación del saldo en servidor | Pendiente: el usuario puede editar su propia cartera | Sigue siendo cierto: [`supabase/schema.sql`](../supabase/schema.sql) concede `insert` y `update` a `authenticated` con RLS por `auth.uid()`. RLS aísla usuarios, pero no valida el negocio | Vigente |
| Liquidaciones con la app cerrada | Pendiente, según [`PLAN_LIQUIDACIONES.md`](../PLAN_LIQUIDACIONES.md) | No hay un flujo de recuperación histórica al abrir; la evaluación automática sigue en vivo desde el cliente | Vigente |
| Recuperar contraseña y SMTP | Pendiente | No se encontró un flujo `resetPasswordForEmail` en el código. La configuración SMTP real de Supabase no es verificable desde el repositorio | Vigente / no verificable fuera del repo |
| Más mercados | Pendiente: metales, energía, acciones, divisas | Se añadieron criptoactivos y PAXG (oro tokenizado). No hay acciones, divisas, energía ni metales físicos directos; PAXG no es oro físico sin riesgo de emisor | Parcialmente resuelto |
| Arquitectura del motor | `src/engine/` es lógica financiera pura; la interfaz no calcula dinero | La pureza de `src/engine/` se mantiene. Sin embargo, la valoración nueva de seguimiento está en [`src/data/portafolioSeguimiento.ts`](../src/data/portafolioSeguimiento.ts) y parte de la valoración unificada en [`src/data/carteraUnificada.ts`](../src/data/carteraUnificada.ts); las pantallas llaman a esas funciones de datos | Parcialmente desactualizado |
| Contexto de cartera | `ProveedorCartera` es dueño de precios, cartera, reloj y liquidaciones; las pantallas consumen `useCarteraApp` | El proveedor sigue coordinando todo, pero ahora hay contextos separados de autenticación, mercado y reloj. Resumen y Actividad usan `useCarteraApp`; Mercado, Operar y Herramientas usan además `useMercadoApp`/`useAhora` | Parcialmente desactualizado |
| Nombres de hooks | `usePreciosActivos` mantiene los precios de cuatro activos | El hook existe en [`src/data/usePreciosEnVivo.ts`](../src/data/usePreciosEnVivo.ts), pero recorre los 9 símbolos del catálogo | Nombre vigente; «cuatro» obsoleto |
| Operar sin sesión | «Sin sesión se ven precios y gráficos, pero no se puede operar» | En modo remoto hay guardas `SIN_SESION`; en modo local explícito de desarrollo se puede operar sin Supabase. La afirmación es correcta para el modo publicado, no para desarrollo | Correcto con matiz |
| Script de guardado | `guardar.ps1` prueba, compila, lint, confirma y publica; además, `git push` solo con aprobación | El script actual también ejecuta `node scripts/verificar-simbolos.mjs` y luego hace `git add .`, commit y `git push` sin una aprobación explícita dentro del script | Inconsistente y riesgoso como proceso |

### 1.2 El arreglo de precios y símbolos de `main`

El arreglo está en `c760b82`, que es el mismo commit de `main`, `origin/main` y esta rama. No se rehízo ni se modificó.

**Comprobado el 29/12/2026:**

- [`scripts/verificar-simbolos.mjs`](../scripts/verificar-simbolos.mjs) confirmó 9 símbolos Spot y 9 de futuros en estado `TRADING`.
- Una prueba de 12 segundos contra los streams combinados recibió tickers Spot y `markPriceUpdate` para los 9 símbolos (9/9 en cada stream).
- `npm test` no arrancó en este entorno por un `spawn EPERM` del sandbox al crear procesos hijo de Vitest; ejecutando la misma suite con `npx vitest run --pool=threads --maxWorkers=1` pasaron **39 archivos y 378 tests**. Es una restricción de este entorno, no un fallo de aserciones del proyecto.
- `npm run build` pasó. `npm run lint` terminó con **0 errores y 1 warning** en `src/data/operacionesCartera.ts:11` (`no-redundant-type-constituents`).

**No encontré un error funcional en el arreglo de precios y símbolos.** Sí hay observaciones que conviene registrar sin rehacerlo:

1. La verificación de símbolos se ejecuta en `guardar.ps1`, pero no forma parte de `npm test` ni de un CI obligatorio. Un push hecho por otra vía o un cambio de listado entre releases no se detecta automáticamente.
2. `parsearPrecioSpotActivo` valida símbolo y precio, pero no exige que el evento sea `24hrTicker`; el parser de mark price sí exige `markPriceUpdate`. Los streams actuales solo envían tickers, así que hoy no produce un fallo conocido, pero es una validación débil si el parser se reutiliza.
3. `decimalesCantidad` es una precisión de presentación y simulación, no un lote mínimo de exchange. Por ejemplo, DOGE figura con 4 decimales en el catálogo y Binance Spot informa un paso de 1 en el `LOT_SIZE` consultado. No es un error del simulador, pero no debe usarse como filtro de órdenes reales ni como tamaño de lote en un backtest de ejecución.
4. PAXG se presenta como «Oro tokenizado (PAXG)» y se agrupa bajo «Materias primas». Es un token respaldado por oro custodiado por Paxos, no una tenencia física personal; conviene mantener explícitos el riesgo de emisor, custodia y redención en textos educativos.
5. Quedan títulos de tests que dicen «cuatro activos» aunque el catálogo ya tiene nueve; es cosmético.

No se detectaron errores en las fórmulas de precio Spot, mark price, PnL o liquidación dentro de este arreglo. Las fórmulas de margen aislado siguen siendo las de `src/engine/motor.ts`.

---

## 2. Diagnóstico del producto y de la arquitectura actual

### 2.1 Producto

EyesFX se posiciona como herramienta educativa de simulación y análisis. El saldo, las posiciones y el historial son ficticios; las cotizaciones son públicas de Binance. No hay depósito, retiro, órdenes reales, claves de exchange ni custodia.

Funciones presentes hoy:

- **Mercados:** precios Spot, cambio de 24 horas y mark price de 9 activos; gráficos de velas con 1m, 15m, 1h y 1d; búsqueda y filtros por categoría.
- **Operar:** compra y venta Spot simulada y posiciones apalancadas simuladas con margen aislado, comisiones, liquidación automática durante la sesión y cierre total o parcial. Requiere sesión en el modo remoto.
- **Cartera:** valor total simulado, saldo, distribución, posiciones abiertas y actividad filtrable. La sección Seguimiento guarda una cartera declarada por el usuario.
- **Herramientas:** un escenario hipotético de un activo con precio de salida, margen, apalancamiento, horizonte y costos declarados. Se calcula una proyección lineal; el usuario puede guardarla si inicia sesión. El escenario no usa el saldo y no ejecuta operaciones.
- **Cuenta:** registro con nombre, apellido, contacto, fecha de nacimiento declarada, confirmación de contraseña y perfil; inicio y cierre de sesión con Supabase; textos en español y portugués de Brasil.
- **Rutas e información:** navegación por URL, páginas Cómo funciona, Privacidad y Términos; carga diferida de pantallas; manejo de errores de render.

La cartera de seguimiento actual es **declarativa**: el usuario escribe cantidades, costo promedio y fuente; EyesFX no verifica titularidad. Los escenarios CFD actuales tampoco son predicciones ni productos negociables: el propio motor permite resultados con capital final negativo y la interfaz lo advierte. Esto es aceptable como simplificación educativa si se etiqueta y no se presenta como una posición real.

### 2.2 Arquitectura actual

| Capa | Responsabilidad actual | Fortaleza | Deuda relevante para este plan |
| --- | --- | --- | --- |
| `src/engine/` | Spot, margen aislado y proyección CFD de un activo | Funciones puras, sin React, red, almacenamiento, reloj ni `Math.random`; resultados de éxito o error; tests con `toBeCloseTo` | No existe una capa de series, riesgo, DCA, Monte Carlo ni backtest. Algunas valoraciones nuevas quedaron fuera de `engine` |
| `src/data/` | Precios WebSocket/REST, frescura, cartera local y remota, sincronización, autenticación, seguimiento y repositorios | Reintentos, validación de sesión, migración de cartera, pruebas de red con dobles | Contiene lógica financiera pura de valoración; el saldo de la cartera de simulación no es autoritativo en servidor; el histórico de velas es solo una carga de 500 velas para el gráfico |
| `src/ui/` | Pantallas, formularios, gráficos, contextos, internacionalización | Formularios educativos, avisos de demo, carga diferida, rutas | Las pantallas dependen de funciones de valoración de `data`; falta una presentación de incertidumbre y riesgos, no solo de resultados puntuales |
| Supabase | Auth, perfiles, cartera, seguimiento y escenarios | RLS por usuario, versionado optimista en la cartera, tablas de seguimiento con restricciones | RLS no valida reglas de negocio; las tablas `carteras` siguen siendo editables por su dueño; el esquema real de producción no se puede verificar desde el repo |
| Vercel | Publicación automática desde `main` | Flujo simple | No hay `vercel.json` en el repo y no se verificaron cabeceras de seguridad desplegadas, variables de entorno ni configuración SMTP |

El proveedor de aplicación compone autenticación, mercado, reloj y cartera privada. La separación en contextos es una mejora real: las pantallas de mercado no necesitan el contexto de cartera. Sin embargo, [`PanelCarteraSeguimiento.tsx`](../src/ui/PanelCarteraSeguimiento.tsx) y [`ResumenCartera.tsx`](../src/ui/ResumenCartera.tsx) llaman a valoraciones que están en `data`, no en `engine`. Para un producto de análisis esto importa: si las métricas no viven en el motor puro, se duplican reglas y se vuelve difícil probar que la simulación, la proyección y el backtest usan la misma convención.

En la valoración actual de posiciones, `valorarCarteraUnificada` usa `max(0, margen + PnL)` para el valor de una posición, mientras que el motor liquida antes con la condición de margen de mantenimiento y taker. Para mostrar un patrimonio de referencia puede ser una aproximación aceptable, pero **no debe usarse como sustituto de la liquidación en escenarios ni en riesgo**. Esa es una razón adicional para centralizar la valoración en el motor antes de añadir Monte Carlo o backtesting.

### 2.3 Límites de datos y de seguridad que condicionan el diseño

- **Histórico:** [`useVelas.ts`](../src/data/useVelas.ts) descarga 500 velas para el gráfico, sin paginación ni almacenamiento histórico. No sirve como fuente de un backtest serio. Binance permite hasta 1000 velas por petición en Spot y hasta 1500 en mark price de futuros USDⓈ-M; para rangos largos hay que paginar y validar.
- **Datos de futuros:** para liquidaciones se debe usar mark price. El backtest de productos apalancados necesita mark price histórico y tasas de financiación; usar solo el último precio Spot sería incorrecto.
- **Frescura:** la app considera vigente un precio si la conexión está conectada y no supera 10 segundos, por símbolo. Los cálculos de escenarios con precio actual deben recibir esa misma noción de vigencia y no inventar un precio cuando falta.
- **Seguridad del saldo:** el saldo de la cartera de simulación se guarda en un JSON editable por el usuario autenticado. Para análisis educativo es tolerable si se comunica; para ranking, certificados o cualquier señal con apariencia de autoridad, no. La validación debe hacerse en servidor con RPC o Edge Functions antes de dar valor autoritativo a ese saldo.
- **Privacidad:** vincular una dirección pública a una cuenta convierte datos públicos de blockchain en datos asociados a una persona identificable. Bajo LGPD puede ser tratamiento de datos personales; hay que informar finalidad, base legal, conservación, destinatarios y forma de eliminar la asociación. La cadena no permite borrar la transacción original.
- **Secretos:** el navegador solo debe recibir la publishable key de Supabase. Si en el futuro se consultan proveedores con API key o cuentas de solo lectura, la llave debe quedar en servidor, nunca en `VITE_*`, `localStorage` ni en el repositorio. Consultar la guía de secretos de Supabase y OWASP.

### 2.4 Contrato de cálculo y papel de la IA

Para que los resultados sean auditables y no meramente ilustrativos:

1. **Todo cálculo vive en el motor puro** (`src/engine/analitica/` para lo nuevo), recibe entradas explícitas y no usa red, React, almacenamiento, `Date.now()` ni `Math.random()`.
2. **La aleatoriedad es inyectada:** una semilla entera forma parte de la entrada y del resultado reproducible. La misma entrada, versión de modelo, datos y semilla deben producir el mismo resultado.
3. **Sin redondeos intermedios.** Se redondea solo al formatear. Los tests usan tolerancias con `toBeCloseTo` y fijan unidades, moneda y convención de signos.
4. **Versión de modelo explícita.** Se guardan entradas, versión, semilla y una referencia/manifiesto de datos; los resultados se recalculan. Es el patrón que ya usa la tabla `escenarios_cfd`: guardar insumos, no resultados como verdad.
5. **La IA no calcula ni recomienda.** En la primera versión, las explicaciones pueden ser plantillas deterministas sobre un resultado estructurado. Si más adelante se usa un modelo de lenguaje, solo debe explicar un resultado ya calculado y congelado, sin inventar cifras, sin elegir parámetros y sin formular recomendaciones de compra o venta. Debe recibir únicamente los datos necesarios y respetar la política de privacidad.
6. **Separación de datos:** la capa de datos descarga, valida y normaliza; el motor calcula; la interfaz muestra y advierte. Los tests de los motores no dependen de Internet.

Estructura propuesta, no creada en esta revisión:

```text
src/engine/analitica/
  tipos.ts
  metricas.ts          series de retornos, volatilidad, drawdown
  dca.ts               compras periódicas
  escenarios.ts        shocks deterministas de cartera
  tamanoPosicion.ts    riesgo fijo, volatilidad y Kelly educativo
  ruido.ts             PRNG sembrado y reproducible
  montecarlo.ts        paths, cuantiles, incertidumbre de simulación
  backtest.ts          ejecución evento a evento y métricas
src/data/historial/
  binance.ts           descarga paginada y validada
  normalizador.ts      alineación temporal y manifiesto de datos
  cache.ts             idealmente servidor, no en el navegador
```

La IA no debe ser una dependencia de cálculo ni un requisito para que el usuario entienda un resultado. La explicación debe incluir siempre: supuestos, datos usados, límites, horizonte, moneda, versión del modelo y frase de no recomendación.

---

## 3. Evaluación de capacidades

### Convenciones y escala de esfuerzo

- Moneda base de los ejemplos: USDT. Para cripto se usa calendario de 365 días si los datos son diarios; debe quedar configurado y documentado.
- Los retornos simples son `R_t = P_t / P_{t-1} - 1`; los logarítmicos, `r_t = ln(P_t / P_{t-1})`. No se mezclan sin indicarlo.
- El precio debe estar vigente con la misma regla de la app (conexión y antigüedad máxima de 10 s) o el resultado debe devolver una ausencia explícita, no un valor parcial.
- **Esfuerzo:** S ≈ hasta 1 día de desarrollo y tests; M ≈ 2–4 días; L ≈ 1–2 semanas o más. Son estimaciones de producto/ingeniería, no compromisos de plazo; no incluyen revisión legal, auditoría de seguridad ni disponibilidad de datos de terceros.

### 3.1 Escenarios

**Estado actual.** [`proyectarEscenarioCfd`](../src/engine/proyeccionCfd.ts) calcula un resultado condicional de un activo con dos precios, dirección Long/Short, margen, apalancamiento, comisiones de apertura y cierre y financiación simple. No incluye liquidación, spread, financiación variable, cambios de garantía, impuestos ni protección de saldo negativo. La interfaz lo etiqueta como hipotético y el test confirma que el capital final puede ser negativo.

**Fórmula actual (un activo):**

```text
N0 = M * L
q = N0 / P0
N1 = q * P1
G = q * (P1 - P0)        si Long
G = q * (P0 - P1)        si Short
C_ap = N0 * c_ap
C_ci = N1 * c_ci
F = N0 * f_d * (h / 24)
PnL_neto = G - C_ap - C_ci - F
V_final = M + PnL_neto
```

Donde `M` es margen, `L` apalancamiento, `P0` precio de referencia, `P1` precio de salida hipotético, `c_ap` y `c_ci` tasas de comisión, `f_d` tasa simple diaria de financiación y `h` horas.

**Ampliación propuesta: escenario de cartera.** Aplicar un vector de shocks `s_i` a los precios de referencia vigentes y recalcular con los motores existentes:

```text
P_i^1 = P_i^0 * (1 + s_i)

Para activos Spot o cartera de seguimiento:
V_spot(s) = suma_i(q_i * P_i^1)

Para una posición apalancada j:
si se cumple la condición de liquidación con P_j^1:
  valor_j = 0                 (pérdida total del margen, según el motor)
si no se liquida:
  valor_j = max(0, m_j + PnL_j(P_j^1) - q_j * P_j^1 * c_cierre)
  [o m_j + PnL_j si se muestra solo valor de mercado antes de cerrar]

V(s) = saldo_libre + V_spot(s) + suma_j(valor_j)
```

La condición de liquidación debe ser la de [`src/engine/motor.ts`](../src/engine/motor.ts):  
`m + PnL <= q * mark * (maintenanceMarginRate + takerFeeRate)`.

**Supuestos.** Shock instantáneo y simultáneo; precios de referencia vigentes; shocks definidos por el usuario o por una tabla educativa predefinida; sin flujos nuevos; sin spread ni slippage salvo que se agreguen como costos explícitos; sin cambios de tasa de financiación dentro del horizonte; para apalancados, el mark price es el precio de liquidación. Un escenario no es una probabilidad ni una predicción.

**Datos.** Saldo y posiciones ficticias actuales, cartera de seguimiento declarada, precios Spot y mark vigentes, configuración del motor. No requiere histórico para la primera versión.

**Límites.** No modela trayectoria, correlaciones ni comportamiento intradía; un shock que dispara liquidación se aproxima con el precio final; el resultado depende de los supuestos elegidos; el escenario actual de un activo no debe presentarse como una cartera completa. El escenario de cartera debe mostrar por separado valor de mercado y valor neto si se cerrara, para no mezclar dos definiciones.

**Esfuerzo.** S para el escenario de un activo ya existente; **M** para escenario multi-activo con valoración centralizada y pruebas de liquidación. Depende de mover la valoración pura a `engine`.

### 3.2 Monte Carlo

**Estado actual.** No existe. No hay generador sembrado ni módulo de simulación de caminos.

**Fórmula propuesta.** Modelo base: bootstrap de bloques sobre retornos logarítmicos históricos, alineados por fecha entre activos.

```text
r_t,i = ln(P_t,i / P_{t-1,i})

Para cada camino m:
  muestrear bloques contiguos de longitud L con reemplazo
  (bloques circulares o no solapados; se elige y documenta uno)
  conservando juntas las filas de todos los activos

P_t,i^(m) = P_0,i * exp( suma_{u=1..t} r_u,i^(m) )

Cartera de pesos fijos w_i, rebalanceada en cada paso, sin costos en v1:
V_{t+1}^(m) = V_t^(m) * suma_i( w_i * exp(r_{t+1,i}^(m)) )

Alternativa: mantener unidades (buy-and-hold) y no rebalancear;
no mezclar ambas convenciones en el mismo resultado.
```

El bootstrap de bloques busca conservar dependencia temporal y, al muestrear filas completas, la dependencia contemporánea entre activos. Para una sola posición se puede usar una versión más simple, pero el contrato de datos debe ser el mismo. Una alternativa paramétrica (por ejemplo, Student-t) puede evaluarse después; añade supuestos y calibración que no conviene mezclar con la primera versión.

**Salidas.** Cuantiles de `V_T` o del retorno (por ejemplo 5 %, 50 %, 95 %), probabilidad simulada de pérdida, distribución de caída máxima, intervalos de incertidumbre de Monte Carlo. Para una probabilidad simulada `p`, el error estándar aproximado es `sqrt(p * (1 - p) / N)`; para cuantiles, usar lotes o réplicas y reportar la incertidumbre. No presentar el percentil 5 como «pérdida máxima posible».

**Supuestos.** Los bloques históricos son representativos del futuro; pesos fijos; granularidad diaria; sin costos salvo que se añadan; sin cambios de régimen; sin flujos externos. Si se introduce apalancamiento, hay que usar mark price intradía y modelar liquidaciones; una simulación con velas diarias no debe llevar apalancamiento alto.

**Datos.** Series diarias de cierres ajustadas al mismo calendario UTC, con fechas y huecos documentados; catálogo actual (sesgo de supervivencia); longitud suficiente para el bloque y el horizonte; no usar 500 velas del gráfico como si fueran un histórico largo. La evidencia empírica muestra colas pesadas y agrupamiento de volatilidad, por lo que un modelo normal i.i.d. no debe ser la opción por defecto.

**Aleatoriedad y rendimiento.** PRNG propio en código puro, sembrado y probado; no usar `Math.random()`. Guardar semilla, número de caminos, longitud de bloque y versión del modelo. Para 10 000 caminos × 365 días × 9 activos, evitar guardar todos los paths en memoria: calcular cuantiles/métricas en streaming y, en el navegador, ejecutar en un Web Worker.

**Límites.** Es un modelo, no una predicción; el histórico no contiene el futuro; el bootstrap no crea regímenes nuevos; la incertidumbre estadística con muestras cortas es alta; no sustituye pruebas de estrés deterministas; los resultados pueden ser malinterpretados como probabilidades de éxito.

**Esfuerzo.** **M–L**: M para un activo sin apalancamiento y con datos ya cargados; L para multi-activo, métricas de caída, worker y presentación cuidadosa. Requiere métricas, datos históricos, PRNG y pruebas de reproducibilidad.

Fuentes metodológicas: Cont (2001), Künsch (1989), Politis y Romano (1994), Glasserman (2004).

### 3.3 Tamaño de posición

**Estado actual.** El usuario introduce margen y apalancamiento; no hay calculadora de riesgo por operación, de volatilidad objetivo ni de Kelly. El motor ya define margen inicial, comisiones y precio de liquidación.

**Fórmulas educativas propuestas:**

1. **Riesgo fijo por operación con stop:** para Long, `d = P0 - S`; para Short, `d = S - P0`. El stop debe estar en el lado correcto del precio y antes de la liquidación (`S > P_liq` en Long; `S < P_liq` en Short). Si el presupuesto de pérdida en la entrada es `E * r`, se puede despejar una cantidad aproximada que ya incluya costos:

```text
q = (E * r) / [ d + P0 * c_ap + S * c_ci + P0 * f_d * (h / 24) ]
N = q * P0
margen = N / L
```

`c_ap` puede ser maker o taker según la orden, `c_ci` la tasa de cierre prevista y `f_d` la financiación diaria estimada. La apertura y la financiación se calculan sobre el notional de entrada; la comisión de cierre sobre el notional de salida. Validar que `margen + comisión de apertura` quepa en el saldo disponible. Si el stop está más allá del precio de liquidación, el riesgo real no es el presupuesto: la posición se liquida antes. Las pérdidas por huecos y slippage pueden superar la pérdida planificada.

2. **Volatilidad objetivo:** con volatilidad histórica anualizada `sigma_i = desv(r_i) * sqrt(365)`, un tamaño educativo sería `w_i = w_i_base * sigma_objetivo / sigma_i`, con tope por activo, sin superar el apalancamiento máximo y el efectivo disponible; si se normaliza, hacerlo explícito. Para una sola posición: `N = E * sigma_objetivo / sigma_i`, limitado por `E * L_max`. Esta regla cambia la exposición según la volatilidad estimada; no garantiza mejores resultados y puede aumentar pérdidas si la estimación es mala.

3. **Kelly, solo como tema educativo opcional:** para una apuesta binaria con probabilidad `p` de ganar y pago neto `b`, `f* = (b*p - (1-p)) / b = p - (1-p)/b`. Para retornos continuos aproximados con exceso de media `mu` y varianza `sigma^2`, `f* = mu / sigma^2`. En cartera, `f* = Sigma^{-1} * (mu - r_f * 1)`. No debe usarse como recomendación ni con estimaciones inestables de media y covarianza; si se muestra, usar fracción de Kelly y advertir que sobreestimar la ventaja lleva a sobreapalancamiento.

**Supuestos.** Stop ejecutable en `S`; comisiones y financiación constantes; sin cambios de margen ni aportes; para volatilidad objetivo, estacionariedad aproximada y ventana histórica declarada; para Kelly, distribución y parámetros conocidos (en la práctica no lo son).

**Datos.** Precio de entrada vigente, stop y objetivo definidos por el usuario, presupuesto de riesgo, apalancamiento máximo, configuración de comisiones, financiación estimada y, para volatilidad, historial de retornos. No requiere datos de order book en la primera versión.

**Límites.** El stop no garantiza precio; hay huecos, mechas, liquidación forzada y slippage. El modelo de margen aislado es simplificado. Mayor apalancamiento no equivale a mejor tamaño: reduce la distancia a la liquidación. La volatilidad pasada no predice la futura. La regla de Kelly amplifica errores de estimación. Nada de esto es asesoría personalizada.

**Esfuerzo.** **S–M** para riesgo fijo usando el motor existente; **M** para volatilidad objetivo multi-activo; Kelly opcional añade UI, explicaciones y pruebas de énfasis educativo. No debe incluirse una acción «aplicar y operar» dentro del alcance de análisis.

Fuentes: Kelly (1956), MacLean, Thorp y Ziemba (2011), Moreira y Muir (2017); advertencias de riesgo de margen de SEC Investor.gov.

### 3.4 Riesgo y caída máxima

**Estado actual.** La interfaz muestra PnL no realizado, distribución y valor total; no calcula volatilidad, drawdown, VaR/CVaR ni concentración. En la valoración actual, una posición se acota a `max(0, margen + PnL)`; como se indicó, eso no reemplaza la condición de liquidación del motor.

**Fórmulas:**

```text
Riqueza (sin flujos externos):
V_0, V_1, ..., V_T

Pico corrido:
M_t = max(V_0, ..., V_t)

Caída en t:
D_t = (M_t - V_t) / M_t          si M_t > 0

Caída máxima:
MDD = max_t D_t

Tiempo de recuperación:
primer t posterior al valle con V_t >= pico anterior
```

Si hay aportes o retiros, la caída debe calcularse sobre una **NAV unitizada**, no sobre el saldo bruto: antes de cada flujo `t`, `U_t` son las unidades en circulación y `NAV_t = V_t / U_t`; un aporte emite unidades al NAV vigente y un retiro las cancela. Así, un depósito no «tapa» una pérdida y un retiro no crea una caída falsa. Para una estrategia con flujos, el retorno ponderado por tiempo (TWR) describe la estrategia; la TIR/XIRR describe la experiencia del dinero aportado; no son intercambiables.

**Riesgo adicional:**

```text
Volatilidad anualizada (datos diarios): sigma_anual = desv(r) * sqrt(365)
Sharpe anualizado: (media(r - r_f) / desv(r - r_f)) * sqrt(365)
  [solo bajo supuestos de estacionariedad e independencia; ver Lo (2002)]

VaR al nivel alfa, en pérdida positiva:
  VaR_alfa = -Q_{1-alfa}(R)

CVaR al nivel alfa:
  CVaR_alfa = E[-R | -R >= VaR_alfa]
  (promedio de la cola desfavorable)

Concentración: HHI = suma_i w_i^2; exposure = notional / patrimonio
```

La definición exacta de cuantil (interpolación lineal o rango más cercano) debe fijarse en el código y probarse. `VaR` no es una pérdida máxima y no es subaditiva; `CVaR` depende de observar suficientes eventos en la cola. Para una aproximación normal, `VaR_alfa = -(mu + z_{1-alfa} * sigma)`; se documenta como modelo, no como hecho.

**Supuestos.** Serie en la misma frecuencia y moneda; sin flujos o NAV unitizada; valoración a precios de cierre; para VaR histórico, la muestra pasada representa el riesgo; para Sharpe anualizado, retornos i.i.d. o ajuste por autocorrelación; la liquidez permite salir al precio usado.

**Datos.** NAV histórica o simulada, precios mark para apalancados, tasas de financiación cuando existan, registro de liquidaciones y aportes/retiros. Para el riesgo de una posición apalancada, usar la distancia a la liquidación del motor y no solo la volatilidad del activo subyacente.

**Límites.** Las colas son difíciles de estimar; la muestra puede ser corta; el drawdown histórico no es el peor posible; los datos diarios subestiman caídas intradía; una estrategia con apalancamiento puede liquidarse antes de que se materialice el drawdown observado; las métricas de riesgo no predicen ni garantizan nada.

**Esfuerzo.** **S** para retornos, volatilidad, drawdown y MDD; **M** para panel completo con VaR/CVaR, concentración, distribución de MDD de Monte Carlo y tests. Debe incluir casos con aportes y retiros para validar la NAV unitizada.

Fuentes: Magdon-Ismail et al. (2004), Lo (2002), Cont (2001).

### 3.5 Simulador de compras periódicas (DCA)

**Estado actual.** No existe. La compra Spot simulada es puntual y no hay una serie de aportes programados ni cálculo de rendimiento ponderado por dinero.

**Fórmula propuesta.** Sea `C_k` el **desembolso total** del aporte `k`, incluyendo la comisión de compra, y `c` la tasa taker vigente (0,0005 por defecto en el motor Spot). Para invertir el aporte con el contrato actual de `comprarActivo`, que recibe un monto sin incluir la comisión y cobra la comisión encima:

```text
m_k = C_k / (1 + c)             monto enviado a comprar
q_k = m_k / P_k = C_k / [P_k * (1 + c)]
comision_k = m_k * c
aporte_k = m_k + comision_k = C_k

Unidades totales Q = suma_k q_k
Capital aportado I = suma_k C_k
Valor final V_T = Q * P_T + saldo_no_invertido
Ganancia simple = V_T - I
Costo medio por unidad = I / Q
```

Si se define el aporte como «monto invertido libre de comisión», la convención cambia y `C_k` debe ser `m_k`; el contrato debe fijar una sola definición y mostrarla en la interfaz.

Para medir la rentabilidad del dinero aportado en fechas distintas:

```text
XIRR: se busca r > -1 tal que
  suma_k [ -C_k / (1 + r)^((d_k - d_0) / 365) ]
  + V_T / (1 + r)^((d_T - d_0) / 365) = 0
```

Debe resolverse numéricamente con una búsqueda acotada y devolver un error explícito si no hay una raíz válida; no inventar una tasa. No usar el retorno simple `V_T / I - 1` como si fuera una tasa anualizada. Para comparar con una estrategia sin flujos, calcular TWR sobre NAV unitizada.

**Calendario y ejecución.** El motor recibe una serie de precios y aportes con fechas explícitas. La capa de datos decide la fecha de ejecución: por ejemplo, primer cierre disponible en o después de la fecha programada, sin usar información futura. Si una fecha cae antes del inicio o después del fin de la serie, debe informarse. En cripto se puede usar cierre diario UTC; si se simulan meses, documentar si la ejecución es a cierre del día o a apertura siguiente.

**Supuestos.** Aportes nominales fijos; efectivo disponible en cada fecha; unidades fraccionarias; comisión taker constante; sin impuestos, inflación ni slippage salvo que se añadan; un solo activo en la primera versión. No es una recomendación de invertir periódicamente ni una comparación de «mejor estrategia».

**Datos.** Serie histórica de precios de cierre, calendario de aportes, precio final, tasa de comisión. Si se simula apalancamiento o futuros, no usar este modelo de Spot sin adaptar financiación, liquidación y mark price.

**Límites.** El resultado depende de la ventana, fechas y precios de ejecución; DCA no elimina el riesgo de pérdida; la frecuencia y el monto cambian el resultado; el activo puede caer a cero; el costo de oportunidad del efectivo no se incluye salvo que se modele. La investigación de Vanguard compara lump-sum con cost averaging y muestra que el resultado depende del contexto y de la tolerancia al riesgo; no es una promesa de superioridad de ninguna estrategia. La definición básica de DCA de investor.gov es educativa, no una recomendación.

**Esfuerzo.** **S–M**: S para el motor puro con tests y contrato de calendario; M con interfaz, historial, gráfico y comparación educativa. Es una de las funciones con mejor relación valor/esfuerzo y riesgos bajos si se mantiene en simulación.

Fuentes: investor.gov, «Dollar Cost Averaging»; Vanguard, «Lump-sum versus cost averaging: Don't let the decision become the cost».

### 3.6 Pruebas con datos históricos (backtesting)

**Estado actual.** No existe un backtest. El gráfico solo carga 500 velas; no hay señales, ejecución histórica, financiación histórica ni validación fuera de muestra. No se debe confundir una serie de precios con un backtest.

**Fórmula / regla de ejecución propuesta:**

```text
Para cada barra t:
  1. Marcar posiciones abiertas con el precio/mark de t.
  2. Aplicar financiación y eventos programados de t.
  3. Calcular la señal usando solo información disponible hasta el cierre de t.
  4. Ejecutar la orden resultante en la apertura de t+1 (o en el siguiente
     precio disponible), nunca al cierre de la barra que generó la señal.
  5. Precio de ejecución con slippage y comisión:
       compra: P_exec = P_open * (1 + slippage)
       venta:  P_exec = P_open * (1 - slippage)
     comisión sobre el notional ejecutado.
  6. Evaluar liquidaciones con mark price y la misma configuración del motor.
```

Para órdenes con stop y take-profit dentro de una vela, OHLC no permite saber el orden. La regla conservadora debe estar escrita y probada (por ejemplo, asumir primero el stop si ambos niveles están dentro del rango); para mayor fidelidad se necesita una serie intradía. Los precios de apertura y cierre no deben usarse ambos en el mismo instante sin una regla explícita. Los fills no son garantizados: no se modelan order book, impacto, colas ni parciales en la primera versión.

Con la serie de patrimonio resultante `E_t` (sin flujos externos): `R_t = E_t / E_{t-1} - 1` y `CAGR = (E_T / E_0)^(365 / días) - 1`; la volatilidad, el drawdown y el resto de métricas se calculan como en 3.4. Si hay aportes, usar NAV unitizada y reportar además TWR/XIRR.

**Supuestos.** La señal se conoce al cierre de `t` y se ejecuta en `t+1`; los fills se consiguen al precio ajustado por slippage; no hay impacto de mercado, parciales ni falta de liquidez; los datos OHLC son completos y corresponden al mismo activo y moneda; los costos, la financiación y las liquidaciones se aplican con reglas explícitas; no hay cambios de tick, impuestos ni restricciones de efectivo; el apalancamiento solo se simula con mark price intradía suficiente.

**Métricas.** Retorno total, CAGR, volatilidad, Sharpe, Sortino, drawdown máximo, tiempo de recuperación, exposición, rotación, número de operaciones, comisiones totales, financiación total y liquidaciones. Con aportes, separar TWR y XIRR. Reportar el periodo, la fuente, la versión del modelo y los costos; no solo una cifra de rentabilidad.

**Datos.** Velas Spot oficiales para señal y ejecución; mark price klines para liquidación; historial de funding para perpetuos; filtros de mercado si se modela ejecución. Binance permite 1000 velas Spot por petición y 1500 de mark price; hay que paginar por rangos y validar huecos, duplicados, orden, OHLC y cierres incompletos. Una base de datos o caché de servidor es preferible a descargar cada vez en el navegador.

**Sesgos y disciplina experimental.** Un backtest es una prueba histórica, no una validación de rentabilidad futura. Hay que evitar:

- **Look-ahead:** usar el cierre de una barra para decidir y ejecutar en esa misma barra, o usar datos publicados después.
- **Supervivencia:** probar solo activos que siguen listados hoy; el catálogo actual es una muestra sesgada.
- **Sobreajuste:** probar muchas variantes y quedarse con la mejor; reportar el número de pruebas y usar validación fuera de muestra, walk-forward o validación purgada cuando corresponda.
- **Costos irreales:** ignorar comisiones, financiación, spread, slippage, liquidez y fallos de ejecución.
- **Doble uso del conjunto de test:** mirar el test para elegir parámetros y luego llamarlo «fuera de muestra».

La primera versión debe tener **muy pocas estrategias predefinidas y educativas**, sin optimización de parámetros, sin IA que elija señales y con costos conservadores. Si se optimiza, se debe pre-registrar la regla y reportar métricas de selección; el Sharpe observado debe interpretarse a la luz del número de pruebas y de la no normalidad. No usar el término «probabilidad de ganar» para el resultado de un backtest.

**Límites.** La calidad de los datos manda; las velas no reconstruyen el libro de órdenes; el modelo de liquidación de la app es simplificado; los regímenes cambian; los activos pueden desaparecer o cambiar de tick; la financiación histórica puede tener reglas distintas; los impuestos y la disponibilidad de efectivo no están incluidos. Un backtest no es asesoría ni una promesa.

**Esfuerzo.** **L**: es la capacidad más costosa y la más fácil de vender como certeza falsa. Depende de la capa histórica, métricas, motores de ejecución, fixtures y revisión metodológica. Debe ir al final de la etapa de análisis.

Fuentes: Bailey, Borwein, López de Prado y Zhu (2014, 2016); Bailey y López de Prado (2014); López de Prado (2018); Elton, Gruber y Blake (1996); documentación de Binance.

### 3.7 Comparación y prioridad

| Capacidad | Estado actual | Esfuerzo | Depende de | Prioridad propuesta |
| --- | --- | --- | --- | --- |
| Riesgo, volatilidad y caída máxima | No existe como analítica; solo PnL y valor actual | S–M | Motor de métricas y valoración centralizada | **1.ª**, por ser base de todo lo demás |
| Compras periódicas (DCA) | No existe | S–M | Motor de serie y cargador histórico | **2.ª**, alto valor educativo y bajo riesgo si es simulada |
| Escenarios multi-activo | Escenario CFD de un activo ya presente | M | Valoración centralizada y motor de liquidación | **3.ª**, extensión natural de lo existente |
| Tamaño de posición | No existe | S–M | Motor y volatilidad histórica | **4.ª**, útil con riesgo fijo; Kelly solo educativo |
| Monte Carlo | No existe | M–L | Métricas, datos, PRNG y presentación | **5.ª**, después de que las métricas estén probadas |
| Backtesting | No existe | L | Histórico paginado, ejecución, costos y metodología | **6.ª**, al final de la etapa de análisis |

La prioridad no es una invitación a operar con dinero real. Es el orden para construir una herramienta educativa que explique mejor la incertidumbre y no la disfrace.

---

## 4. Ruta por etapas

La ruta separa tres niveles de riesgo: calcular, observar y ejecutar. Cada etapa tiene una compuerta de salida y no se debe pasar a la siguiente solo porque la interfaz «ya se vea completa».

### Etapa 1 — Análisis determinista y reproducible

**Objetivo:** que todas las métricas y simulaciones educativas se calculen en código puro, versionado, con tests y datos de entrada explícitos.

**Alcance propuesto, en orden:**

1. **1A — Núcleo de métricas:** retornos, riqueza, volatilidad, drawdown, MDD, recuperación, NAV unitizada. Sin UI y sin red. Tests con series pequeñas hechas a mano.
2. **1B — DCA:** motor de aportes y compras usando las reglas Spot existentes; calendario en la capa de datos; tests de convención de comisiones, fechas y valores finales; después una pantalla de simulación con etiqueta de hipotético.
3. **1C — Histórico reproducible:** descargador paginado de velas Spot, normalización, validación, deduplicación, exclusión de velas abiertas y manifiesto de datos. Proveedor inyectable para tests sin red. Después mark price y funding si se va a simular apalancamiento.
4. **1D — Escenarios deterministas:** shocks multi-activo sobre cartera de simulación y cartera declarada, aplicando liquidación del motor; separar «valor de mercado» de «neto si se cierra».
5. **1E — Riesgo, tamaño de posición y Monte Carlo:** reutilizar el núcleo de métricas; mostrar incertidumbre, supuestos y límites; no agregar apalancamiento a Monte Carlo diario sin datos intradía.
6. **1F — Backtest:** solo después de 1A–1C; empezar con una estrategia simple, sin optimización, costos explícitos y test fuera de muestra. El resultado es educativo y no una validación de rentabilidad futura.

**Reglas de la etapa:**

- Nada de IA en el cálculo. Las explicaciones son plantillas deterministas o, más adelante, un LLM que solo explica un resultado congelado.
- Todo cálculo nuevo debe tener versión de modelo, entradas serializables y tests de reproducibilidad con semilla fija.
- Los motores no reciben del exterior un precio marcado como vigente si la capa de datos no puede justificarlo.
- No se añaden dependencias sin aprobación; los generadores, bootstrap y métricas pueden implementarse en TypeScript puro.
- Los resultados deben incluir límites visibles: «no es predicción», «no es recomendación», «los supuestos son tuyos».

**Compuerta de salida:** cada función nueva tiene tests que pasarían en CI; el motor no importa React, red, reloj, almacenamiento ni aleatoriedad ambiental; una persona puede reproducir el mismo resultado con la misma entrada; no hay textos que prometan ganancias ni digan «compra» o «vende».

### Etapa 2 — Portafolio de solo lectura

**Objetivo:** observar una cartera externa sin capacidad de mover fondos, sin custodia y sin solicitar semillas o llaves privadas.

**2A. Cartera declarada (ya existe).** Mantenerla como está y etiquetarla claramente como «datos declarados por el usuario». No verificada por EyesFX. Es el punto de partida más seguro y no requiere integración externa.

**2B. Direcciones públicas de solo lectura.** Primera integración externa, acotada a una cadena y a activos de una lista permitida:

- El usuario pega o conecta una **dirección pública**; no se le pide firmar nada para consultarla. No se debe presentar como «titularidad verificada»: es una dirección observada. Si en el futuro se prueba control mediante firma, debe ser un paso separado, con mensaje legible y sin capacidad de transacción.
- El backend consulta un proveedor de datos o RPC, normaliza saldos y los devuelve con: cadena, dirección truncada, altura/bloque o fecha de corte, fuente y antigüedad. El frontend no debe llamar directamente con API keys de proveedor.
- Los cálculos de valoración usan el motor puro; los activos sin precio fiable dejan el total en `null`, nunca una suma parcial. No valorar tokens no listados con precios inventados.
- Primera versión: solo saldos fungibles de la lista permitida; excluir NFTs, posiciones en staking, pools, deuda y contratos complejos. Si un activo no se puede representar con una cantidad y un precio verificables, se muestra como no soportado.
- No se pide permiso de gasto, no se construye una transacción y no se solicita ninguna firma. Cualquier botón que diga «conectar wallet» debe dejar claro que solo lee la dirección.

**Riesgos de 2B y controles:**

- **Privacidad:** la dirección y su asociación con la cuenta pueden ser datos personales. Actualizar Política de Privacidad y Términos, minimizar logs, cifrar en tránsito y en reposo, limitar destinatarios y ofrecer desvincular/eliminar la dirección de la cuenta. La información on-chain subyacente no se puede borrar.
- **Terceros:** revisar términos, licencias, límites de uso, retención y seguridad del proveedor. No asumir que «blockchain es público» implica uso comercial libre de cualquier API.
- **Seguridad:** validar dirección y cadena en servidor, evitar inyección en consultas, rate limiting, caché y timeouts; nunca exponer API keys. Una dirección mal formada o no soportada no debe activar consultas arbitrarias.
- **Integridad:** mostrar una fuente y un instante de corte; no mezclar saldos de bloques distintos sin indicarlo; no mostrar total si falta un precio vigente.

**2C. API keys de solo lectura de exchanges (opcional, no recomendado para la primera entrega).** Si se decide añadir, debe ser una fase separada y con aprobación de seguridad:

- La key se crea en el exchange con permisos de **solo lectura**, sin trading ni retiros, y con IP whitelist cuando el proveedor lo permita. Aun así, puede revelar patrimonio, historial y datos personales.
- La key nunca se guarda en el navegador, en `localStorage`, en variables `VITE_*` ni en logs. Se cifra en servidor con una clave de gestión separada de la base de datos; se rota y se revoca. Consultar OWASP y la guía de secretos de Supabase.
- Esta opción no debe confundirse con «conectar wallet»: implica credenciales de un tercero y una relación de custodia que EyesFX no controla. Si el esfuerzo de seguridad no está disponible, no implementarla.

**Compuerta de salida de la etapa 2:** no existe ningún flujo que pida semilla, llave privada, contraseña de exchange o permiso de gasto; las pruebas demuestran que la app no puede construir ni enviar transacciones; la interfaz distingue «declarado», «observado en cadena» y «sin cotización»; la política de privacidad refleja el tratamiento; y la integración no introduce secretos en el cliente.

### Etapa 3 — Wallet sin custodia u órdenes mediante un tercero autorizado

Esta etapa cambia el producto: deja de ser solo simulación y análisis y se acerca a la ejecución real. **No se recomienda iniciarla en este ciclo.** Antes de escribir código debe existir una decisión de negocio, una opinión legal por jurisdicción y una revisión de seguridad. La ausencia de custodia reduce un riesgo, pero no elimina por sí sola obligaciones regulatorias.

#### Opción A — Wallet sin custodia

**Modelo:** la wallet del usuario guarda las claves y firma; EyesFX solo prepara y muestra información, nunca custodia ni recibe la semilla o la clave privada. La integración no debe pedir frases de recuperación, ni permisos de firma para iniciar sesión, ni aprobaciones ilimitadas por defecto.

**Controles mínimos si se evalúa:**

- Mostrar cadena, contrato, activo, cantidad, destino, comisión, slippage, impacto estimado, vencimiento y autorización de gasto antes de firmar. Decodificar el calldata y simular la transacción; no mostrar solo un resumen del proveedor.
- Limitar las cadenas y los contratos permitidos; no aceptar tokens arbitrarios enviados por terceros como si fueran parte del catálogo. No ejecutar automáticamente compras, ventas ni «rebalanceos».
- No pedir aprobaciones de tokens cuando baste una autorización exacta y acotada. Explicar el riesgo de aprobaciones infinitas y cómo revocarlas; incluir enlaces a la documentación de la wallet, no instrucciones de inversión.
- Tratar cada transacción como irreversible una vez confirmada; manejar rechazos, errores, nonces, reorganizaciones y transacciones pendientes. Ofrecer historial y soporte, y separar claramente la simulación de la ejecución real.
- Usar contratos auditados y proveedores reconocidos; revisar el riesgo de contratos, puentes, tokens maliciosos, phishing, approvals maliciosos, front-running/MEV y direcciones envenenadas. El frontend comprometido puede alterar lo que el usuario cree que firma: hace falta CSP, integridad de build, gestión de dependencias, revisión de código y monitoreo.
- No usar una wallet como mecanismo de «login» si solo se necesita lectura. Si se autentica con firma, debe ser un mensaje sin valor transaccional, con dominio, nonce y expiración, y nunca una transacción.

**Riesgo legal.** Depende de si EyesFX media, ejecuta, recibe y transmite órdenes, aconseja, gestiona carteras, comercializa o solo muestra una interfaz hacia un tercero. La figura de «sin custodia» no decide por sí sola la clasificación. En la Unión Europea, MiCA regula a los proveedores de servicios de criptoactivos (CASP), incluidas la ejecución de órdenes, la recepción/transmisión, el asesoramiento y la gestión de cartera; la calificación de un modelo concreto exige análisis jurídico. En Brasil, la Ley 14.478/2022 y las Resoluciones BCB 519 y 520/2025 regulan a las prestadoras de servicios de activos virtuales y sus actividades, entre ellas compra/venta, intercambio, transferencia y custodia por cuenta de terceros; también hay que revisar protección del consumidor, LGPD y normas de publicidad. Este documento no es asesoría legal.

#### Opción B — Órdenes mediante un tercero autorizado

**Modelo preferible para reducir superficie técnica:** EyesFX no recibe fondos, no custodia, no recibe contraseñas ni API keys y no transmite órdenes. El usuario sale de EyesFX hacia un bróker o exchange autorizado, completa KYC y ejecuta allí; EyesFX puede, como máximo, mostrar un enlace claramente identificado como externo o consumir un estado aprobado por el proveedor. La integración más simple es un enlace de salida; después, si el proveedor lo permite, un flujo OAuth/partner con consentimiento explícito.

**Requisitos:**

- Contrato con el tercero que defina responsabilidades de ejecución, custodia, KYC/AML, soporte, incidencias, datos y responsabilidad frente al usuario. Que el tercero esté autorizado no transfiere automáticamente a EyesFX todas sus obligaciones de información, publicidad o protección del consumidor.
- No configurar el producto para recomendar un activo, una cantidad o un momento. No usar «señales», ranking de rentabilidad ni mensajes de urgencia. Si existe compensación por referencia, divulgarla de forma visible antes de que el usuario haga clic.
- No automatizar órdenes a partir de un backtest, de Monte Carlo ni de un modelo de lenguaje. Cualquier «orden sugerida» puede ser una recomendación personalizada o una actividad regulada según el caso.
- Si el proveedor devuelve datos de cuenta o ejecución, usar solo los permisos mínimos, con OAuth/PKCE o API oficial, callbacks validados, state/nonce y protección contra redirecciones abiertas. No almacenar credenciales de acceso del usuario.
- Separar la marca y la experiencia: lo que es simulación debe seguir pareciendo simulación; lo real debe indicar proveedor, costos, riesgos y que EyesFX no ejecuta ni custodia.

**Comparación de opciones:**

| Criterio | Wallet sin custodia | Tercero autorizado |
| --- | --- | --- |
| Custodia | Usuario | Tercero regulado |
| Claves/secretos | Usuario en su wallet; EyesFX no debe verlos | Ninguno en EyesFX en el modelo de enlace/OAuth |
| Superficie técnica | Alta: transacciones, contratos, tokens, approvals | Menor si el tercero aloja la orden y el KYC |
| Riesgo regulatorio de EyesFX | Puede ser alto según el modelo; no lo elimina la autocustodia | Puede ser menor en ejecución, pero persisten publicidad, referidos, datos y consumidor |
| Experiencia y soporte | Más control, más responsabilidad para el usuario | Flujo más simple, dependencia del proveedor |
| Recomendación de este plan | No iniciar sin auditoría y opinión legal | Preferible si se decide avanzar, pero solo con contrato y cumplimiento revisados |

### Riesgos transversales de la etapa 3

| Riesgo | Por qué importa | Control mínimo |
| --- | --- | --- |
| Licencia/autorización | Intermediar, ejecutar, asesorar o gestionar cartera puede requerir autorización | Dictamen local previo, contrato con tercero, inscripción si corresponde |
| AML/KYC y financiación ilícita | El dinero real entra en el flujo | Que el tercero autorizado sea quien realice KYC/AML; no aceptar efectivo ni intermediar fondos propios |
| Protección del consumidor y publicidad | Un disclaimer no corrige una promesa ni una interfaz engañosa | Lenguaje claro, sin proyecciones de rentabilidad, reclamaciones y soporte |
| Privacidad y datos | Se vinculan identidad, dirección, patrimonio y transacciones | Minimización, base legal, consentimiento cuando corresponda, retención, derechos del titular, análisis de impacto |
| Seguridad de la cadena de suministro | Un cambio malicioso puede alterar transacciones | CSP, bloqueo de dependencias, firma/integridad de artefactos, revisión de código, alerta de incidentes |
| Fraude y phishing | Aprovecha la confianza en la marca y las firmas | Dominio separado para ejecución, verificación de contratos, simulación, educación, monitoreo y canal de reporte |
| Contable/fiscal | Las operaciones reales son hechos económicos | No dar asesoría fiscal; conservar trazabilidad y recomendar consultar a un profesional |
| Reputacional | Simulación y dinero real pueden confundirse | Separación visual y funcional, avisos persistentes, ausencia de recomendaciones |

**Compuerta de salida de la etapa 3:** no se abre hasta contar con dictamen legal de las jurisdicciones objetivo, acuerdo con un tercero autorizado o decisión de producto de wallet, auditoría de seguridad independiente, plan de incidentes y soporte, política de privacidad actualizada y pruebas de que EyesFX no recibe ni almacena llaves privadas o credenciales de trading. La opción B es la que menor superficie técnica añade; no es automáticamente la de menor riesgo regulatorio.

### Qué no hacer en ninguna etapa

- No pedir semilla, frase de recuperación, clave privada ni contraseña de exchange.
- No poner claves secretas en variables `VITE_*`, en el navegador ni en Git.
- No presentar simulaciones, backtests o Monte Carlo como predicciones o garantías.
- No usar la IA para calcular, elegir señales, recomendar compras o justificar números que no salen del motor.
- No mezclar el saldo ficticio y el dinero real, ni usar el mismo botón para ambos mundos sin una separación explícita.
- No dar por válidos datos de producción que no se hayan verificado.

---

## 5. Las tres primeras tareas

Las tres son deliberadamente pequeñas y se pueden revisar de forma aislada. No incluyen UI, Supabase, Binance en vivo, wallets ni cambios de dependencias. La actualización de `AGENTS.md` es una tarea documental separada, necesaria para que el equipo no siga trabajando con el estado obsoleto; no se cuenta aquí como una de las tres tareas de producto.

### Tarea 1 — Motor puro de métricas de camino y caída máxima

**Objetivo:** crear el núcleo de métricas que usarán DCA, Monte Carlo, riesgo y backtest.

**Alcance:**

- Crear, por ejemplo, `src/engine/analitica/metricas.ts`, `tipos.ts` y sus tests, exportados desde `src/engine/index.ts`.
- Implementar retornos simples/logarítmicos sobre una serie ordenada, drawdown, pico corrido, caída máxima, valle y tiempo de recuperación.
- Validar entradas: al menos dos puntos, timestamps estrictamente crecientes, valores finitos; NAV/riqueza no negativa o positiva según contrato explícito; devolver `{ ok, valor | error }`.
- No calcular todavía anualización, VaR ni aportes; esos quedan para tareas posteriores.

**Criterios de aceptación:**

1. Para `[100, 120, 90, 130]`, el drawdown es `[0, 0, 0.25, 0]` y la caída máxima es `0.25` (25 %); el valle es el índice 2 y la recuperación ocurre en el índice 3. Los tests usan `toBeCloseTo`.
2. Una serie monótonamente creciente devuelve MDD 0; una monótonamente decreciente devuelve la caída desde el primer valor.
3. Los casos vacío, un solo punto, timestamps repetidos o desordenados, NaN/infinito y valor negativo devuelven un error explícito; no lanzan excepciones no controladas.
4. Las funciones no mutan la entrada, no importan React, `src/ui`, red, almacenamiento, `Date.now` ni `Math.random`; no hay redondeo intermedio.
5. Los tests nuevos y los existentes pasan, y el build/lint no introducen errores. No se modifican los tests de los motores existentes para hacerlos pasar.

**Esfuerzo:** S. **Dependencias:** ninguna de producto; solo el motor actual y la configuración de tests.

### Tarea 2 — Simulador de compras periódicas en el motor

**Objetivo:** simular aportes fijos en un activo usando las reglas Spot ya existentes, sin duplicar la lógica de comisiones.

**Alcance:**

- Crear `src/engine/analitica/dca.ts` y tests; recibir una serie de precios con timestamps y una lista de aportes con fecha y **desembolso total** `C_k` que ya incluye la comisión taker de 0,0005.
- Reutilizar `comprarActivo` y las constantes del motor Spot para calcular cantidad, comisión y saldo; si hace falta una función auxiliar, debe vivir junto al motor Spot. No introducir una segunda fórmula de comisión que pueda divergir.
- Exigir que cada fecha de aporte exista en la serie o que la capa de datos haya resuelto la fecha de ejecución; el motor no consulta fechas del sistema ni busca velas.
- Devolver, como mínimo: aportes totales, comisiones totales, unidades acumuladas, costo medio por unidad, valor final a un precio final explícito y ganancia simple. La TIR/XIRR puede ser una tarea posterior si se mantiene pequeña.

**Criterios de aceptación:**

1. Con tres aportes de 100 USDT a precios 100, 80 y 125, comisión taker 0,0005 y precio final 110, el resultado da aproximadamente 3,048475762118941 unidades y un valor final de 335,3323338330835 USDT; capital aportado 300 y ganancia 35,3323338330835, comprobado con `toBeCloseTo`. (Cada aporte compra `100 / [P * 1.0005]` unidades.)
2. Un test de un aporte de 100 USDT a precio 100 y valoración final a 100 devuelve 99,95002498750625 USDT (pérdida de 0,04997501249375 por comisión): verifica que la tarifa se aplica una sola vez, que el desembolso total es exactamente 100 y que no hay redondeos intermedios.
3. Fechas fuera de la serie, precios inválidos, aportes no positivos o listas desordenadas devuelven un error; una serie sin aportes no inventa una ganancia.
4. El motor es puro, determinista, no muta las entradas y no reemplaza ni modifica las fórmulas de `cartera.ts`.
5. La suite completa, el build y el lint no introducen errores.

**Esfuerzo:** S–M. **Dependencias:** Tarea 1 no es estrictamente necesaria para el cálculo de DCA, pero conviene tener el contrato de series antes de ampliar la interfaz.

### Tarea 3 — Cargador histórico paginado y reproducible

**Objetivo:** obtener velas Spot diarias de un símbolo en un rango, sin duplicados ni huecos silenciosos, para alimentar simulaciones y tests.

**Alcance:**

- Crear un módulo en `src/data/historial/` con una función de descarga que reciba símbolo, intervalo, desde y hasta, y un transporte `fetch` inyectable; en producción usará el endpoint de klines de Binance.
- Paginar usando `startTime`, `endTime` y un `limit` no mayor que 1000 para Spot; avanzar por la última apertura recibida, con tope de páginas y detección de página repetida/sin avance. Aplicar timeout y cancelación.
- Validar filas antes de devolverlas: tiempos estrictamente crecientes, precios finitos y positivos, `high >= max(open, close)`, `low <= min(open, close)` y `high >= low`; una fila inválida invalida toda la descarga, no se descarta en silencio. Excluir la vela aún abierta si el rango incluye el presente.
- Detectar huecos de intervalo y devolverlos como metadatos (`intervalosFaltantes` o `completa: false`); no rellenar precios.
- Devolver un resultado con velas normalizadas y metadatos de rango, o un error explícito; no devolver una serie parcial como si estuviera completa.
- No persistir en Supabase, no mostrar UI y no consultar la red en tests: usar respuestas simuladas y un transporte falso.

**Criterios de aceptación:**

1. Un rango que necesita dos páginas devuelve todas las velas una sola vez, ordenadas, con requests acotados por el máximo de 1000 y sin superar el rango pedido.
2. Respuestas con duplicados en el límite de página, filas desordenadas, precios no positivos, OHLC incoherente, JSON inválido, HTTP 429/500, timeout o una página intermedia fallida producen un error claro y no una serie truncada silenciosamente.
3. La paginación no entra en bucle si Binance devuelve una página repetida o vacía; se prueba con un transporte falso que siempre devuelve los mismos datos.
4. Un hueco entre dos velas válidas se reporta como faltante y marca la serie como incompleta; no se rellena ni se oculta.
5. No se incluye una vela incompleta; los timestamps se normalizan a milisegundos/segundos de forma consistente con el tipo `Vela` existente.
6. Los tests son offline, la suite completa/build/lint pasan y no se añaden dependencias.

**Esfuerzo:** M. **Dependencias:** puede ejecutarse en paralelo a T1/T2; es necesaria antes de DCA con datos reales y antes del backtest.

---

## 6. Verificación, límites de esta revisión y fuentes

### 6.1 Comprobado

- `git rev-list --left-right --count main...HEAD` dio `0 0`; `main`, `origin/main` y `docs/plan-upgrade` apuntan a `c760b82`.
- `git status` estaba limpio antes de crear este documento; no se modificó código ni SQL.
- `git rev-list --count b2add73..HEAD` dio 10 commits posteriores a la última actualización de `AGENTS.md`.
- Para ejecutar la suite se usó `npm ci --no-audit --no-fund`; se instalaron 106 paquetes según el lockfile y no se modificaron los manifiestos.
- `node scripts/verificar-simbolos.mjs`: 9 símbolos Spot y 9 de futuros en `TRADING`.
- Prueba de stream de 12 s: 9/9 tickers Spot y 9/9 actualizaciones de mark price.
- Vitest con pool de hilos: 39 archivos, 378 tests en verde. El `npm test` por defecto no pudo lanzar workers en este sandbox por `spawn EPERM`; no se modificó la configuración para evitarlo.
- Build: 141 módulos transformados; `index.html` 1,03 kB, `vendor-supabase` 218,68 kB (gzip 56,64 kB), `vendor-react` 217,57 kB (gzip 68,02 kB), `vendor-charts` 162,90 kB (gzip 52,76 kB); sin aviso de chunk mayor a 500 kB.
- Lint: 0 errores, 1 warning (`no-redundant-type-constituents` en `src/data/operacionesCartera.ts:11`).
- La guarda `SIN_SESION` existe en `useCartera.ts` para el modo remoto; el modo local de desarrollo es una excepción explícita.
- No se encontró un flujo de recuperación de contraseña en el código.

### 6.2 No comprobado o no verificable desde este entorno

- El esquema, las políticas RLS y los datos reales de Supabase en producción; solo se leyó el SQL del repositorio. No se ejecutó SQL.
- Si la migración `portafolios_y_escenarios.sql` ya está aplicada en producción y si la tabla `carteras` real coincide con el archivo.
- Configuración de SMTP, confirmación de correo, límites de Auth y URL de redirección en Supabase.
- Configuración de Vercel, dominio, variables de entorno y cabeceras de seguridad desplegadas; no hay `vercel.json` en el repositorio.
- Licencia o términos aplicables al uso, almacenamiento y posible redistribución de los datos de mercado de Binance para el producto; deben revisarse los términos vigentes de la jurisdicción correspondiente.
- Calidad de un histórico largo de los nueve activos (huecos, disponibilidad, financiación, cambios de contrato); solo se verificaron metadatos de mercado y streams en vivo.
- Rendimiento de Monte Carlo en móviles reales; no se hicieron benchmarks.
- Clasificación legal concreta de EyesFX en Brasil, Unión Europea u otra jurisdicción, y obligaciones fiscales/contables. Se requiere asesoría profesional; este documento no la sustituye.
- Tasas de cambio, datos de acciones, divisas, energía o materias primas físicas: no están integrados y no se verificaron proveedores.
- Las estimaciones de esfuerzo son aproximadas y no tienen compromiso de calendario.

### 6.3 Fuentes

**Repositorio y evidencia local**

- [`AGENTS.md`](../AGENTS.md), [`PLAN_LIQUIDACIONES.md`](../PLAN_LIQUIDACIONES.md), [`PLAN_UPGRADE.md`](../PLAN_UPGRADE.md) histórico, [`package.json`](../package.json), [`vite.config.ts`](../vite.config.ts), [`supabase/schema.sql`](../supabase/schema.sql), [`supabase/portafolios_y_escenarios.sql`](../supabase/portafolios_y_escenarios.sql), [`scripts/verificar-simbolos.mjs`](../scripts/verificar-simbolos.mjs).
- Commits locales: `b2add73`, `d714b4f`, `b23a707`, `8e9535c`, `ee0ac1d`, `9c85df3`, `22a10cc`, `e3bf271`, `cdc088b`, `c760b82`.

**Binance**

- [Spot Market Data endpoints — Kline/Candlestick data](https://developers.binance.com/docs/binance-spot-api-docs/rest-api/market-data-endpoints): límite máximo de 1000 velas por petición en Spot.
- [USDⓈ-M Futures — Mark Price Kline/Candlestick Data](https://developers.binance.com/docs/derivatives/usds-margined-futures/market-data/rest-api/Mark-Price-Kline-Candlestick-Data): intervalo de mark price y máximo de 1500.
- [USDⓈ-M Futures — Mark Price Stream](https://developers.binance.com/docs/derivatives/usds-margined-futures/websocket-market-streams/Mark-Price-Stream): stream de mark price; la ruta de mercado y el uso de `/market` se verificaron además en vivo.
- [USDⓈ-M Futures — Get Funding Rate History](https://developers.binance.com/docs/derivatives/usds-margined-futures/market-data/rest-api/Get-Funding-Rate-History): datos históricos de financiación para un backtest de perpetuos.
- [Binance API Service Terms](https://www.binance.com/en-AE/legal/api-terms): revisar antes de almacenar o redistribuir datos; los términos aplicables dependen de la jurisdicción y del uso.
- [Paxos — Pax Gold (PAXG)](https://www.paxos.com/pax-gold): el emisor describe cada token como respaldo de una onza troy fina de oro custodiada; el token añade riesgos de emisor, custodia y redención.

**Métricas, simulación y riesgo**

- Cont, R. (2001). *Empirical properties of asset returns: stylized facts and statistical issues*. Quantitative Finance, 1(2), 223–236. [DOI 10.1080/713665670](https://doi.org/10.1080/713665670).
- Künsch, H. R. (1989). *The Jackknife and the Bootstrap for General Stationary Observations*. Annals of Statistics, 17(3), 1217–1241. [DOI 10.1214/aos/1176347265](https://doi.org/10.1214/aos/1176347265).
- Politis, D. N. y Romano, J. P. (1994). *The Stationary Bootstrap*. JASA, 89(428), 1303–1313. [DOI 10.1080/01621459.1994.10476870](https://doi.org/10.1080/01621459.1994.10476870).
- Glasserman, P. (2004). *Monte Carlo Methods in Financial Engineering*. Springer. [DOI 10.1007/978-0-387-21617-1](https://doi.org/10.1007/978-0-387-21617-1).
- Magdon-Ismail, M., Atiya, A. F., Pratap, A. y Abu-Mostafa, Y. S. (2004). *On the Maximum Drawdown of a Brownian Motion*. Journal of Applied Probability, 41(1), 147–161. [DOI 10.1239/jap/1077134674](https://doi.org/10.1239/jap/1077134674).
- Lo, A. W. (2002). *The Statistics of Sharpe Ratios*. Financial Analysts Journal, 58(4), 36–52. [DOI 10.2469/faj.v58.n4.2453](https://doi.org/10.2469/faj.v58.n4.2453).
- Kelly, J. L. (1956). *A New Interpretation of Information Rate*. Bell System Technical Journal, 35(4), 917–926. [DOI 10.1002/j.1538-7305.1956.tb03809.x](https://doi.org/10.1002/j.1538-7305.1956.tb03809.x).
- MacLean, L. C., Thorp, E. O. y Ziemba, W. T. (eds.) (2011). *The Kelly Capital Growth Investment Criterion*. World Scientific. [DOI 10.1142/7598](https://doi.org/10.1142/7598).
- Moreira, A. y Muir, T. (2017). *Volatility-Managed Portfolios*. Journal of Finance, 72(4), 1611–1644. [DOI 10.1111/jofi.12513](https://doi.org/10.1111/jofi.12513).
- [SEC Investor.gov — Leveraged Investing Strategies: Know the Risks](https://www.investor.gov/introduction-investing/general-resources/news-alerts/alerts-bulletins/investor-bulletins/leveraged-investing-strategies-know-risks-using-these-advanced-investment-tools).

**Compras periódicas y metodología de backtesting**

- [SEC Investor.gov — Dollar Cost Averaging](https://www.investor.gov/introduction-investing/investing-basics/glossary/dollar-cost-averaging-dca).
- Vanguard. *Lump-sum versus cost averaging: Don't let the decision become the cost* [PDF](https://corporate.vanguard.com/content/dam/corp/research/pdf/lump_sum_vs_cost_averaging.pdf). Documento de investigación que compara ambas estrategias según perfiles de riesgo; no es una promesa de resultado.
- Bailey, D. H., Borwein, J. M., López de Prado, M. y Zhu, Q. J. (2014). *Pseudo-Mathematics and Financial Charlatanism: The Effects of Backtest Overfitting on Out-of-Sample Performance*. Notices of the AMS, 61(5), 458–471. [PDF del autor](https://davidhbailey.com/dhbpapers/backtest-pseudo.pdf).
- Bailey, D. H., Borwein, J. M., López de Prado, M. y Zhu, Q. J. (2016). *The Probability of Backtest Overfitting*. Journal of Computational Finance. [DOI 10.21314/JCF.2016.322](https://doi.org/10.21314/JCF.2016.322).
- Bailey, D. H. y López de Prado, M. (2014). *The Deflated Sharpe Ratio: Correcting for Selection Bias, Backtest Overfitting, and Non-Normality*. Journal of Portfolio Management, 40(5), 94–107. [DOI 10.3905/jpm.2014.40.5.094](https://doi.org/10.3905/jpm.2014.40.5.094).
- López de Prado, M. (2018). *Advances in Financial Machine Learning*. Wiley. ISBN 978-1-119-48208-6. Capítulo sobre validación y leakage.
- Elton, E. J., Gruber, M. J. y Blake, C. R. (1996). *Survivorship Bias and Mutual Fund Performance*. Review of Financial Studies, 9(4), 1097–1120. [DOI 10.1093/rfs/9.4.1097](https://doi.org/10.1093/rfs/9.4.1097).

**Marco legal y regulatorio (orientativo, no asesoría legal)**

- Brasil: [Ley 14.478/2022](https://www.planalto.gov.br/ccivil_03/_ato2019-2022/2022/lei/l14478.htm), [Decreto 11.563/2023](https://www.planalto.gov.br/ccivil_03/_ato2023-2026/2023/decreto/d11563.htm), [Resolución BCB 519/2025](https://www.in.gov.br/web/dou/-/resolucao-bcb-n-519-de-10-de-novembro-de-2025-668051523) y [Resolución BCB 520/2025](https://www.in.gov.br/en/web/dou/-/resolucao-bcb-n-520-de-10-de-novembro-de-2025-668059151). El [aviso del Banco Central sobre PSAV](https://www.gov.br/fazenda/pt-br/composicao/orgaos/orgaos-colegiados/crsfn/acesso-a-informacao/noticias/2026/banco-central-divulga-pagina-com-informacoes-sobre-instituicoes-que-operam-no-mercado-de-ativos-virtuais) describe actividades de compra/venta, intercambio, transferencia, custodia y administración por cuenta de terceros.
- Brasil, protección de datos: [Ley 13.709/2018 (LGPD)](https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2018/lei/l13709.htm).
- Unión Europea: [Reglamento (UE) 2023/1114 (MiCA)](https://eur-lex.europa.eu/eli/reg/2023/1114/oj); [ESMA — Markets in Crypto-Assets Regulation](https://www.esma.europa.eu/esmas-activities/digital-finance-and-innovation/markets-crypto-assets-regulation-mica).
- La aplicación concreta a una empresa, país, modelo de negocio y tipo de activo requiere revisión de un abogado local; las citas anteriores no constituyen una conclusión jurídica.

**Seguridad y privacidad**

- [OWASP Secrets Management Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Secrets_Management_Cheat_Sheet.html).
- [OWASP Content Security Policy Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Content_Security_Policy_Cheat_Sheet.html).
- [Supabase — Row Level Security](https://supabase.com/docs/guides/database/postgres/row-level-security): RLS aplica políticas por fila; no sustituye la validación de reglas de negocio.
- [Supabase — Environment variables para Edge Functions](https://supabase.com/docs/guides/functions/secrets): las API keys deben residir del lado servidor.
- [ethereum.org — How to revoke smart contract access to your crypto funds](https://ethereum.org/en/guides/how-to-revoke-token-access/): riesgo de aprobaciones de tokens y necesidad de limitarlas/revocarlas.

---

## Nota final

Este plan propone una evolución gradual: primero medir y explicar con rigor; después observar carteras ajenas sin capacidad de movimiento; solo mucho después, y si el negocio y la ley lo permiten, acercarse a la ejecución real. La calidad del producto no se medirá por cuántos activos o gráficos tenga, sino por la claridad de sus supuestos, la reproducibilidad de sus cálculos y la honestidad de sus límites.
