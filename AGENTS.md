# EyesFX

EyesFX (antes crypto-demo) es una app educativa de simulación y análisis de inversiones: dinero ficticio y precios reales. Sin dinero real, sin órdenes reales, sin claves de API de exchanges. Responde y documenta en español.

Publicada en Vercel: cada `git push` a `main` se publica solo.

## Estado actual (28/12/2026)
Funciona:
- Motor apalancado (isolated margin) y motor de comprar y mantener.
- BTC, ETH, SOL, BNB, ADA, DOT, DOGE, POL y PAXG contra USDT (criptomonedas y materia prima): precios en vivo, mark price y gráfico de velas.
- Pantallas Inicio, Mercados, Operar e Historial.
- Supabase: inicio de sesión, tablas `carteras` y `perfiles` con RLS, control por `version`. Sin sesión se ven precios y gráficos, pero no se puede operar.
- Registro con nombre, apellido, contacto, fecha de nacimiento (mayores de 18) y confirmación de contraseña; "Mi perfil".
- Español y portugués de Brasil.
- `vercel.json` con cabeceras de seguridad y rewrite SPA (publicado en Vercel).
- Build dividido en chunks (vendor-charts, vendor-react, vendor-supabase); chunk inicial por debajo de 500 kB.

Pendiente:
- Liquidaciones ocurridas con la app cerrada (ver `PLAN_LIQUIDACIONES.md`).
- Validar saldos y precios en el servidor: hoy un usuario puede editar su propia cartera.
- Recuperar contraseña y correo SMTP.
- Selector de idioma más cuidado, sección "Cómo funciona" y aviso de demo centralizado (manteniendo la advertencia de apalancamiento).
- Más mercados (metales, energía, acciones, divisas).

## Stack y comandos
- Vite 8, React 19, TypeScript (estricto), Vitest, Oxlint, Supabase, lightweight-charts.
- Windows y PowerShell; la PC tiene poca RAM.
- Guardar y publicar: `.\guardar.ps1 "mensaje"` (test, build, lint, commit y push).
- `npm run dev` | `npm test` | `npm run build` | `npm run lint`
- Antes de dar una tarea por terminada, `npm test`, `npm run build` y `npm run lint` deben pasar.

## Arquitectura
- `src/engine/`: lógica financiera pura. No importa React ni nada de `src/ui/`. No usa `fetch`, `localStorage`, `Date.now()` ni `Math.random()`: ids y timestamps llegan como parámetros. No muta sus entradas.
- `src/ui/`: componentes. No calculan dinero; llaman al motor.
- `tsconfig` usa `verbatimModuleSyntax` y `erasableSyntaxOnly`: usar `import type` y uniones de strings, no `enum`.

## Datos, sesión e idiomas
- `src/data/`: precios, guardado, sincronización y sesión. `supabase/schema.sql` y `supabase/perfiles.sql` son la referencia del esquema.
- Los textos visibles pasan por `src/i18n.ts` en ambos idiomas; hay un test de traducciones.
- No cambiar las claves `crypto-demo:...` de localStorage ni los nombres de tablas: se perderían datos.
- En el navegador solo se usa la publishable key, desde `.env.local` (no se sube).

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

## Datos de mercado (Fase 2)
- La liquidación se evalúa con mark price, no con el último precio.
- Binance USDⓈ-M Futures: usar la ruta `/market`, p. ej. `wss://fstream.binance.com/market/ws/btcusdt@markPrice@1s`. Las rutas antiguas `/ws` y `/stream` conectan pero no envían estos datos.
- Para varios activos a la vez se usa un único stream combinado spot (`wss://stream.binance.com:9443/stream?streams=...`) y otro de mark price en `wss://fstream.binance.com/market/stream?streams=...`.

## Multi-activo (Fase 4, pasos 1 y 2)
- Catálogo único en `src/data/activos.ts`: BTC, ETH, SOL y BNB contra USDT.
- `usePreciosActivos` mantiene los precios de los cuatro activos con una sola conexión por tipo de stream. Cada símbolo guarda su propio precio y actualización; un precio ausente o desactualizado (> 10 s) bloquea solo ese activo.
- `ProveedorCartera` es dueño de precios, cartera, reloj y liquidaciones automáticas; las pantallas consumen `useCarteraApp`.
- La cartera valora y liquida cada posición solo con el precio de su símbolo. Si falta o está desactualizado el precio de un activo con tenencia, `valorTotal` es `null`, nunca una suma parcial. `calcularDistribucionCartera` agrupa saldo y activos por símbolo.
- Los datos guardados en `crypto-demo:cartera:v2` y la migración desde `crypto-demo:cartera-spot:v1` se conservan sin cambios.

## Interfaz multi-activo (Fase 4, pasos 3, 4 y 5)
- La navegación incluye Inicio, Mercados, Operar e Historial; en móvil se muestra como barra inferior fija.
- Inicio presenta el valor total unificado, el saldo y la distribución de los activos del catálogo, además de las posiciones abiertas. Si faltan precios vigentes para activos con tenencia, el valor total no se calcula parcialmente.
- Mercados muestra el precio Spot, la variación porcentual de 24 horas del ticker Binance y el mark price de BTC, ETH, SOL y BNB. La variación de 24 h se presenta directamente, sin modificar precios ni cálculos del motor.
- Operar permite seleccionar uno de los cuatro activos y muestra sus velas Spot, formulario Spot o apalancado, y las posiciones abiertas de ese símbolo. Cada formulario recibe el precio vigente de su propio símbolo; la liquidación continúa usando mark price.
- El historial reúne compras y ventas Spot, aperturas, cierres totales y parciales y liquidaciones. Se puede filtrar por tipo de operación y activo.
- No cambiar el formato, la clave ni el comportamiento de migración de los datos persistidos al añadir pantallas o filtros.

## Forma de trabajar
- Cambios pequeños, solo de la fase pedida.
- Preguntar antes de añadir dependencias, cambiar estas reglas o hacer `git push`.
- Nunca cambiar el valor esperado de un test solo para que pase: si no cuadra, explicar por qué.
- Commits con formato Conventional Commits.

## Equipo de agentes
- Copilot (VS Code): constructor principal. Es quien edita código.
- Codex (VS Code): analiza y revisa. No edita código; solo puede crear documentos `PLAN_*.md` cuando se le pida.
- Antigravity: tareas profundas y poco frecuentes, porque tiene poco cupo.
- OpenCode y Kilo: sin tareas asignadas; se pueden reactivar.
- El chat de Claude prioriza, escribe las instrucciones y revisa desde GitHub.
- Solo un agente edita código a la vez.
- Antes de guardar se revisa `git status`.
- Nunca ejecutar SQL que borre o modifique datos.
- Nunca mostrar claves ni datos de usuarios.
- `git push` solo con aprobación del usuario.
