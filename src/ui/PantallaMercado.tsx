import { ACTIVOS } from '../data/activos'
import type { SimboloActivo } from '../data/activos'
import { useCarteraApp } from '../data/contextoCartera'
import { obtenerPrecioVigente } from '../data/precios'
import { formatearPorcentaje, formatearPrecio, etiquetaEstado } from './formato'
import { useIdioma } from './contextoIdioma'
import './PantallaMercado.css'

export function PantallaMercado({
  onOperar,
}: {
  onOperar: (simbolo: SimboloActivo) => void
}) {
  const { spot, mark, ahora } = useCarteraApp()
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
          const cambio = precioSpot.cambio24h
          return (
            <article className="market-row" key={activo.simbolo}>
              <div className="market-row__asset">
                <span
                  className={`asset-mark asset-mark--${activo.codigo.toLowerCase()}`}
                >
                  {activo.codigo.slice(0, 1)}
                </span>
                <span>
                  <strong>{activo.codigo}</strong>
                  <small>{activo.nombre} · USDT</small>
                </span>
              </div>
              <strong className="market-row__price">
                {vigenteSpot === null ? '—' : `${formatearPrecio(vigenteSpot)} USDT`}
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
                {vigenteMark === null ? '—' : `${formatearPrecio(vigenteMark)} USDT`}
              </span>
              <button
                type="button"
                className="market-row__action"
                onClick={() => onOperar(activo.simbolo)}
              >
                {t('Operar')}
              </button>
              <small className="market-row__status">
                <span
                  className={`status-dot status-dot--${precioSpot.estado}`}
                  aria-hidden="true"
                />
                {etiquetaEstado(
                  precioSpot.estado,
                  precioSpot.intentosReconexion,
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
      <p className="market-disclaimer">
        {t(
          'Precios de demostración en vivo. Sin dinero real ni órdenes en exchanges.',
        )}
      </p>
    </main>
  )
}
