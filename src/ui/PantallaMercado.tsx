import { useMemo, useState } from 'react'
import { ACTIVOS, obtenerSectores } from '../data/activos'
import { useMercadoApp } from '../data/contextoMercado'
import { useAhora } from '../data/contextoReloj'
import { obtenerPrecioVigente } from '../data/precios'
import {
  formatearPorcentaje,
  formatearPrecio,
  etiquetaEstado,
} from './formato'
import { Enlace } from './navegacion'
import { useIdioma } from './contextoIdioma'

export function PantallaMercado() {
  const { spot, mark } = useMercadoApp()
  const ahora = useAhora()
  const { idioma, t } = useIdioma()
  const [sectorSeleccionado, setSectorSeleccionado] = useState<string | null>(
    null,
  )
  const [terminoBusqueda, setTerminoBusqueda] = useState('')

  const sectores = useMemo(() => obtenerSectores(), [])

  const activosFiltrados = useMemo(() => {
    const texto = terminoBusqueda.trim().toLowerCase()

    return ACTIVOS.filter((activo) => {
      const coincideSector =
        sectorSeleccionado === null || activo.categoria === sectorSeleccionado
      const coincideBusqueda =
        texto === '' ||
        activo.codigo.toLowerCase().includes(texto) ||
        activo.nombre.toLowerCase().includes(texto) ||
        activo.par.toLowerCase().includes(texto)

      return coincideSector && coincideBusqueda
    })
  }, [sectorSeleccionado, terminoBusqueda])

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

      <section className="mercados-controles" aria-label={t('Filtros de mercados')}>
        <div className="mercados-sectores" role="navigation" aria-label={t('Sectores')}>
          <button
            type="button"
            className={`mercados-sector__boton ${
              sectorSeleccionado === null
                ? 'mercados-sector__boton--activo'
                : ''
            }`}
            onClick={() => setSectorSeleccionado(null)}
          >
            {t('Todos los mercados')}
          </button>
          {sectores.map((sector) => {
            const activo = sectorSeleccionado === sector.clave
            return (
              <button
                key={sector.clave}
                type="button"
                className={`mercados-sector__boton ${
                  activo ? 'mercados-sector__boton--activo' : ''
                }`}
                onClick={() =>
                  setSectorSeleccionado(activo ? null : sector.clave)
                }
              >
                {sector.etiqueta}
              </button>
            )
          })}
        </div>

        <div className="mercados-buscador">
          <label className="mercados-buscador__etiqueta" htmlFor="buscador-mercados">
            {t('Buscar activo')}
          </label>
          <input
            id="buscador-mercados"
            className="mercados-buscador__input"
            type="search"
            placeholder={t('Buscar por código, nombre o par…')}
            value={terminoBusqueda}
            onChange={(evento) => setTerminoBusqueda(evento.target.value)}
            aria-label={t('Buscar activo')}
          />
        </div>
      </section>

      <section
        className="markets-list"
        aria-label={t('Precios de activos')}
      >
        <div className="markets-list__head">
          <span>{t('Activo')}</span>
          <span>{t('Precio spot')}</span>
          <span>{t('Cambio 24 h')}</span>
          <span>{t('Mark price')}</span>
          <span>{t('Estado')}</span>
          <span />
        </div>

        {activosFiltrados.length === 0 && (
          <article className="market-row market-row--vacio">
            <span className="market-row__asset" aria-hidden="true" />
            <span>
              <strong>{t('No se encontraron activos')}</strong>
              <small>{t('Prueba con otro término de búsqueda o sector.')}</small>
            </span>
            <span className="market-row__price">—</span>
            <span className="market-change muted">—</span>
            <span className="market-row__mark">—</span>
            <span className="market-row__status">—</span>
            <div className="market-row__actions" />
          </article>
        )}

        {activosFiltrados.map((activo) => {
          const precioSpot = spot[activo.simbolo]
          const precioMark = mark[activo.simbolo]
          const vigenteSpot = obtenerPrecioVigente(precioSpot, ahora)
          const vigenteMark = obtenerPrecioVigente(precioMark, ahora)
          const cambio = precioSpot.cambio24h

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
                  <small>
                    {activo.nombre} · {activo.monedaCotizacion}
                  </small>
                </span>
              </Enlace>
              <strong className="market-row__price">
                {vigenteSpot === null
                  ? '—'
                  : `${formatearPrecio(vigenteSpot)} ${activo.monedaCotizacion}`}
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
                  : `${formatearPrecio(vigenteMark)} ${activo.monedaCotizacion}`}
              </span>
              <span className="market-row__status">
                <span
                  className={`estado-punto estado-punto--${estadoBadge(precioSpot.estado)}`}
                  aria-hidden="true"
                />
                {etiquetaEstado(
                  precioSpot.estado,
                  precioSpot.intentosReconexion,
                  idioma,
                )}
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
            </article>
          )
        })}
      </section>
    </main>
  )
}

function estadoBadge(estado: string): string {
  switch (estado) {
    case 'conectado':
      return 'disponible'
    case 'conectando':
      return 'cargando'
    case 'reconectando':
      return 'atencion'
    case 'desconectado':
      return 'error'
    default:
      return 'desconocido'
  }
}
