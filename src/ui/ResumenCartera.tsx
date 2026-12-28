import { useState } from 'react'
import { ACTIVOS, esSimboloActivo, obtenerActivo } from '../data/activos'
import { useCarteraApp } from '../data/contextoCartera'
import { useAhora } from '../data/contextoReloj'
import { useMercadoApp } from '../data/contextoMercado'
import { calcularPnL } from '../engine'
import {
  calcularDistribucionCartera,
  valorarCarteraUnificada,
} from '../data/carteraUnificada'
import type { OperacionLiquidacion } from '../data/carteraUnificada'
import { obtenerPrecioVigente } from '../data/precios'
import { traducirMensaje } from '../i18n'
import {
  formatearCantidadActivo,
  formatearGanancia,
  formatearPorcentaje,
  formatearUsdt,
} from './formato'
import {
  claseValor,
  explicarLiquidacion,
  mensajeErrorApalancado,
} from './mensajes'
import { useIdioma } from './contextoIdioma'
import { Enlace } from './navegacion'

function claveLiquidacion(operacion: OperacionLiquidacion): string {
  return `${operacion.posicion.id}:${operacion.timestamp}`
}

export function ResumenCartera() {
  const {
    estado,
    guardando,
    cargandoCartera,
    reiniciar,
  } = useCarteraApp()
  const { spot, mark } = useMercadoApp()
  const ahora = useAhora()
  const { idioma, t } = useIdioma()
  const [confirmandoReinicio, setConfirmandoReinicio] = useState(false)
  const [errorReinicio, setErrorReinicio] = useState<string | null>(null)
  const [liquidacionesVistas, setLiquidacionesVistas] = useState<Set<string>>(
    () =>
      new Set(
        estado.operacionesApalancadas
          .filter(
            (operacion): operacion is OperacionLiquidacion =>
              operacion.tipo === 'liquidacion' &&
              operacion.origen === 'automatica',
          )
          .map(claveLiquidacion),
      ),
  )
  const precios = { spot, mark }
  const valoracion = valorarCarteraUnificada(estado, precios, ahora)
  const distribucion = calcularDistribucionCartera(estado, precios, ahora)
  const pnlTotal =
    valoracion.gananciaSpotNoRealizada !== null &&
    valoracion.pnlPosiciones !== null
      ? valoracion.gananciaSpotNoRealizada + valoracion.pnlPosiciones
      : null
  const liquidacionesAutomaticas = estado.operacionesApalancadas.filter(
    (operacion): operacion is OperacionLiquidacion =>
      operacion.tipo === 'liquidacion' && operacion.origen === 'automatica',
  )
  const liquidaciones = liquidacionesAutomaticas.filter(
    (operacion) => !liquidacionesVistas.has(claveLiquidacion(operacion)),
  )

  async function confirmarReinicio(): Promise<void> {
    const resultado = await reiniciar()
    if (!resultado.ok) {
      setErrorReinicio(mensajeErrorApalancado(resultado.error))
      return
    }
    setErrorReinicio(null)
    setLiquidacionesVistas(new Set())
    setConfirmandoReinicio(false)
  }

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
    <>
      <div className="resumen-cartera__acciones">
        <div className="cartera__reinicio">
          {!confirmandoReinicio ? (
            <button
              type="button"
              className="boton boton--peligro"
              onClick={() => setConfirmandoReinicio(true)}
            >
              {t('Reiniciar cartera')}
            </button>
          ) : (
            <div className="cartera__confirmacion" role="alert">
              <p>
                {t(
                  '¿Reiniciar la cartera? Se restaurarán 10.000 USDT y se borrarán los activos Spot, las posiciones apalancadas y todos los historiales.',
                )}
              </p>
              <div className="cartera__confirmacion-acciones">
                <button
                  type="button"
                  className="boton boton--peligro"
                  disabled={guardando || cargandoCartera}
                  onClick={() => void confirmarReinicio()}
                >
                  {guardando ? t('Guardando…') : t('Sí, reiniciar')}
                </button>
                <button
                  type="button"
                  className="boton boton--secundario"
                  onClick={() => {
                    setConfirmandoReinicio(false)
                    setErrorReinicio(null)
                  }}
                >
                  {t('Cancelar')}
                </button>
              </div>
              {errorReinicio !== null && (
                <p className="operacion__error" role="alert">
                  {traducirMensaje(errorReinicio, idioma)}
                </p>
              )}
            </div>
          )}
        </div>
      </div>

      {liquidaciones.length > 0 && (
        <div className="cartera__liquidaciones" role="alert">
          <div className="cartera__liquidaciones-texto">
            <strong>{t('Liquidación automática')}</strong>
            <ul>
              {liquidaciones.map((liquidacion, indice) => (
                <li
                  key={`${liquidacion.posicion.id}-${liquidacion.timestamp}-${indice}`}
                >
                  {traducirMensaje(
                    explicarLiquidacion(liquidacion),
                    idioma,
                  )}
                </li>
              ))}
            </ul>
          </div>
          <button
            type="button"
            className="boton boton--secundario"
            onClick={() =>
              setLiquidacionesVistas(
                new Set(liquidacionesAutomaticas.map(claveLiquidacion)),
              )
            }
          >
            {t('Entendido')}
          </button>
        </div>
      )}

      <section
        className="home-total"
        aria-label={t('Resumen de la cartera')}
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
          <div className="home-total__actions">
            <Enlace
              ruta={{ nombre: 'operar', simbolo: 'BTCUSDT' }}
              className="boton boton--primario"
            >
              {t('Operar')}
            </Enlace>
            <Enlace
              ruta={{ nombre: 'mercados' }}
              className="boton boton--secundario"
            >
              {t('Ver mercados')}
            </Enlace>
          </div>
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
            <span className="asset-mark asset-mark--cash" aria-hidden="true">
              ＄
            </span>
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
                  aria-hidden="true"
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
                      aria-hidden="true"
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
                  {simboloActivo && (
                    <Enlace
                      ruta={{ nombre: 'operar', simbolo: simboloActivo }}
                      className="market-row__action position-summary__action"
                    >
                      {t('Gestionar')}
                    </Enlace>
                  )}
                </li>
              )
            })}
          </ul>
        )}
      </section>
    </>
  )
}
