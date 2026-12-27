import { useState } from 'react'
import { ACTIVOS } from '../data/activos'
import type { SimboloActivo } from '../data/activos'
import { useCarteraApp } from '../data/contextoCartera'
import { INTERVALOS_VELA } from '../data/binance'
import type { IntervaloVela } from '../data/tipos'
import { useVelas } from '../data/useVelas'
import { GraficoVelas } from './GraficoVelas'
import { PanelApalancamiento } from './PanelApalancamiento'
import { PanelSpot } from './PanelSpot'
import { formatearPrecio } from './formato'

export function Operar({ simbolo, onSimbolo }: { simbolo: SimboloActivo; onSimbolo: (simbolo: SimboloActivo) => void }) {
  const { estado, spot, mark, ahora, comprar, vender, abrir, cerrar, cerrarParcial } = useCarteraApp()
  const [intervalo, setIntervalo] = useState<IntervaloVela>('1m')
  const [modo, setModo] = useState<'spot' | 'apalancamiento'>('spot')
  const activo = ACTIVOS.find((item) => item.simbolo === simbolo) ?? ACTIVOS[0]
  const velas = useVelas(intervalo, simbolo)

  return (
    <main className="app-content operating-screen">
      <header className="screen-heading">
        <p className="screen-kicker">Precios en vivo · cartera ficticia</p>
        <h1>Operar</h1>
      </header>
      <div className="asset-picker" role="group" aria-label="Seleccionar activo">
        {ACTIVOS.map((opcion) => (
          <button key={opcion.simbolo} type="button" className={simbolo === opcion.simbolo ? 'asset-picker__button is-active' : 'asset-picker__button'} aria-pressed={simbolo === opcion.simbolo} onClick={() => onSimbolo(opcion.simbolo)}>
            <strong>{opcion.codigo}</strong><span>{opcion.par}</span>
          </button>
        ))}
      </div>
      <section className="grafico screen-chart" aria-labelledby="operar-chart-title">
        <header className="grafico__cabecera">
          <div><h2 id="operar-chart-title">{activo.par}</h2><p className="grafico__subtitulo">Precio spot: {spot[simbolo].precio === null ? '—' : `${formatearPrecio(spot[simbolo].precio)} USDT`}</p></div>
          <div className="grafico__controles">
            <div className="intervalos" role="group" aria-label="Intervalo de velas">
              {INTERVALOS_VELA.map((valor) => <button key={valor} type="button" className={`intervalos__boton${valor === intervalo ? ' intervalos__boton--activo' : ''}`} aria-pressed={valor === intervalo} onClick={() => setIntervalo(valor)}>{valor}</button>)}
            </div>
          </div>
        </header>
        <div className="grafico__cuerpo">
          <GraficoVelas velas={velas.velas} intervalo={intervalo} simbolo={simbolo} />
          {velas.estadoCarga === 'cargando' && <div className="grafico__overlay" role="status">Cargando velas de {activo.codigo}…</div>}
          {velas.estadoCarga === 'error' && <div className="grafico__overlay" role="alert"><p>{velas.error}</p><button type="button" className="grafico__reintentar" onClick={velas.reintentar}>Reintentar</button></div>}
        </div>
      </section>
      <div className="trade-mode" role="tablist" aria-label="Tipo de operación">
        <button type="button" role="tab" aria-selected={modo === 'spot'} className={modo === 'spot' ? 'trade-mode__tab is-active' : 'trade-mode__tab'} onClick={() => setModo('spot')}>Spot</button>
        <button type="button" role="tab" aria-selected={modo === 'apalancamiento'} className={modo === 'apalancamiento' ? 'trade-mode__tab is-active' : 'trade-mode__tab'} onClick={() => setModo('apalancamiento')}>Apalancamiento</button>
      </div>
      <section className="screen-card trade-card" role="tabpanel">
        {modo === 'spot' ? (
          <PanelSpot key={simbolo} simbolo={simbolo} mostrarHistorial={false} estado={estado} spot={spot[simbolo]} ahora={ahora} comprar={comprar} vender={vender} />
        ) : (
          <PanelApalancamiento key={simbolo} simbolo={simbolo} mostrarHistorial={false} estado={estado} mark={mark[simbolo]} ahora={ahora} abrir={abrir} cerrar={cerrar} cerrarParcial={cerrarParcial} />
        )}
      </section>
    </main>
  )
}
