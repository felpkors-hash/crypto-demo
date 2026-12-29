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
import { usePreciosMercado } from '../data/usePreciosMercado'
import './PanelCartera.css'

export function Operar({ simbolo }: { simbolo: SimboloActivo }) {
  const cartera = useCarteraOpcional()
  const auth = useAuthApp()
  const { spot, mark } = useMercadoApp()
  const { precios } = usePreciosMercado()
  const ahora = useAhora()
  const [modo, setModo] = useState<'spot' | 'apalancamiento'>('spot')
  const { t } = useIdioma()

  const activo = obtenerActivo(simbolo)
  const mercadoNoDisponible =
    activo !== undefined && activo.estadoMercado === 'no-disponible'
  const precioMercado = precios[simbolo]

  return (
    <main className="app-content operating-screen">
      <header className="screen-heading">
        <p className="screen-kicker">{t('Precios de mercado en vivo')}</p>
        <h1>{t('Operar')}</h1>
        <p className="screen-description">
          {t(
            'Elige un activo, consulta su gráfico público y, con sesión, practica compras Spot o posiciones apalancadas simuladas.',
          )}
        </p>
      </header>
      {mercadoNoDisponible && (
        <section className="screen-card acceso-requerido__card" role="alert">
          <p>
            {t('Mercado no disponible')}
            {precioMercado?.mensajeEstado
              ? `: ${precioMercado.mensajeEstado}`
              : ''}
          </p>
        </section>
      )}
      <div className="asset-picker" role="group" aria-label={t('Seleccionar activo')}>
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
                  ? 'asset-picker__button is-active'
                  : 'asset-picker__button'
              }
              aria-current={activoSeleccionado ? 'page' : undefined}
            >
              <span className="asset-picker__top">
                <span
                  className={`asset-mark asset-mark--sm asset-mark--${opcion.codigo.toLowerCase()}`}
                  aria-hidden="true"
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
            </Enlace>
          )
        })}
      </div>
      <GraficoActivo simbolo={simbolo} idTitulo="operar-chart-title" />
      {cartera === null ? (
        auth.cargando ? (
          <p className="screen-status" role="status">
            {t('Comprobando tu sesión…')}
          </p>
        ) : (
          <section
            className="screen-card acceso-requerido__card"
            aria-labelledby="operar-acceso-titulo"
          >
            <p className="screen-kicker">{t('Operar · simulación educativa')}</p>
            <h2 id="operar-acceso-titulo">{t('Inicia sesión para operar')}</h2>
            <p>
              {t(
                'Inicia sesión o crea una cuenta para practicar compras Spot y posiciones apalancadas simuladas. El gráfico y los precios siguen disponibles sin cuenta.',
              )}
            </p>
            <div className="acceso-requerido__actions">
              <button
                type="button"
                className="boton boton--primario"
                onClick={() => solicitarAcceso('entrar')}
              >
                {t('Iniciar sesión')}
              </button>
              <button
                type="button"
                className="boton boton--secundario"
                onClick={() => solicitarAcceso('registro')}
              >
                {t('Crear cuenta')}
              </button>
            </div>
          </section>
        )
      ) : (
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
                cargandoCartera={cartera.cargandoCartera}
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
