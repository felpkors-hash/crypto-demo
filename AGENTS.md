# crypto-demo

App educativa de paper trading cripto con apalancamiento. Sin dinero real, sin órdenes reales, sin claves de API de exchanges. Responde y documenta en español.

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

## Datos de mercado (Fase 2)
- La liquidación se evalúa con mark price, no con el último precio.
- Binance USDⓈ-M Futures: usar la ruta `/market`, p. ej. `wss://fstream.binance.com/market/ws/btcusdt@markPrice@1s`. Las rutas antiguas `/ws` y `/stream` conectan pero no envían estos datos.

## Forma de trabajar
- Cambios pequeños, solo de la fase pedida.
- Preguntar antes de añadir dependencias, cambiar estas reglas o hacer `git push`.
- Nunca cambiar el valor esperado de un test solo para que pase: si no cuadra, explicar por qué.
- Commits con formato Conventional Commits.
