# EyesFX

EyesFX (antes crypto-demo) es una app educativa de simulación y análisis de inversiones: dinero ficticio y precios reales. Sin dinero real, sin órdenes reales, sin claves de API de exchanges. Responde y documenta en español.

Publicada en Vercel: cada `git push` a `main` se publica solo.

## Estado actual (31/12/2026)
Funciona:
- Motor apalancado (isolated margin), motor de comprar y mantener y proyección hipotética CFD de un solo activo.
- 9 activos contra USDT (BTC, ETH, SOL, BNB, ADA, DOT, DOGE, POL y PAXG): precios Spot en vivo, cambio de 24 h, mark price y gráfico de velas.
- Navegación: Mercados, Operar, Cartera (Resumen, Seguimiento y Actividad), Herramientas (proyección de escenarios) y Perfil; el menú lateral de Espacio de trabajo se despliega. También están Cómo funciona, Privacidad y Términos. Inicio e Historial redirigen a sus equivalentes actuales.
- Supabase: inicio de sesión, perfiles, cartera de simulación con RLS y control por `version`, y tablas de cartera de seguimiento y escenarios CFD con RLS. Sin sesión en modo remoto se ven precios y gráficos, pero no se puede operar; el modo local de desarrollo sin Supabase permite operar solo en el navegador.
- Registro en dos pasos con nombre, apellido, contacto, fecha de nacimiento (mayores de 18), contraseña con mayúscula, minúscula, número y carácter especial, confirmación y un cuestionario educativo de cinco preguntas.
- Perfil con número público aleatorio, datos básicos de solo lectura y respuestas educativas editables.
- Cartera de seguimiento declarada por el usuario y escenario CFD hipotético guardable; ninguno verifica titularidad ni ejecuta operaciones.
- Español y portugués de Brasil, selector de idioma accesible, Cómo funciona, aviso de demo centralizado y páginas legales.
- Rutas por URL, carga diferida de pantallas, manejo de errores de render y división de vendors; el build no supera actualmente el aviso de 500 kB.
- Al abrir la app se revisan las liquidaciones ocurridas mientras estuvo cerrada (`src/data/catchUpLiquidaciones.ts`), y en modo remoto se guardan en Supabase.
- Plan de evolución en la rama `docs/plan-upgrade` (`docs/PLAN_UPGRADE.md`, aún no unido a `main`); el `PLAN_UPGRADE.md` de la raíz es histórico.

Pendiente:
- Liquidaciones al abrir: las aperturas y marks en vivo quedan bloqueados durante la revisión; faltan tests de la recarga y del bloqueo visual en pantalla. No se probó con una sesión real de Supabase ni con dos dispositivos.
- Liquidaciones en el servidor (Fase 6b): EN PAUSA. La base está en EE. UU. y Binance puede rechazar consultas desde allí (sin comprobar). La función `supabase/functions/liquidaciones` es solo la plantilla.
- Los `.sql` de normalización y endurecimiento del repositorio NO se dan por aplicados: no ejecutarlos.
- Quitar `supabase/.temp/` del repositorio.
- Validar saldos y precios en el servidor para la cartera de simulación: con la publishable key y la RLS actuales, un usuario autenticado puede editar el JSON de su propia cartera. La RLS aísla usuarios, no valida reglas de negocio.
- Recuperar contraseña y revisar la configuración de correo SMTP.
- Más mercados: acciones, divisas, energía y metales físicos; PAXG es un oro tokenizado, no una tenencia física personal.

## Stack y comandos
- Vite 8, React 19, TypeScript (estricto), Vitest, Oxlint, Supabase, lightweight-charts.
- Windows y PowerShell; la PC tiene poca RAM.
- Existe `guardar.ps1`: ejecuta test, build, lint, verificación de símbolos, `git add .`, commit y push. No ejecutarlo sin aprobación explícita del usuario.
- `npm run dev` | `npm test` | `npm run build` | `npm run lint`
- Verificación de símbolos: `node scripts/verificar-simbolos.mjs`. Comprueba que los símbolos del catálogo estén en `TRADING` en Binance Spot y, si son apalancables, en Futuros USDⓈ-M.
- Antes de dar una tarea por terminada, `npm test`, `npm run build` y `npm run lint` deben pasar.

## Arquitectura
- `src/engine/`: lógica financiera pura. No importa React ni nada de `src/ui/`. No usa `fetch`, `localStorage`, `Date.now()` ni `Math.random()`: ids y timestamps llegan como parámetros. No muta sus entradas. Incluye Spot (`cartera.ts`), margen aislado (`motor.ts`) y proyección CFD de un solo activo (`proyeccionCfd.ts`).
- `src/ui/`: componentes. No calculan dinero; llaman al motor. Deuda conocida: `valorarCarteraUnificada` y `valorarPortafolioSeguimiento` viven en `src/data/`; no ampliar esa mezcla con cálculos nuevos en la interfaz.
- `tsconfig` usa `verbatimModuleSyntax` y `erasableSyntaxOnly`: usar `import type` y uniones de strings, no `enum`.

## Datos, sesión e idiomas
- `src/data/`: precios, guardado, sincronización, sesión, seguimiento y valoraciones. `supabase/schema.sql`, `supabase/perfiles.sql` y `supabase/portafolios_y_escenarios.sql` son la referencia del esquema.
- `public.carteras` guarda la cartera de simulación; `public.portafolios_seguimiento`, `public.activos_seguimiento` y `public.escenarios_cfd` guardan datos declarados y escenarios. Todas usan RLS por usuario. Los activos y escenarios guardan insumos; las valoraciones y proyecciones se recalculan y no son resultados autoritativos.
- Los textos visibles pasan por `src/i18n.ts` en ambos idiomas; hay un test de traducciones.
- No cambiar las claves `crypto-demo:...` de localStorage ni los nombres de tablas: se perderían datos.
- En el navegador solo se usa la publishable key, desde `.env.local` (no se sube). Nunca usar `service_role`, claves privadas ni API keys de exchanges en el cliente.

## Reglas de simulación
- Solo isolated margin.
- `notional = margin * leverage`; `quantity = notional / entryPrice`.
- PnL Long = `(markPrice - entryPrice) * quantity`. PnL Short = `(entryPrice - markPrice) * quantity`.
- Comisiones sobre el notional de cada operación: maker 0.0002, taker 0.0005 (configurables).
- La comisión de apertura sale del saldo libre, además del margen. La de cierre se descuenta de lo devuelto.
- `maintenanceMarginRate` = 0.005 (configurable). `maxLeverage` = 100.
- Se liquida si `margin + pnl <= quantity * markPrice * (maintenanceMarginRate + takerFeeRate)`.
- Precio de liquidación:
  - Long: `(quantity * entryPrice - margin) / (quantity * (1 - mmr - taker))`
  - Short: `(margin + quantity * entryPrice) / (quantity * (1 + mmr + taker))`
- Al liquidar se pierde todo el margen aislado (simplificación educativa). Nunca se pierde más que margen + comisión de apertura, ni hay saldos negativos.
- `montoDevuelto = max(0, margin + pnlBruto - closeFee)`; `pnlNeto = montoDevuelto - margin - openFee`.
- Sin redondeos intermedios; redondear solo al mostrar. En tests usar `toBeCloseTo`.

## Comprar y mantener (sin apalancamiento)
- Motor separado en `src/engine/cartera.ts` (tipos en `src/engine/cartera-tipos.ts`), exportado desde `src/engine/index.ts`.
- Comisión taker 0.0005 tanto al comprar como al vender.
- `comprarActivo` recibe un monto en dinero: `cantidad = monto / precio`; se paga `monto + comisión` y el costo total del activo aumenta en `monto + comisión`.
- `venderActivo` recibe una cantidad de unidades: importe bruto `cantidad * precio`, comisión `importe bruto * 0.0005`, neto `importe bruto - comisión`. La ganancia realizada es el neto menos el costo vendido.
- El costo total de cada activo incluye las comisiones de compra. Al vender una parte, el costo se reduce en proporción a la cantidad vendida.
- Al vender todo, el activo sale de la cartera, sin restos por decimales.
- `valorCartera` usa los precios actuales: valor de mercado = `cantidad * precio`; ganancia no realizada = `valor de mercado - costo total`; valor total de la cartera = saldo + valor de mercado de los activos.
- Errores: `SALDO_INSUFICIENTE`, `MONTO_INVALIDO`, `PRECIO_INVALIDO`, `CANTIDAD_INVALIDA`, `ACTIVO_INSUFICIENTE`.
- Mismas reglas de pureza, resultado `{ ok, valor | error }` y sin redondeos intermedios que el resto del motor.

## Proyección hipotética CFD (un solo activo)
- Motor separado en `src/engine/proyeccionCfd.ts` (tipos en `src/engine/proyeccionCfd-tipos.ts`), exportado desde `src/engine/index.ts`.
- `proyectarEscenarioCfd` recibe símbolo, moneda, dirección, precio de entrada de referencia, precio de salida hipotético, margen simulado, apalancamiento, horizonte en horas, costos y `versionModelo`. No usa el saldo de la cartera ni ejecuta operaciones.
- `notionalApertura = margenSimulado * apalancamiento`; `cantidad = notionalApertura / precioEntradaReferencia`; `notionalSalida = cantidad * precioSalidaHipotetico`.
- PnL bruto Long = `cantidad * (precioSalidaHipotetico - precioEntradaReferencia)`; Short = `cantidad * (precioEntradaReferencia - precioSalidaHipotetico)`.
- Comisiones sobre el notional de entrada y de salida, respectivamente; financiación simple = `notionalApertura * tasaFinanciacionDiaria * (horizonteHoras / 24)`.
- `pnlNeto = pnlBruto - comisiones - financiacion`; `capitalFinalHipotetico = margenSimulado + pnlNeto`.
- No modela liquidación, spread, financiación variable, impuestos ni protección de saldo negativo; el capital final puede ser negativo. Debe presentarse como resultado condicional, no como predicción.
- La versión actual del modelo es `cfd-educativo-v1` y se guarda como insumo; los resultados se recalculan, no se almacenan como verdad.

## Datos de mercado (Fase 2)
- La liquidación se evalúa con mark price, no con el último precio.
- Binance USDⓈ-M Futures: usar la ruta `/market`, p. ej. `wss://fstream.binance.com/market/ws/btcusdt@markPrice@1s`. Las rutas antiguas `/ws` y `/stream` conectan pero no envían estos datos.
- Para varios activos a la vez se usa un único stream combinado spot (`wss://stream.binance.com:9443/stream?streams=...`) y otro de mark price en `wss://fstream.binance.com/market/stream?streams=...`.

## Multi-activo
- Catálogo único en `src/data/activos.ts`: BTC, ETH, SOL, BNB, ADA, DOT, DOGE, POL y PAXG contra USDT. PAXG pertenece a la categoría `materia-prima` y representa oro tokenizado. Todos los símbolos actuales están marcados `apalancable: true`.
- `usePreciosActivos` vive en `src/data/usePreciosEnVivo.ts` y mantiene los precios de los nueve activos con una sola conexión por tipo de stream (Spot y mark). Cada símbolo guarda su propio precio y actualización; un precio ausente o desactualizado (> 10 s) bloquea solo ese activo.
- `ProveedorCartera` compone los contextos de autenticación, mercado, reloj y cartera privada. Resumen y Actividad usan `useCarteraApp`; Mercado, Operar y Herramientas usan además `useMercadoApp` y `useAhora`. `useCarteraOpcional` permite detectar ausencia de sesión.
- La cartera valora y liquida cada posición solo con el precio de su símbolo. Si falta o está desactualizado el precio de un activo con tenencia, `valorTotal` es `null`, nunca una suma parcial. `calcularDistribucionCartera` agrupa saldo y activos por símbolo.
- Los datos guardados en `crypto-demo:cartera:v2` y la migración desde `crypto-demo:cartera-spot:v1` se conservan sin cambios.
- `scripts/verificar-simbolos.mjs` contrasta el catálogo con `exchangeInfo` de Binance Spot y Futuros USDⓈ-M. No forma parte de `npm test`.

## Interfaz actual
- La navegación de escritorio y móvil incluye Mercados, Operar, Cartera, Herramientas y Perfil; en escritorio se usa un menú lateral desplegable y en móvil una barra inferior fija. La cabecera tiene selector de idioma y acceso. `/inicio` redirige a `/` y `/historial` a `/cartera/actividad`.
- Mercados (`/`) muestra precio Spot, cambio de 24 h y mark price de los nueve activos, con búsqueda y filtros por categoría. El detalle está en `/mercados/:codigo`.
- Operar (`/operar/:simbolo`) permite seleccionar uno de los nueve activos y muestra sus velas Spot (1m, 15m, 1h y 1d), formulario Spot o apalancado y posiciones abiertas de ese símbolo. Cada formulario recibe el precio vigente de su símbolo; la liquidación continúa usando mark price.
- Cartera requiere sesión en modo remoto. Resumen presenta valor total, saldo, distribución y posiciones abiertas; Seguimiento guarda activos declarados con cantidad y costo opcional; Actividad reúne compras y ventas Spot, aperturas, cierres totales y parciales y liquidaciones, filtrables por tipo y activo.
- La cartera de seguimiento y el escenario CFD son datos declarados/hipotéticos: no acreditan titularidad ni son recomendaciones. Si falta un precio vigente en Seguimiento, el total no se calcula parcialmente.
- Herramientas (`/herramientas/proyeccion`) permite calcular el escenario CFD sin iniciar sesión; guardar y cargar escenarios requiere cuenta. No usa el saldo de la cartera ni ejecuta operaciones.
- Cómo funciona (`/informacion`), Privacidad y Términos están en el pie. Hay carga diferida de pantallas, `ErrorBoundary` y aviso de demo centralizado.
- No cambiar el formato, la clave ni el comportamiento de migración de los datos persistidos al añadir pantallas o filtros.

## Rediseño visual (en curso)
Manda sobre cualquier plan de rediseño anterior si hay contradicción.
- Las imágenes de referencia aportan solo estructura y estética: no copiar títulos, cifras, marcas ni funciones.
- Colores: fondo `#0d1814`, menú `#0c1713`, tarjetas `#121d19`, selección `#263b33`, acento `#bdecd6`, bordes `#2a3834`. Sin caramelo ni cobre.
- Ganancia y pérdida usan su verde y rojo, siempre con signo o flecha; el acento menta no significa ganancia.
- La página raíz muestra el mercado: tarjetas de BTC, ETH y SOL con gráfico real de 24 h, y la tabla con sectores, buscador y filtros en alza / en baja.
- Debajo: simulación CFD y saldo total (barra disponible / activos / margen). Los datos de cuenta solo se ven con sesión.
- Menú lateral en escritorio; barra inferior en móvil. Escritorio primero, siempre responsive.
- Iconos: se puede usar `lucide-react`. Ninguna otra dependencia nueva.
- Nunca dibujar gráficos o cifras de ejemplo como si fueran reales.
- Etapa A: colores, menú y mercado. Etapa B (solo tras aprobar la A): simulación y saldo.
- Estado: Etapa A implementada en `codex/redisen-visual-etapa-a`, pendiente de revisión; Etapa B no iniciada.

## Forma de trabajar
- Cambios pequeños, solo de la fase pedida, en una rama propia. `main` publica.
- Preguntar antes de añadir dependencias o cambiar estas reglas.
- **Ningún agente ejecuta `guardar.ps1` ni hace `git push` sin aprobación explícita del usuario.**
- Nunca cambiar el valor esperado de un test solo para que pase: si no cuadra, explicar por qué.
- Commits con formato Conventional Commits.
- Antes de guardar se revisa `git status`.
- Nunca ejecutar SQL que borre o modifique datos. Nunca mostrar claves ni datos de usuarios.

## Equipo de agentes
| Agente | Tarea | Límite |
|---|---|---|
| Copilot (VS Code) | Constructor principal. Único que trabaja con Supabase. | No es su propio auditor |
| Codex | Revisar ramas y escribir planes (`PLAN_*.md`) | No edita código |
| Cline | Segundo constructor: tareas de interfaz medianas y acotadas | Planifica antes de actuar; sin Supabase |
| Kilo | Tareas pequeñas: textos, traducciones, ajustes CSS, un test | Sin motor, datos ni Supabase |
| OpenCode | Activo, con el modelo Muse | |
| Antigravity y DeepSeek Harness | En pausa (sin tokens) | |

Fuera del editor: Claude (navegador) dirige y revisa lo subido a GitHub; ChatGPT acompaña y lo releva cuando se queda sin cupo; Gemini es suplente.

## Cómo ahorrar tokens
- Una tarea, un agente. No pedir a dos que analicen lo mismo.
- Solo un agente escribe en cada carpeta a la vez.
- Leer este archivo y después solo los archivos de la tarea, no todo el repositorio.
- Cada orden dice objetivo, qué no tocar y cómo comprobar que terminó.
- Si un agente se traba: no revertir; revisar `git status` y continuar desde ahí.
- Informes cortos: archivos cambiados, salida de las comprobaciones, pendientes y lo no comprobado.
- Al terminar una etapa, actualizar "Estado actual" para que otro agente o chat pueda continuar.
