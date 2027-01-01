import { useState } from 'react'
import { ACTIVOS_SOPORTADOS, obtenerActivo } from '../data/activos'
import type { SimboloActivo } from '../data/activos'
import { useAuthApp } from '../data/contextoAuth'
import { useCarteraOpcional } from '../data/contextoCartera'
import { useAhora } from '../data/contextoReloj'
import { useMercadoApp } from '../data/contextoMercado'
import { obtenerPrecioVigente } from '../data/precios'
import { GraficoActivo } from './GraficoActivo'
import { Enlace } from './navegacion'
import { PanelApalancamiento } from './PanelApalancamiento'
import { PanelSpot } from './PanelSpot'
import { solicitarAcceso } from './solicitarAcceso'
import { formatearPorcentaje, formatearPrecio } from './formato'
import { useIdioma } from './contextoIdioma'
import './PanelCartera.css'

export function Operar({
  simbolo,
  accion,
}: {
  simbolo: SimboloActivo
  accion?: 'comprar' | 'vender'
}) {
  const cartera = useCarteraOpcional()
  const auth = useAuthApp()
  const { spot, mark } = useMercadoApp()
  const ahora = useAhora()
  const [modo, setModo] = useState<'spot' | 'apalancamiento'>('spot')
  const [menuAbierto, setMenuAbierto] = useState(false)
  const { t } = useIdioma()

  const activo = obtenerActivo(simbolo)
  const precioSeleccionado = obtenerPrecioVigente(spot[simbolo], ahora)
  const cambioSeleccionado = spot[simbolo]?.cambio24h

  return (
    <main className="app-content operating-screen">
      <header className="screen-heading operating-heading">
        <div className="operating-heading__copy">
          <p className="screen-kicker">{t('Precios de mercado en vivo')}</p>
          <h1>{t('Operar')}</h1>
          <p className="screen-description">
            {t('Elige un activo, consulta su gráfico y')}{' '}
            {cartera === null ? (
              <button
                type="button"
                className="inline-action"
                onClick={() => solicitarAcceso('entrar')}
              >
                {t('comienza')}
              </button>
            ) : (
              t('comienza')
            )}
          </p>
        </div>
        <div
          className="asset-picker"
          onKeyDown={(evento) => {
            if (evento.key === 'Escape') {
              setMenuAbierto(false)
            }
          }}
        >
          <button
            type="button"
            className="asset-picker__trigger"
            aria-expanded={menuAbierto}
            aria-controls="asset-picker-menu"
            aria-label={`${t('Seleccionar activo')}: ${activo?.par ?? simbolo}`}
            onClick={() => setMenuAbierto((abierto) => !abierto)}
          >
            <span
              className={`asset-mark asset-mark--sm asset-mark--${(activo?.codigo ?? 'btc').toLowerCase()}`}
              aria-hidden="true"
            >
              {(activo?.codigo ?? simbolo).slice(0, 1)}
            </span>
            <span className="asset-picker__selected">
              <strong>{activo?.codigo ?? simbolo}</strong>
              <span className="asset-picker__pair">{activo?.par ?? simbolo}</span>
            </span>
            <span className="asset-picker__meta">
              <span>
                {precioSeleccionado === null
                  ? '—'
                  : formatearPrecio(precioSeleccionado)}
              </span>
              {cambioSeleccionado !== undefined &&
                cambioSeleccionado !== null && (
                  <small
                    className={
                      cambioSeleccionado >= 0
                        ? 'value-positive'
                        : 'value-negative'
                    }
                  >
                    {cambioSeleccionado >= 0 ? '+' : ''}
                    {formatearPorcentaje(cambioSeleccionado)} %
                  </small>
                )}
            </span>
            <span className="asset-picker__chevron" aria-hidden="true" />
          </button>
          <div
            id="asset-picker-menu"
            className="asset-picker__menu"
            role="group"
            aria-label={t('Seleccionar activo')}
            hidden={!menuAbierto}
          >
            {ACTIVOS_SOPORTADOS.map((opcion) => {
              const precioOpcion = obtenerPrecioVigente(spot[opcion.simbolo], ahora)
              const cambioOpcion = spot[opcion.simbolo]?.cambio24h
              const activoSeleccionado = simbolo === opcion.simbolo
              return (
                <Enlace
                  key={opcion.simbolo}
                  ruta={{ nombre: 'operar', simbolo: opcion.simbolo }}
                  className={
                    activoSeleccionado
                      ? 'asset-picker__option is-active'
                      : 'asset-picker__option'
                  }
                  aria-current={activoSeleccionado ? 'page' : undefined}
                  onClick={() => setMenuAbierto(false)}
                >
                  <span
                    className={`asset-mark asset-mark--sm asset-mark--${opcion.codigo.toLowerCase()}`}
                    aria-hidden="true"
                  >
                    {opcion.codigo.slice(0, 1)}
                  </span>
                  <span className="asset-picker__option-name">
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
                </Enlace>
              )
            })}
          </div>
        </div>
      </header>
      <GraficoActivo simbolo={simbolo} idTitulo="operar-chart-title" />
      {cartera === null && auth.cargando && (
        <p className="screen-status" role="status">
          {t('Comprobando tu sesión…')}
        </p>
      )}
      {cartera !== null && (
        <>
          {!auth.configurado && (
            <p className="dev-mode-banner" role="note">
              {t(
                'Modo local de desarrollo: Supabase no está configurado; las operaciones se guardan solo en este navegador.',
              )}
            </p>
          )}
          <div
            className="trade-mode"
            role="tablist"
            aria-label={t('Tipo de operación')}
          >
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
            {activo?.apalancable && (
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
            )}
          </div>
          <section className="screen-card trade-card" role="tabpanel">
            {modo === 'spot' || !activo?.apalancable ? (
              <PanelSpot
                key={`${simbolo}-${accion ?? 'comprar'}`}
                simbolo={simbolo}
                accionInicial={accion}
                mostrarHistorial={false}
                guardando={cartera.guardando}
                cargandoCartera={cartera.cargandoCartera}
                estado={cartera.estado}
                spot={spot[simbolo]}
                ahora={ahora}
                comprar={cartera.comprar}
                vender={cartera.vender}
              />
            ) : (
              <PanelApalancamiento
                key={simbolo}
                simbolo={simbolo}
                mostrarHistorial={false}
                guardando={cartera.guardando}
                cargandoCartera={
                  cartera.cargandoCartera || cartera.catchUpPendiente
                }
                estado={cartera.estado}
                mark={mark[simbolo]}
                ahora={ahora}
                abrir={cartera.abrir}
                cerrar={cartera.cerrar}
                cerrarParcial={cartera.cerrarParcial}
              />
            )}
          </section>
        </>
      )}
    </main>
  )
}
