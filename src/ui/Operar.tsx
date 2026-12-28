import { useState } from 'react'
import { ACTIVOS } from '../data/activos'
import type { SimboloActivo } from '../data/activos'
import { useCarteraApp } from '../data/contextoCartera'
import { INTERVALOS_VELA } from '../data/binance'
import { obtenerPrecioVigente } from '../data/precios'
import type { IntervaloVela } from '../data/tipos'
import { useVelas } from '../data/useVelas'
import { GraficoVelas } from './GraficoVelas'
import { PanelApalancamiento } from './PanelApalancamiento'
import { PanelSpot } from './PanelSpot'
import { formatearPorcentaje, formatearPrecio } from './formato'
import { useIdioma } from './contextoIdioma'
import { traducirMensaje } from '../i18n'

export function Operar({
  simbolo,
  onSimbolo,
}: {
  simbolo: SimboloActivo
  onSimbolo: (simbolo: SimboloActivo) => void
}) {
  const {
    estado,
    spot,
    mark,
    ahora,
    guardando,
    cargandoCartera,
    comprar,
    vender,
    abrir,
    cerrar,
    cerrarParcial,
  } = useCarteraApp()
  const [intervalo, setIntervalo] = useState<IntervaloVela>('1m')
  const [modo, setModo] = useState<'spot' | 'apalancamiento'>('spot')
  const { idioma, t } = useIdioma()
  const activo = ACTIVOS.find((item) => item.simbolo === simbolo) ?? ACTIVOS[0]
  const precioSpotVigente = obtenerPrecioVigente(spot[simbolo], ahora)
  const precioMarkVigente = obtenerPrecioVigente(mark[simbolo], ahora)
  const velas = useVelas(intervalo, simbolo)

  return (
    <main className="app-content operating-screen">
      <header className="screen-heading">
        <p className="screen-kicker">{t('Precios en vivo · cartera ficticia')}</p>
        <h1>{t('Operar')}</h1>
      </header>
      <div className="asset-picker" role="group" aria-label={t('Seleccionar activo')}>
        {ACTIVOS.map((opcion) => {
          const precioOpcion = obtenerPrecioVigente(spot[opcion.simbolo], ahora)
          const cambioOpcion = spot[opcion.simbolo].cambio24h
          return (
            <button
              key={opcion.simbolo}
              type="button"
              className={
                simbolo === opcion.simbolo
                  ? 'asset-picker__button is-active'
                  : 'asset-picker__button'
              }
              aria-pressed={simbolo === opcion.simbolo}
              onClick={() => onSimbolo(opcion.simbolo)}
            >
              <span className="asset-picker__top">
                <span
                  className={`asset-mark asset-mark--sm asset-mark--${opcion.codigo.toLowerCase()}`}
                >
                  {opcion.codigo.slice(0, 1)}
                </span>
                <strong>{opcion.codigo}</strong>
                <span className="asset-picker__pair">{opcion.par}</span>
              </span>
              <span className="asset-picker__meta">
                <span>
                  {precioOpcion === null
                    ? '—'
                    : `${formatearPrecio(precioOpcion)}`}
                </span>
                {cambioOpcion !== undefined && cambioOpcion !== null && (
                  <small
                    className={
                      cambioOpcion >= 0 ? 'value-positive' : 'value-negative'
                    }
                  >
                    {cambioOpcion >= 0 ? '+' : ''}
                    {formatearPorcentaje(cambioOpcion)} %
                  </small>
                )}
              </span>
            </button>
          )
        })}
      </div>
      <section className="grafico screen-chart" aria-labelledby="operar-chart-title">
        <header className="grafico__cabecera">
          <div>
            <h2 id="operar-chart-title">{activo.par}</h2>
            <p className="grafico__subtitulo">
              {t('Precio spot:')}{' '}
              {precioSpotVigente === null
                ? '—'
                : `${formatearPrecio(precioSpotVigente)} USDT`}
              <span className="chart-sub-sep" aria-hidden="true">
                ·
              </span>
              {t('Mark price:')}{' '}
              {precioMarkVigente === null
                ? '—'
                : `${formatearPrecio(precioMarkVigente)} USDT`}
            </p>
          </div>
          <div className="grafico__controles">
            <div
              className="intervalos"
              role="group"
              aria-label={t('Intervalo de velas')}
            >
              {INTERVALOS_VELA.map((valor) => (
                <button
                  key={valor}
                  type="button"
                  className={`intervalos__boton${
                    valor === intervalo ? ' intervalos__boton--activo' : ''
                  }`}
                  aria-pressed={valor === intervalo}
                  onClick={() => setIntervalo(valor)}
                >
                  {valor}
                </button>
              ))}
            </div>
          </div>
        </header>
        <div className="grafico__cuerpo">
          <GraficoVelas
            velas={velas.velas}
            intervalo={intervalo}
            simbolo={simbolo}
            locale={idioma === 'pt-BR' ? 'pt-BR' : 'es-ES'}
            idioma={idioma}
          />
          {velas.estadoCarga === 'cargando' && (
            <div className="grafico__overlay" role="status">
              {t('Cargando velas de {codigo}…', { codigo: activo.codigo })}
            </div>
          )}
          {velas.estadoCarga === 'error' && (
            <div className="grafico__overlay" role="alert">
              <p>{traducirMensaje(velas.error ?? '', idioma)}</p>
              <button
                type="button"
                className="grafico__reintentar"
                onClick={velas.reintentar}
              >
                {t('Reintentar')}
              </button>
            </div>
          )}
        </div>
      </section>
      <div className="trade-mode" role="tablist" aria-label={t('Tipo de operación')}>
        <button
          type="button"
          role="tab"
          aria-selected={modo === 'spot'}
          className={
            modo === 'spot' ? 'trade-mode__tab is-active' : 'trade-mode__tab'
          }
          onClick={() => setModo('spot')}
        >
          Spot
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={modo === 'apalancamiento'}
          className={
            modo === 'apalancamiento'
              ? 'trade-mode__tab is-active'
              : 'trade-mode__tab'
          }
          onClick={() => setModo('apalancamiento')}
        >
          {t('Apalancamiento')}
        </button>
      </div>
      <section className="screen-card trade-card" role="tabpanel">
        {modo === 'spot' ? (
          <PanelSpot
            key={simbolo}
            simbolo={simbolo}
            mostrarHistorial={false}
            guardando={guardando}
            cargandoCartera={cargandoCartera}
            estado={estado}
            spot={spot[simbolo]}
            ahora={ahora}
            comprar={comprar}
            vender={vender}
          />
        ) : (
          <PanelApalancamiento
            key={simbolo}
            simbolo={simbolo}
            mostrarHistorial={false}
            guardando={guardando}
            cargandoCartera={cargandoCartera}
            estado={estado}
            mark={mark[simbolo]}
            ahora={ahora}
            abrir={abrir}
            cerrar={cerrar}
            cerrarParcial={cerrarParcial}
          />
        )}
      </section>
    </main>
  )
}
