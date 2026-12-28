import { ACTIVOS } from '../data/activos'
import { useAhora } from '../data/contextoReloj'
import { useMercadoApp } from '../data/contextoMercado'
import { obtenerPrecioVigente } from '../data/precios'
import { Enlace } from './navegacion'
import { formatearPorcentaje, formatearPrecio, etiquetaEstado } from './formato'
import { useIdioma } from './contextoIdioma'

export function PantallaMercado() {
  const { spot, mark } = useMercadoApp()
  const ahora = useAhora()
  const { idioma, t } = useIdioma()

  return (
    <main className="app-content markets-screen">
      <header className="screen-heading">
        <p className="screen-kicker">
          {t('Mercado cripto · datos públicos de Binance')}
        </p>
        <h1>{t('Mercados')}</h1>
        <p className="screen-description">
          {t(
            'Precios spot en vivo, cambio de las últimas 24 horas y mark price para las operaciones apalancadas.',
          )}
        </p>
      </header>
      <section className="markets-list" aria-label={t('Precios de activos')}>
        <div className="markets-list__head">
          <span>{t('Activo')}</span>
          <span>{t('Precio spot')}</span>
          <span>{t('Cambio 24 h')}</span>
          <span>{t('Mark price')}</span>
          <span />
        </div>
        {ACTIVOS.map((activo) => {
          const precioSpot = spot[activo.simbolo]
          const precioMark = mark[activo.simbolo]
          const vigenteSpot = obtenerPrecioVigente(precioSpot, ahora)
          const vigenteMark = obtenerPrecioVigente(precioMark, ahora)
          const cambio = precioSpot?.cambio24h
          return (
            <article className="market-row" key={activo.simbolo}>
              <Enlace
                ruta={{ nombre: 'mercado', simbolo: activo.simbolo }}
                className="market-row__asset"
              >
                <span
                  className={`asset-mark asset-mark--${activo.codigo.toLowerCase()}`}
                  aria-hidden="true"
                >
                  {activo.codigo.slice(0, 1)}
                </span>
                <span>
                  <strong>{activo.codigo}</strong>
                  <small>{activo.nombre} · USDT</small>
                </span>
              </Enlace>
              <strong className="market-row__price">
                {vigenteSpot === null
                  ? '—'
                  : `${formatearPrecio(vigenteSpot)} USDT`}
              </strong>
              <span
                className={`market-change${
                  cambio === undefined || cambio === null
                    ? ' muted'
                    : cambio >= 0
                      ? ' value-positive'
                      : ' value-negative'
                }`}
              >
                {cambio === undefined || cambio === null
                  ? '—'
                  : `${cambio >= 0 ? '+' : ''}${formatearPorcentaje(cambio)} %`}
              </span>
              <span className="market-row__mark">
                {vigenteMark === null
                  ? '—'
                  : `${formatearPrecio(vigenteMark)} USDT`}
              </span>
              <div className="market-row__actions">
                <Enlace
                  ruta={{ nombre: 'mercado', simbolo: activo.simbolo }}
                  className="market-row__action market-row__action--ghost"
                >
                  {t('Ver gráfico')}
                </Enlace>
                <Enlace
                  ruta={{ nombre: 'operar', simbolo: activo.simbolo }}
                  className="market-row__action"
                >
                  {t('Operar')}
                </Enlace>
              </div>
              <small className="market-row__status">
                <span
                  className={`status-dot status-dot--${precioSpot?.estado ?? 'desconocido'}`}
                  aria-hidden="true"
                />
                {etiquetaEstado(
                  precioSpot?.estado,
                  precioSpot?.intentosReconexion,
                  idioma,
                )}
                {vigenteMark !== null
                  ? ` · ${t('Mark price')} ${formatearPrecio(vigenteMark)}`
                  : ''}
              </small>
            </article>
          )
        })}
      </section>
    </main>
  )
}
