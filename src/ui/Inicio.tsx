import { ACTIVOS, esSimboloActivo, obtenerActivo } from '../data/activos'
import { calcularPnL } from '../engine'
import { useCarteraApp } from '../data/contextoCartera'
import { calcularDistribucionCartera, valorarCarteraUnificada } from '../data/carteraUnificada'
import { obtenerPrecioVigente } from '../data/precios'
import { formatearCantidadActivo, formatearGanancia, formatearUsdt } from './formato'
import { claseValor } from './mensajes'

export function Inicio() {
  const { estado, spot, mark, ahora } = useCarteraApp()
  const precios = { spot, mark }
  const valoracion = valorarCarteraUnificada(estado, precios, ahora)
  const distribucion = calcularDistribucionCartera(estado, precios, ahora)

  return (
    <main className="app-content inicio">
      <header className="screen-heading">
        <p className="screen-kicker">Cartera demostrativa</p>
        <h1>Inicio</h1>
      </header>
      <section className="home-total" aria-label="Valor total de la cartera">
        <p>Valor total</p>
        <strong>{valoracion.valorTotal === null ? '—' : `${formatearUsdt(valoracion.valorTotal)} USDT`}</strong>
        <span>Saldo disponible: {formatearUsdt(estado.cartera.saldo)} USDT</span>
      </section>

      <section className="screen-card" aria-labelledby="distribucion-titulo">
        <div className="screen-card__heading">
          <div>
            <p className="screen-kicker">Asignación actual</p>
            <h2 id="distribucion-titulo">Distribución por activo</h2>
          </div>
          {valoracion.valorTotal === null && <span className="muted">Esperando precios actualizados</span>}
        </div>
        <ul className="allocation-list">
          <li>
            <span className="asset-mark asset-mark--cash">＄</span>
            <span className="allocation-name"><strong>Saldo</strong><small>USDT disponible</small></span>
            <span className="allocation-value">{formatearUsdt(distribucion.saldo)} USDT</span>
            <span className="allocation-share">{distribucion.porcentajeSaldo === null ? '—' : `${distribucion.porcentajeSaldo.toFixed(1)} %`}</span>
          </li>
          {ACTIVOS.map((activo) => {
            const fila = distribucion.activos.find((item) => item.simbolo === activo.simbolo)
            return (
              <li key={activo.simbolo}>
                <span className={`asset-mark asset-mark--${activo.codigo.toLowerCase()}`}>{activo.codigo.slice(0, 1)}</span>
                <span className="allocation-name"><strong>{activo.codigo}</strong><small>{activo.nombre}</small></span>
                <span className="allocation-value">{fila?.valorTotal === null || fila?.valorTotal === undefined ? '—' : `${formatearUsdt(fila.valorTotal)} USDT`}</span>
                <span className="allocation-share">{fila?.porcentaje === null || fila?.porcentaje === undefined ? '—' : `${fila.porcentaje.toFixed(1)} %`}</span>
              </li>
            )
          })}
        </ul>
      </section>

      <section className="screen-card" aria-labelledby="posiciones-inicio-titulo">
        <div className="screen-card__heading">
          <div>
            <p className="screen-kicker">Futuros · margen aislado</p>
            <h2 id="posiciones-inicio-titulo">Posiciones abiertas</h2>
          </div>
          <span className="muted">{estado.posiciones.length} activas</span>
        </div>
        {estado.posiciones.length === 0 ? (
          <p className="empty-state">Todavía no tienes posiciones apalancadas.</p>
        ) : (
          <ul className="position-summary">
            {estado.posiciones.map((posicion) => {
              const activo = obtenerActivo(posicion.simbolo)
              const precioMark = esSimboloActivo(posicion.simbolo)
                ? obtenerPrecioVigente(mark[posicion.simbolo], ahora)
                : null
              const pnl = precioMark === null ? null : calcularPnL(posicion, precioMark)
              return (
                <li key={posicion.id}>
                  <div className="position-summary__name">
                    <strong>{activo?.codigo ?? posicion.simbolo}</strong>
                    <span className={`position-direction position-direction--${posicion.lado}`}>{posicion.lado === 'long' ? 'Long' : 'Short'} · {posicion.leverage}x</span>
                  </div>
                  <span>{formatearUsdt(posicion.margin)} USDT margen</span>
                  <span className={pnl === null ? 'muted' : claseValor(pnl)}>{pnl === null ? '—' : `${formatearGanancia(pnl)} USDT`}</span>
                  <span>{formatearCantidadActivo(posicion.quantity, activo?.decimalesCantidad ?? 8)} {activo?.codigo ?? ''}</span>
                </li>
              )
            })}
          </ul>
        )}
      </section>
    </main>
  )
}
