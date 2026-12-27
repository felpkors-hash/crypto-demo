import { useState } from 'react'
import type { SimboloActivo } from './data/activos'
import { ProveedorCartera } from './ui/ProveedorCartera'
import { Historial } from './ui/Historial'
import { Inicio } from './ui/Inicio'
import { Operar } from './ui/Operar'
import { PantallaMercado } from './ui/PantallaMercado'
import './ui/Aplicacion.css'

type Pantalla = 'inicio' | 'mercados' | 'operar' | 'historial'

const PANTALLAS: readonly { id: Pantalla; etiqueta: string }[] = [
  { id: 'inicio', etiqueta: 'Inicio' },
  { id: 'mercados', etiqueta: 'Mercados' },
  { id: 'operar', etiqueta: 'Operar' },
  { id: 'historial', etiqueta: 'Historial' },
]

function App() {
  const [pantalla, setPantalla] = useState<Pantalla>('inicio')
  const [simbolo, setSimbolo] = useState<SimboloActivo>('BTCUSDT')

  return (
    <ProveedorCartera>
      <div className="app-shell">
        <header className="app-topbar">
          <a className="app-brand" href="#inicio" onClick={(event) => { event.preventDefault(); setPantalla('inicio') }}>
            <span className="app-brand__mark">C</span><span>crypto<span className="app-brand__accent">demo</span></span>
          </a>
          <nav className="app-navigation" aria-label="Navegación principal">
            {PANTALLAS.map((item) => (
              <button key={item.id} type="button" className={pantalla === item.id ? 'app-navigation__link is-active' : 'app-navigation__link'} aria-current={pantalla === item.id ? 'page' : undefined} onClick={() => setPantalla(item.id)}>{item.etiqueta}</button>
            ))}
          </nav>
          <span className="demo-badge">Paper trading</span>
        </header>
        {pantalla === 'inicio' && <Inicio />}
        {pantalla === 'mercados' && <PantallaMercado onOperar={(activo) => { setSimbolo(activo); setPantalla('operar') }} />}
        {pantalla === 'operar' && <Operar simbolo={simbolo} onSimbolo={setSimbolo} />}
        {pantalla === 'historial' && <Historial />}
        <nav className="mobile-navigation" aria-label="Navegación móvil">
          {PANTALLAS.map((item) => (
            <button key={item.id} type="button" className={pantalla === item.id ? 'mobile-navigation__item is-active' : 'mobile-navigation__item'} aria-current={pantalla === item.id ? 'page' : undefined} onClick={() => setPantalla(item.id)}>
              <span className={`mobile-navigation__icon mobile-navigation__icon--${item.id}`} aria-hidden="true" />
              <span>{item.etiqueta}</span>
            </button>
          ))}
        </nav>
      </div>
    </ProveedorCartera>
  )
}

export default App
