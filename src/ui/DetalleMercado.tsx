import { ACTIVOS } from '../data/activos'
import type { SimboloActivo } from '../data/activos'
import { useAhora } from '../data/contextoReloj'
import { useMercadoApp } from '../data/contextoMercado'
import { obtenerPrecioVigente } from '../data/precios'
import { Enlace } from './navegacion'
import { GraficoActivo } from './GraficoActivo'
import {
  etiquetaEstado,
  formatearPorcentaje,
  formatearPrecio,
} from './formato'
import { useIdioma } from './contextoIdioma'
import { usePreciosMercado } from '../data/usePreciosMercado'

export function DetalleMercado({ simbolo }: { simbolo: SimboloActivo }) {
  const { spot, mark } = useMercadoApp()
  const { precios } = usePreciosMercado()
  const ahora = useAhora()
  const { idioma, t } = useIdioma()
  const activo = ACTIVOS.find((item) => item.simbolo === simbolo) ?? ACTIVOS[0]
  const precioSpot = spot[simbolo]
  const precioMark = mark[simbolo]
  const vigenteSpot = obtenerPrecioVigente(precioSpot, ahora)
  const vigenteMark = obtenerPrecioVigente(precioMark, ahora)
  const cambio = precioSpot.cambio24h
  const precioMercado = precios[simbolo]
  const mercadoNoDisponible = activo.estadoMercado === 'no-disponible'

  return (
    <main className="app-content market-detail">
      <p className="breadcrumb">
        <Enlace ruta={{ nombre: 'mercados' }} className="text-link">
          ← {t('Mercados')}
        </Enlace>
      </p>
      {mercadoNoDisponible && (
        <section className="screen-card market-detail__aviso" role="alert">
          <p>
            {t('Mercado no disponible')}
            {precioMercado?.mensajeEstado
              ? `: ${precioMercado.mensajeEstado}`
              : ''}
          </p>
        </section>
      )}
      <header className="screen-heading">
        <p className="screen-kicker">
          {t('Mercado cripto · datos públicos de Binance')}
        </p>
        <div className="market-detail__title">
          <span
            className={`asset-mark asset-mark--${activo.codigo.toLowerCase()}`}
            aria-hidden="true"
          >
            {activo.codigo.slice(0, 1)}
          </span>
          <div>
            <h1>{activo.par}</h1>
            <p className="screen-description">
              {activo.nombre} · {t('Datos públicos de Binance Spot y futuros')}
            </p>
          </div>
        </div>
      </header>
      <dl className="market-detail__metrics">
        <div>
          <dt>{t('Precio spot')}</dt>
          <dd>
            {vigenteSpot === null
              ? '—'
              : `${formatearPrecio(vigenteSpot)} USDT`}
          </dd>
          <small className="market-detail__status">
            <span
              className={`status-dot status-dot--${precioSpot.estado}`}
              aria-hidden="true"
            />
            {etiquetaEstado(
              precioSpot.estado,
              precioSpot.intentosReconexion,
              idioma,
            )}
          </small>
        </div>
        <div>
          <dt>{t('Cambio 24 h')}</dt>
          <dd
            className={
              cambio === undefined || cambio === null
                ? 'muted'
                : cambio >= 0
                  ? 'value-positive'
                  : 'value-negative'
            }
          >
            {cambio === undefined || cambio === null
              ? '—'
              : `${cambio >= 0 ? '+' : ''}${formatearPorcentaje(cambio)} %`}
          </dd>
        </div>
        <div>
          <dt>{t('Mark price')}</dt>
          <dd>
            {vigenteMark === null
              ? '—'
              : `${formatearPrecio(vigenteMark)} USDT`}
          </dd>
        </div>
      </dl>
      <GraficoActivo simbolo={simbolo} idTitulo="detalle-mercado-grafico" />
      <section className="screen-card market-detail__cta">
        <div>
          <h2>
            {t('Practica con {activo} en la simulación', {
              activo: activo.codigo,
            })}
          </h2>
          <p>
            {t(
              'Abre la pantalla de operar para consultar el gráfico y, si inicias sesión, practicar compras Spot o posiciones apalancadas.',
            )}
          </p>
        </div>
        <Enlace
          ruta={{ nombre: 'operar', simbolo }}
          className="boton boton--primario"
        >
          {t('Operar')} {activo.codigo}
        </Enlace>
      </section>
    </main>
  )
}
