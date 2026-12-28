import { ACTIVOS, esSimboloActivo, obtenerActivo } from '../data/activos'
import type { SimboloActivo } from '../data/activos'
import { supabase } from '../data/supabase'
import { calcularPnL } from '../engine'
import { useCarteraApp } from '../data/contextoCartera'
import {
  calcularDistribucionCartera,
  valorarCarteraUnificada,
} from '../data/carteraUnificada'
import { obtenerPrecioVigente } from '../data/precios'
import {
  formatearCantidadActivo,
  formatearGanancia,
  formatearPorcentaje,
  formatearUsdt,
} from './formato'
import { claseValor } from './mensajes'
import { useIdioma } from './contextoIdioma'
import { usePortafolioSeguimiento } from '../data/usePortafolioSeguimiento'
import { PanelCarteraSeguimiento } from './PanelCarteraSeguimiento'
import { PanelEscenariosCfd } from './PanelEscenariosCfd'

type Props = {
  onIrMercados?: () => void
  onOperar?: (simbolo: SimboloActivo) => void
}

export function Inicio({ onIrMercados, onOperar }: Props) {
  const contexto = useCarteraApp()
  const { estado, spot, mark, ahora, auth } = contexto
  const { t } = useIdioma()
  const seguimiento = usePortafolioSeguimiento(
    supabase,
    auth.usuario?.id ?? null,
    auth.cargando,
  )
  const precios = { spot, mark }
  const valoracion = valorarCarteraUnificada(estado, precios, ahora)
  const distribucion = calcularDistribucionCartera(estado, precios, ahora)
  const pnlTotal =
    valoracion.gananciaSpotNoRealizada !== null &&
    valoracion.pnlPosiciones !== null
      ? valoracion.gananciaSpotNoRealizada + valoracion.pnlPosiciones
      : null

  const segmentos = [
    {
      clave: 'cash',
      etiqueta: t('Saldo'),
      porcentaje: distribucion.porcentajeSaldo,
      clase: 'allocation-bar__seg--cash',
    },
    ...ACTIVOS.map((activo) => {
      const fila = distribucion.activos.find(
        (item) => item.simbolo === activo.simbolo,
      )
      return {
        clave: activo.simbolo,
        etiqueta: activo.codigo,
        porcentaje: fila?.porcentaje ?? null,
        clase: `allocation-bar__seg--${activo.codigo.toLowerCase()}`,
      }
    }),
  ].filter(
    (segmento): segmento is {
      clave: string
      etiqueta: string
      porcentaje: number
      clase: string
    } => segmento.porcentaje !== null && segmento.porcentaje > 0,
  )

  return (
    <main className="app-content inicio">
      <header className="screen-heading">
        <p className="screen-kicker">{t('Resumen de la cartera')}</p>
        <h1>{t('Inicio')}</h1>
      </header>

      <PanelCarteraSeguimiento
        auth={auth}
        spot={spot}
        ahora={ahora}
        seguimiento={seguimiento}
      />

      <PanelEscenariosCfd
        auth={auth}
        spot={spot}
        ahora={ahora}
        seguimiento={seguimiento}
      />

      <section
        className="screen-card legacy-simulation"
        aria-labelledby="simulacion-existente-titulo"
      >
        <header className="screen-card__heading">
          <div>
            <p className="screen-kicker">{t('Simulación existente')}</p>
            <h2 id="simulacion-existente-titulo">{t('Simulación existente')}</h2>
          </div>
          <p>{t('Esta cartera conserva el saldo y las operaciones simuladas de la app.')}</p>
        </header>
      </section>

      <section
        className="home-total"
        aria-label={t('Valor total de la cartera')}
      >
        <div className="home-total__main">
          <div>
            <p>{t('Valor total')}</p>
            <strong>
              {valoracion.valorTotal === null
                ? '—'
                : `${formatearUsdt(valoracion.valorTotal)} USDT`}
            </strong>
          </div>
          {(onIrMercados || onOperar) && (
            <div className="home-total__actions">
              {onOperar && (
                <button
                  type="button"
                  className="boton boton--primario"
                  onClick={() => onOperar('BTCUSDT')}
                >
                  {t('Operar')}
                </button>
              )}
              {onIrMercados && (
                <button
                  type="button"
                  className="boton boton--secundario"
                  onClick={onIrMercados}
                >
                  {t('Ver mercados')}
                </button>
              )}
            </div>
          )}
        </div>

        <dl className="home-metrics">
          <div>
            <dt>{t('Saldo disponible')}</dt>
            <dd>{formatearUsdt(estado.cartera.saldo)} USDT</dd>
          </div>
          <div>
            <dt>{t('Valor Spot')}</dt>
            <dd>
              {valoracion.valorSpot === null
                ? '—'
                : `${formatearUsdt(valoracion.valorSpot)} USDT`}
            </dd>
          </div>
          <div>
            <dt>{t('Valor apalancado')}</dt>
            <dd>
              {valoracion.valorPosiciones === null
                ? '—'
                : `${formatearUsdt(valoracion.valorPosiciones)} USDT`}
            </dd>
          </div>
          <div>
            <dt>{t('PnL no realizado')}</dt>
            <dd className={pnlTotal === null ? 'muted' : claseValor(pnlTotal)}>
              {pnlTotal === null ? '—' : `${formatearGanancia(pnlTotal)} USDT`}
            </dd>
          </div>
        </dl>
      </section>

      <section className="screen-card" aria-labelledby="distribucion-titulo">
        <div className="screen-card__heading">
          <div>
            <p className="screen-kicker">{t('Asignación actual')}</p>
            <h2 id="distribucion-titulo">{t('Distribución por activo')}</h2>
          </div>
          {valoracion.valorTotal === null && (
            <span className="muted">
              {t('Esperando precios actualizados')}
            </span>
          )}
        </div>

        {segmentos.length > 0 && (
          <div
            className="allocation-bar"
            role="img"
            aria-label={segmentos
              .map(
                (s) =>
                  `${s.etiqueta} ${formatearPorcentaje(s.porcentaje, 1)} %`,
              )
              .join(', ')}
          >
            {segmentos.map((segmento) => (
              <span
                key={segmento.clave}
                className={`allocation-bar__seg ${segmento.clase}`}
                style={{ width: `${segmento.porcentaje}%` }}
                title={`${segmento.etiqueta}: ${formatearPorcentaje(segmento.porcentaje, 1)} %`}
              />
            ))}
          </div>
        )}

        <ul className="allocation-list">
          <li>
            <span className="asset-mark asset-mark--cash">＄</span>
            <span className="allocation-name">
              <strong>{t('Saldo')}</strong>
              <small>{t('USDT disponible')}</small>
            </span>
            <span className="allocation-value">
              {formatearUsdt(distribucion.saldo)} USDT
            </span>
            <span className="allocation-share">
              {distribucion.porcentajeSaldo === null
                ? '—'
                : `${formatearPorcentaje(distribucion.porcentajeSaldo, 1)} %`}
            </span>
          </li>
          {ACTIVOS.map((activo) => {
            const fila = distribucion.activos.find(
              (item) => item.simbolo === activo.simbolo,
            )
            return (
              <li key={activo.simbolo}>
                <span
                  className={`asset-mark asset-mark--${activo.codigo.toLowerCase()}`}
                >
                  {activo.codigo.slice(0, 1)}
                </span>
                <span className="allocation-name">
                  <strong>{activo.codigo}</strong>
                  <small>{activo.nombre}</small>
                </span>
                <span className="allocation-value">
                  {fila?.valorTotal === null || fila?.valorTotal === undefined
                    ? '—'
                    : `${formatearUsdt(fila.valorTotal)} USDT`}
                </span>
                <span className="allocation-share">
                  {fila?.porcentaje === null || fila?.porcentaje === undefined
                    ? '—'
                    : `${formatearPorcentaje(fila.porcentaje, 1)} %`}
                </span>
              </li>
            )
          })}
        </ul>
      </section>

      <section
        className="screen-card"
        aria-labelledby="posiciones-inicio-titulo"
      >
        <div className="screen-card__heading">
          <div>
            <p className="screen-kicker">{t('Futuros · margen aislado')}</p>
            <h2 id="posiciones-inicio-titulo">{t('Posiciones abiertas')}</h2>
          </div>
          <span className="muted">
            {estado.posiciones.length}{' '}
            {t(estado.posiciones.length === 1 ? 'activa' : 'activas')}
          </span>
        </div>
        {estado.posiciones.length === 0 ? (
          <p className="empty-state">
            {t('Todavía no tienes posiciones apalancadas.')}
          </p>
        ) : (
          <ul className="position-summary">
            {estado.posiciones.map((posicion) => {
              const activo = obtenerActivo(posicion.simbolo)
              const simboloActivo = esSimboloActivo(posicion.simbolo)
                ? posicion.simbolo
                : null
              const precioMark = simboloActivo
                ? obtenerPrecioVigente(mark[simboloActivo], ahora)
                : null
              const pnl =
                precioMark === null ? null : calcularPnL(posicion, precioMark)
              return (
                <li key={posicion.id}>
                  <div className="position-summary__name">
                    <span
                      className={`asset-mark asset-mark--sm asset-mark--${(activo?.codigo ?? 'btc').toLowerCase()}`}
                    >
                      {(activo?.codigo ?? posicion.simbolo).slice(0, 1)}
                    </span>
                    <strong>{activo?.codigo ?? posicion.simbolo}</strong>
                    <span
                      className={`position-direction position-direction--${posicion.lado}`}
                    >
                      {posicion.lado === 'long' ? 'Long' : 'Short'} ·{' '}
                      {posicion.leverage}x
                    </span>
                  </div>
                  <span>
                    {formatearUsdt(posicion.margin)} {t('USDT margen')}
                  </span>
                  <span className={pnl === null ? 'muted' : claseValor(pnl)}>
                    {pnl === null ? '—' : `${formatearGanancia(pnl)} USDT`}
                  </span>
                  <span>
                    {formatearCantidadActivo(
                      posicion.quantity,
                      activo?.decimalesCantidad ?? 8,
                    )}{' '}
                    {activo?.codigo ?? ''}
                  </span>
                  {onOperar && simboloActivo && (
                    <button
                      type="button"
                      className="market-row__action position-summary__action"
                      onClick={() => onOperar(simboloActivo)}
                    >
                      {t('Gestionar')}
                    </button>
                  )}
                </li>
              )
            })}
          </ul>
        )}
      </section>
    </main>
  )
}
