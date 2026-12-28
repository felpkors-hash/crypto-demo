import { lazy, Suspense, useState } from 'react'
import type { SimboloActivo } from './data/activos'
import { AvisoSincronizacion } from './ui/AvisoSincronizacion'
import { DialogoMigracion } from './ui/DialogoMigracion'
import { PanelAcceso } from './ui/PanelAcceso'
import { ProveedorCartera } from './ui/ProveedorCartera'
import { ErrorBoundary } from './ui/ErrorBoundary'
import { useIdioma } from './ui/contextoIdioma'
import { SelectorIdioma } from './ui/SelectorIdioma'
import type { ClaveTraduccion } from './i18n'
import './ui/PanelCartera.css'
import './ui/Aplicacion.css'

const Historial = lazy(() =>
  import('./ui/Historial').then((modulo) => ({ default: modulo.Historial })),
)
const ComoFunciona = lazy(() =>
  import('./ui/ComoFunciona').then((modulo) => ({
    default: modulo.ComoFunciona,
  })),
)
const Inicio = lazy(() =>
  import('./ui/Inicio').then((modulo) => ({ default: modulo.Inicio })),
)
const Operar = lazy(() =>
  import('./ui/Operar').then((modulo) => ({ default: modulo.Operar })),
)
const PantallaMercado = lazy(() =>
  import('./ui/PantallaMercado').then((modulo) => ({
    default: modulo.PantallaMercado,
  })),
)

type Pantalla =
  | 'inicio'
  | 'mercados'
  | 'operar'
  | 'historial'
  | 'como-funciona'

const PANTALLAS: readonly { id: Pantalla; etiqueta: ClaveTraduccion }[] = [
  { id: 'inicio', etiqueta: 'Inicio' },
  { id: 'mercados', etiqueta: 'Mercados' },
  { id: 'operar', etiqueta: 'Operar' },
  { id: 'historial', etiqueta: 'Historial' },
  { id: 'como-funciona', etiqueta: 'Cómo funciona' },
]

function App() {
  const [pantalla, setPantalla] = useState<Pantalla>('inicio')
  const [simbolo, setSimbolo] = useState<SimboloActivo>('BTCUSDT')
  const { t } = useIdioma()

  return (
    <ErrorBoundary>
      <ProveedorCartera>
        <div className="app-shell">
          <header className="app-topbar">
            <a
              className="app-brand"
              href="#inicio"
              onClick={(event) => {
                event.preventDefault()
                setPantalla('inicio')
              }}
            >
              <span className="app-brand__mark">E</span>
              <span className="app-brand__accent">EyesFX</span>
            </a>
            <nav className="app-navigation" aria-label={t('Navegación principal')}>
              {PANTALLAS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={
                    pantalla === item.id
                      ? 'app-navigation__link is-active'
                      : 'app-navigation__link'
                  }
                  aria-current={pantalla === item.id ? 'page' : undefined}
                  onClick={() => setPantalla(item.id)}
                >
                  {t(item.etiqueta)}
                </button>
              ))}
            </nav>
            <SelectorIdioma />
            <PanelAcceso />
          </header>
          <aside className="demo-notice" role="note">
            {t(
              'Herramienta educativa de simulación y análisis. El saldo y las operaciones son ficticios; las cotizaciones son de mercado. No ofrece predicciones ni promesas y no opera con dinero real ni envía órdenes a exchanges.',
            )}
          </aside>
          <AvisoSincronizacion />
          <Suspense
            fallback={
              <main className="app-content" role="status">
                {t('Cargando pantalla…')}
              </main>
            }
          >
            {pantalla === 'inicio' && (
              <Inicio
                onIrMercados={() => setPantalla('mercados')}
                onOperar={(activo) => {
                  setSimbolo(activo)
                  setPantalla('operar')
                }}
              />
            )}
            {pantalla === 'mercados' && (
              <PantallaMercado
                onOperar={(activo) => {
                  setSimbolo(activo)
                  setPantalla('operar')
                }}
              />
            )}
            {pantalla === 'operar' && (
              <Operar simbolo={simbolo} onSimbolo={setSimbolo} />
            )}
            {pantalla === 'historial' && <Historial />}
            {pantalla === 'como-funciona' && <ComoFunciona />}
          </Suspense>
          <DialogoMigracion />
          <nav className="mobile-navigation" aria-label={t('Navegación móvil')}>
            {PANTALLAS.map((item) => (
              <button
                key={item.id}
                type="button"
                className={
                  pantalla === item.id
                    ? 'mobile-navigation__item is-active'
                    : 'mobile-navigation__item'
                }
                aria-current={pantalla === item.id ? 'page' : undefined}
                onClick={() => setPantalla(item.id)}
              >
                <span
                  className={`mobile-navigation__icon mobile-navigation__icon--${item.id}`}
                  aria-hidden="true"
                />
                <span>{t(item.etiqueta)}</span>
              </button>
            ))}
          </nav>
        </div>
      </ProveedorCartera>
    </ErrorBoundary>
  )
}

export default App
