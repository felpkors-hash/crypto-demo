# EyesFX

EyesFX es una app educativa de simulación de paper trading cripto con apalancamiento. Sin dinero real, sin órdenes reales, sin claves de API de exchanges. Responde y documenta en español.

## Visión del producto
- Cartera de inversión demostrativa: dinero ficticio, precios reales.
- Dos tipos de operación: apalancada (isolated margin) y comprar y mantener activos, sin apalancamiento.
- Cada persona entra con su usuario y ve su cartera desde cualquier dispositivo (Fase 3, con backend).
- La Fase 1 construye solo el motor apalancado. Comprar y mantener se añade después, también en `src/engine/`.

## Stack y comandos
- Vite 8, React 19, TypeScript (estricto), Vitest, Oxlint.
- `npm run dev` | `npm test` | `npm run build` | `npm run lint`
- Antes de dar una tarea por terminada, `npm test`, `npm run build` y `npm run lint` deben pasar.

## Arquitectura
- `src/engine/`: lógica financiera pura. No importa React ni nada de `src/ui/`. No usa `fetch`, `localStorage`, `Date.now()` ni `Math.random()`: ids y timestamps llegan como parámetros. No muta sus entradas.
- `src/ui/`: componentes. No calculan dinero; llaman al motor.
- `tsconfig` usa `verbatimModuleSyntax` y `erasableSyntaxOnly`: usar `import type` y uniones de strings, no `enum`.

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
- Solo un agente edita código a la vez.
- Codex y Kilo no editan.
- Antes de guardar se revisa `git status`.
- Nunca ejecutar SQL que borre o modifique datos.
- Nunca mostrar claves ni datos de usuarios.
- `git push` solo con aprobación del usuario.
