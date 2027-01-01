import { useEffect, useMemo, useRef, useState } from 'react'
import { ACTIVOS, obtenerSectores } from '../data/activos'
import type { ActivoCatalogoLiteral } from '../data/activos'
import { useMercadoApp } from '../data/contextoMercado'
import { useCarteraOpcional } from '../data/contextoCartera'
import { useAhora } from '../data/contextoReloj'
import { useVelas } from '../data/useVelas'
import type { PrecioEnVivo, Vela } from '../data/tipos'
import { obtenerPrecioVigente } from '../data/precios'
import {
  formatearPorcentaje,
  formatearPrecio,
  etiquetaEstado,
} from './formato'
import { Enlace } from './navegacion'
import { useIdioma } from './contextoIdioma'

type FiltroCambio = 'todos' | 'alza' | 'baja'

const SIMBOLOS_DESTACADOS = ['BTCUSDT', 'ETHUSDT', 'SOLUSDT'] as const

export function PantallaMercado() {
  const { spot, mark } = useMercadoApp()
  const cartera = useCarteraOpcional()
  const ahora = useAhora()
  const { idioma, t } = useIdioma()
  const [sectorSeleccionado, setSectorSeleccionado] = useState<string | null>(
    null,
  )
  const [terminoBusqueda, setTerminoBusqueda] = useState('')
  const [filtroCambio, setFiltroCambio] = useState<FiltroCambio>('todos')
  const [buscadorAbierto, setBuscadorAbierto] = useState(false)
  const campoBusquedaRef = useRef<HTMLInputElement>(null)
  const botonBusquedaRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (buscadorAbierto) {
      campoBusquedaRef.current?.focus()
    }
  }, [buscadorAbierto])

  const sectores = useMemo(() => obtenerSectores(), [])
  const activosDestacados = useMemo(
    () =>
      SIMBOLOS_DESTACADOS.map((simbolo) =>
        ACTIVOS.find((activo) => activo.simbolo === simbolo),
      ).filter((activo): activo is ActivoCatalogoLiteral => activo !== undefined),
    [],
  )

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
      const cambio = spot[activo.simbolo].cambio24h
      const coincideCambio =
        filtroCambio === 'todos' ||
        (typeof cambio === 'number' &&
          (filtroCambio === 'alza' ? cambio >= 0 : cambio < 0))

      return coincideSector && coincideBusqueda && coincideCambio
    })
  }, [filtroCambio, sectorSeleccionado, spot, terminoBusqueda])

  const activosDisponibles = ACTIVOS.filter(
    (activo) => obtenerPrecioVigente(spot[activo.simbolo], ahora) !== null,
  ).length
  const estadoDisponibilidad =
    activosDisponibles === ACTIVOS.length
      ? 'disponible'
      : activosDisponibles > 0
        ? 'atencion'
        : 'error'

  return (
    <main className="app-content markets-screen">
      <header className="screen-heading markets-heading">
        <div>
          <h1>{t('Mercados')}</h1>
          <p className="screen-description">
            {t('Precios spot en tiempo real')}
          </p>
          <p className="markets-source">{t('Fuente: Binance')}</p>
        </div>
        <span className="market-live-pill">
          <span
            className={`estado-punto estado-punto--${estadoDisponibilidad}`}
            aria-hidden="true"
          />
          {t('{disponibles} de {total} activos disponibles', {
            disponibles: activosDisponibles,
            total: ACTIVOS.length,
          })}
        </span>
      </header>

      <section
        className="featured-markets"
        aria-label={t('Activos destacados')}
      >
        {activosDestacados.map((activo) => (
          <TarjetaActivoDestacado
            key={activo.simbolo}
            activo={activo}
            precio={spot[activo.simbolo]}
            ahora={ahora}
          />
        ))}
      </section>

      <section className="markets-table-section" aria-label={t('Precios de activos')}>
        <div className="markets-table-heading">
          <div className="markets-table-heading__titulo">
            <h2>{t('Todos los mercados')}</h2>
            <span>{activosFiltrados.length} / {ACTIVOS.length}</span>
          </div>
        </div>

        <div className="markets-tools" aria-label={t('Filtros de mercados')}>
          <div className="mercados-sectores" role="group" aria-label={t('Sectores')}>
            <button
              type="button"
              className={`mercados-sector__boton ${sectorSeleccionado === null ? 'mercados-sector__boton--activo' : ''}`}
              aria-pressed={sectorSeleccionado === null}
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
                  className={`mercados-sector__boton ${activo ? 'mercados-sector__boton--activo' : ''}`}
                  aria-pressed={activo}
                  onClick={() => setSectorSeleccionado(activo ? null : sector.clave)}
                >
                  {sector.etiqueta}
                </button>
              )
            })}
          </div>

          <div className="markets-tools__actions">
            <div
              className="mercados-movimiento"
              role="group"
              aria-label={t('Filtrar por cambio')}
            >
              {(['todos', 'alza', 'baja'] as const).map((filtro) => {
                const etiqueta =
                  filtro === 'todos'
                    ? t('Todos los cambios')
                    : filtro === 'alza'
                      ? t('En alza')
                      : t('En baja')
                return (
                  <button
                    key={filtro}
                    type="button"
                    className={`mercados-movimiento__boton ${filtroCambio === filtro ? 'is-active' : ''}`}
                    aria-pressed={filtroCambio === filtro}
                    onClick={() => setFiltroCambio(filtro)}
                  >
                    {etiqueta}
                  </button>
                )
              })}
            </div>

            <div className="mercados-buscador">
              <button
                ref={botonBusquedaRef}
                type="button"
                className="mercados-buscador__toggle"
                aria-label={t('Buscar activo')}
                aria-expanded={buscadorAbierto}
                aria-controls="mercados-buscador-panel"
                onClick={() => setBuscadorAbierto((abierto) => !abierto)}
              >
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <circle cx="10.8" cy="10.8" r="6.4" />
                  <path d="m15.5 15.5 4.2 4.2" />
                </svg>
              </button>
              <div
                id="mercados-buscador-panel"
                className="mercados-buscador__panel"
                hidden={!buscadorAbierto}
                onKeyDown={(evento) => {
                  if (evento.key === 'Escape') {
                    setBuscadorAbierto(false)
                    botonBusquedaRef.current?.focus()
                  }
                }}
              >
                <label className="mercados-buscador__etiqueta" htmlFor="buscador-mercados">
                  {t('Buscar activo')}
                </label>
                <input
                  ref={campoBusquedaRef}
                  id="buscador-mercados"
                  className="mercados-buscador__input"
                  type="search"
                  placeholder={t('Buscar por código, nombre o par…')}
                  value={terminoBusqueda}
                  onChange={(evento) => setTerminoBusqueda(evento.target.value)}
                  aria-label={t('Buscar activo')}
                />
              </div>
            </div>
          </div>
        </div>
        <div className="markets-list">
          <div className="markets-list__head">
            <span>{t('Activo')}</span>
            <span>{t('Precio spot')}</span>
            <span>{t('Cambio 24 h')}</span>
            <span>{t('Mark price')}</span>
            <span>{t('Estado')}</span>
            <span />
          </div>

          {activosFiltrados.length === 0 && (
            <div className="markets-empty">
              <strong>{t('No se encontraron activos')}</strong>
              <span>{t('Prueba con otro término de búsqueda o sector.')}</span>
            </div>
          )}

          {activosFiltrados.map((activo) => {
            const precioSpot = spot[activo.simbolo]
            const precioMark = mark[activo.simbolo]
            const vigenteSpot = obtenerPrecioVigente(precioSpot, ahora)
            const vigenteMark = obtenerPrecioVigente(precioMark, ahora)
            const cambio = precioSpot.cambio24h
            const tieneActivo =
              cartera?.estado.cartera.activos.some(
                (tenencia) =>
                  tenencia.simbolo === activo.simbolo && tenencia.cantidad > 0,
              ) ?? false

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
                <strong className="market-row__price" data-label={t('Precio spot')}>
                  {vigenteSpot === null
                    ? '—'
                    : `${formatearPrecio(vigenteSpot)} ${activo.monedaCotizacion}`}
                </strong>
                <span
                  className={`market-change${cambio === undefined || cambio === null ? ' muted' : cambio >= 0 ? ' value-positive' : ' value-negative'}`}
                  data-label={t('Cambio 24 h')}
                >
                  {cambio === undefined || cambio === null
                    ? '—'
                    : `${cambio >= 0 ? '+' : ''}${formatearPorcentaje(cambio)} %`}
                </span>
                <span className="market-row__mark" data-label={t('Mark price')}>
                  {vigenteMark === null
                    ? '—'
                    : `${formatearPrecio(vigenteMark)} ${activo.monedaCotizacion}`}
                </span>
                <span className="market-row__status" data-label={t('Estado')}>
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
                    ruta={{
                      nombre: 'operar',
                      simbolo: activo.simbolo,
                      accion: 'comprar',
                    }}
                    className="market-row__action market-row__action--compra"
                  >
                    {t('Comprar')}
                  </Enlace>
                  {tieneActivo ? (
                    <Enlace
                      ruta={{
                        nombre: 'operar',
                        simbolo: activo.simbolo,
                        accion: 'vender',
                      }}
                      className="market-row__action market-row__action--venta"
                    >
                      {t('Vender')}
                    </Enlace>
                  ) : (
                    <button
                      type="button"
                      className="market-row__action market-row__action--venta"
                      disabled
                    >
                      {t('Vender')}
                    </button>
                  )}
                </div>
              </article>
            )
          })}
        </div>
      </section>
    </main>
  )
}

function TarjetaActivoDestacado({
  activo,
  precio,
  ahora,
}: {
  activo: ActivoCatalogoLiteral
  precio: PrecioEnVivo
  ahora: number
}) {
  const { idioma, t } = useIdioma()
  const { velas, estadoCarga } = useVelas('1h', activo.simbolo)
  const precioVigente = obtenerPrecioVigente(precio, ahora)
  const cambio = precio.cambio24h
  const velasRecientes = useMemo(() => velas.slice(-24), [velas])
  const tiene24Horas =
    velasRecientes.length === 24 &&
    velasRecientes[velasRecientes.length - 1].time - velasRecientes[0].time >=
      23 * 60 * 60

  return (
    <article className="featured-market-card">
      <div className="featured-market-card__top">
        <Enlace
          ruta={{ nombre: 'mercado', simbolo: activo.simbolo }}
          className="featured-market-card__asset"
        >
          <span
            className={`asset-mark asset-mark--${activo.codigo.toLowerCase()}`}
            aria-hidden="true"
          >
            {activo.codigo.slice(0, 1)}
          </span>
          <span>
            <strong>{activo.codigo}</strong>
            <small>{activo.nombre}</small>
          </span>
        </Enlace>
        <span className="featured-market-card__period">{t('Últimas 24 h')}</span>
      </div>

      <div className="featured-market-card__quote">
        <span>{t('Precio spot')}</span>
        <strong>
          {precioVigente === null
            ? '—'
            : `${formatearPrecio(precioVigente)} ${activo.monedaCotizacion}`}
        </strong>
        <span
          className={`featured-market-card__change${cambio === undefined || cambio === null ? ' muted' : cambio >= 0 ? ' value-positive' : ' value-negative'}`}
        >
          {cambio === undefined || cambio === null
            ? '—'
            : `${cambio >= 0 ? '+' : ''}${formatearPorcentaje(cambio)} %`}
        </span>
      </div>

      <div className="featured-market-card__chart">
        {tiene24Horas ? (
          <svg
            viewBox="0 0 100 36"
            preserveAspectRatio="none"
            role="img"
            aria-label={t('Gráfico de 24 horas de {codigo}', { codigo: activo.codigo })}
          >
            <polyline
              points={trazarVelas(velasRecientes)}
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinejoin="round"
              strokeLinecap="round"
            />
          </svg>
        ) : (
          <p role="status">
            {estadoCarga === 'cargando'
              ? t('Cargando historial real de {codigo}…', { codigo: activo.codigo })
              : t('Historial de 24 h no disponible para {codigo}.', {
                  codigo: activo.codigo,
                })}
          </p>
        )}
      </div>

      <div className="featured-market-card__foot">
        <span className="featured-market-card__status">
          <span
            className={`estado-punto estado-punto--${estadoBadge(precio.estado)}`}
            aria-hidden="true"
          />
          {etiquetaEstado(precio.estado, precio.intentosReconexion, idioma)}
        </span>
        <Enlace ruta={{ nombre: 'operar', simbolo: activo.simbolo }}>
          {t('Abrir posición')}
        </Enlace>
      </div>
    </article>
  )
}

function trazarVelas(velas: readonly Vela[]): string {
  if (velas.length < 2) {
    return ''
  }

  const minimo = Math.min(...velas.map((vela) => vela.close))
  const maximo = Math.max(...velas.map((vela) => vela.close))
  const rango = maximo - minimo || 1

  return velas
    .map((vela, indice) => {
      const x = (indice / (velas.length - 1)) * 100
      const y = 32 - ((vela.close - minimo) / rango) * 28
      return `${x.toFixed(2)},${y.toFixed(2)}`
    })
    .join(' ')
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
