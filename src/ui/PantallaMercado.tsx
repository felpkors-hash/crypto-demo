import { useState } from 'react'
import { INTERVALOS_VELA } from '../data/binance'
import { estaPrecioDesactualizado } from '../data/precios'
import type { IntervaloVela } from '../data/tipos'
import { useMarkPriceFuturos, usePrecioSpot } from '../data/usePreciosEnVivo'
import { useVelas } from '../data/useVelas'
import { GraficoVelas } from './GraficoVelas'
import { PanelCartera } from './PanelCartera'
import { TarjetaPrecio } from './TarjetaPrecio'
import { etiquetaEstado, formatearHora } from './formato'
import { useReloj } from './useReloj'
import './PantallaMercado.css'

export function PantallaMercado() {
  const [intervalo, setIntervalo] = useState<IntervaloVela>('1m')
  const ahora = useReloj(1000)
  const spot = usePrecioSpot()
  const mark = useMarkPriceFuturos()
  const velas = useVelas(intervalo)

  const spotDesactualizado =
    spot.precio !== null &&
    spot.actualizadoEn !== null &&
    estaPrecioDesactualizado(spot.actualizadoEn, ahora)

  const markDesactualizado =
    mark.precio !== null &&
    mark.actualizadoEn !== null &&
    estaPrecioDesactualizado(mark.actualizadoEn, ahora)

  return (
    <main className="mercado">
      <header className="mercado__cabecera">
        <div className="mercado__titulo">
          <p className="mercado__etiqueta">
            Paper trading educativo · Binance spot y futuros
          </p>
          <h1>BTC/USDT en vivo</h1>
          <p className="mercado__subtitulo">
            Precio spot, mark price de futuros y velas con datos públicos de
            Binance. Sin dinero real ni claves de API.
          </p>
        </div>
        <p className="mercado__reloj">
          Hora local: <strong>{formatearHora(ahora)}</strong>
        </p>
      </header>

      <section className="precios" aria-label="Precios en vivo">
        <TarjetaPrecio
          titulo="Precio spot BTCUSDT"
          descripcion="Último precio negociado en Binance Spot"
          precio={spot.precio}
          actualizadoEn={spot.actualizadoEn}
          estado={spot.estado}
          intentosReconexion={spot.intentosReconexion}
          desactualizado={spotDesactualizado}
          ahora={ahora}
        />
        <TarjetaPrecio
          titulo="Mark price BTCUSDT"
          descripcion="Precio de referencia de futuros USDⓈ-M"
          precio={mark.precio}
          actualizadoEn={mark.actualizadoEn}
          estado={mark.estado}
          intentosReconexion={mark.intentosReconexion}
          desactualizado={markDesactualizado}
          ahora={ahora}
        />
      </section>

      <PanelCartera spot={spot} mark={mark} ahora={ahora} />

      <section className="grafico" aria-labelledby="titulo-grafico">
        <header className="grafico__cabecera">
          <div>
            <h2 id="titulo-grafico">Velas spot BTCUSDT</h2>
            <p className="grafico__subtitulo">
              Intervalo {intervalo} · Horas en tu zona local
            </p>
          </div>
          <div className="grafico__controles">
            <div
              className="intervalos"
              role="group"
              aria-label="Intervalo de velas"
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
            <span className={`estado estado--${velas.estadoConexion}`}>
              <span className="estado__punto" aria-hidden="true" />
              Velas: {etiquetaEstado(velas.estadoConexion, velas.intentosReconexion)}
            </span>
          </div>
        </header>

        <div className="grafico__cuerpo">
          <GraficoVelas velas={velas.velas} intervalo={intervalo} />

          {velas.estadoCarga === 'cargando' && (
            <div className="grafico__overlay" role="status">
              Cargando historial de velas…
            </div>
          )}

          {velas.estadoCarga === 'error' && (
            <div className="grafico__overlay" role="alert">
              <p>{velas.error ?? 'No se pudo cargar el historial.'}</p>
              <button
                type="button"
                className="grafico__reintentar"
                onClick={velas.reintentar}
              >
                Reintentar
              </button>
            </div>
          )}

          {velas.estadoCarga === 'listo' && velas.velas.length === 0 && (
            <div className="grafico__overlay" role="status">
              No hay velas disponibles.
            </div>
          )}
        </div>
      </section>

      <footer className="mercado__pie">
        <p>
          Datos públicos de Binance. Gráfico con lightweight-charts y su
          atribución a TradingView. Solo fines educativos.
        </p>
      </footer>
    </main>
  )
}
