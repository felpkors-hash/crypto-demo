import { lazy, Suspense, useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { useAuthApp } from './data/contextoAuth'
import { useCarteraOpcional } from './data/contextoCartera'
import { AccesoRequerido } from './ui/AccesoRequerido'
import { AvisoSincronizacion } from './ui/AvisoSincronizacion'
import { DialogoMigracion } from './ui/DialogoMigracion'
import { PanelAcceso } from './ui/PanelAcceso'
import { ProveedorCartera } from './ui/ProveedorCartera'
import { ErrorBoundary } from './ui/ErrorBoundary'
import { useIdioma } from './ui/contextoIdioma'
import { SelectorIdioma } from './ui/SelectorIdioma'
import { ContextoNavegacion } from './ui/contextoNavegacion'
import { Enlace } from './ui/navegacion'
import { useRuta } from './ui/useRuta'
import { esRutaPrivada } from './ui/rutas'
import type { Ruta } from './ui/rutas'
import type { ClaveTraduccion } from './i18n'
import './estilos/componentes.css'

const PantallaMercado = lazy(() =>
  import('./ui/PantallaMercado').then((modulo) => ({
    default: modulo.PantallaMercado,
  })),
)
const DetalleMercado = lazy(() =>
  import('./ui/DetalleMercado').then((modulo) => ({
    default: modulo.DetalleMercado,
  })),
)
const Operar = lazy(() =>
  import('./ui/Operar').then((modulo) => ({ default: modulo.Operar })),
)
const PantallaCartera = lazy(() =>
  import('./ui/PantallaCartera').then((modulo) => ({
    default: modulo.PantallaCartera,
  })),
)
const PantallaHerramientas = lazy(() =>
  import('./ui/PantallaHerramientas').then((modulo) => ({
    default: modulo.PantallaHerramientas,
  })),
)
const PantallaPerfil = lazy(() =>
  import('./ui/PantallaPerfil').then((modulo) => ({
    default: modulo.PantallaPerfil,
  })),
)
const ComoFunciona = lazy(() =>
  import('./ui/ComoFunciona').then((modulo) => ({
    default: modulo.ComoFunciona,
  })),
)
const PantallaPrivacidad = lazy(() =>
  import('./ui/PantallaPrivacidad').then((modulo) => ({
    default: modulo.PantallaPrivacidad,
  })),
)
const PantallaTerminos = lazy(() =>
  import('./ui/PantallaTerminos').then((modulo) => ({
    default: modulo.PantallaTerminos,
  })),
)
const PantallaNoEncontrada = lazy(() =>
  import('./ui/PantallaNoEncontrada').then((modulo) => ({
    default: modulo.PantallaNoEncontrada,
  })),
)

type DestinoNav =
  | 'mercados'
  | 'operar'
  | 'cartera'
  | 'herramientas'
  | 'perfil'

const NAVEGACION: readonly {
  id: DestinoNav
  etiqueta: ClaveTraduccion
  ruta: Ruta
}[] = [
  { id: 'mercados', etiqueta: 'Mercados', ruta: { nombre: 'mercados' } },
  { id: 'operar', etiqueta: 'Operar', ruta: { nombre: 'operar' } },
  {
    id: 'cartera',
    etiqueta: 'Cartera',
    ruta: { nombre: 'cartera', seccion: 'resumen' },
  },
  { id: 'herramientas', etiqueta: 'Herramientas', ruta: { nombre: 'herramientas' } },
  { id: 'perfil', etiqueta: 'Perfil', ruta: { nombre: 'perfil' } },
]

function esDestinoActivo(destino: DestinoNav, ruta: Ruta): boolean {
  switch (destino) {
    case 'mercados':
      return ruta.nombre === 'mercados' || ruta.nombre === 'mercado'
    case 'operar':
      return ruta.nombre === 'operar'
    case 'cartera':
      return ruta.nombre === 'cartera'
    case 'herramientas':
      return ruta.nombre === 'herramientas'
    case 'perfil':
      return ruta.nombre === 'perfil'
  }
}

type PropsMarcoAplicacion = {
  ruta: Ruta
  children: ReactNode
}

const CLAVE_MENU_CONTRAIDO = 'eyesfx:menu-contraido:v1'

function leerMenuContraido(): boolean {
  if (typeof window === 'undefined') return false

  try {
    return window.localStorage.getItem(CLAVE_MENU_CONTRAIDO) === 'true'
  } catch (error) {
    console.error('No se pudo leer la preferencia del menú lateral.', error)
    return false
  }
}

function MarcoAplicacionConEstado({
  ruta,
  children,
}: PropsMarcoAplicacion) {
  const { t } = useIdioma()
  const [espacioAbierto, setEspacioAbierto] = useState(
    () => !leerMenuContraido(),
  )

  useEffect(() => {
    try {
      window.localStorage.setItem(
        CLAVE_MENU_CONTRAIDO,
        String(!espacioAbierto),
      )
    } catch (error) {
      console.error('No se pudo guardar la preferencia del menú lateral.', error)
    }
  }, [espacioAbierto])

  return (
    <div
      className={`app-shell${espacioAbierto ? '' : ' app-shell--nav-collapsed'}`}
    >
      <aside className="app-sidebar">
        <button
          type="button"
          className="app-sidebar__toggle"
          aria-label={t('Menú')}
          aria-expanded={espacioAbierto}
          aria-controls="app-navigation"
          onClick={() => setEspacioAbierto((abierto) => !abierto)}
        >
          <span className="app-sidebar__hamburger" aria-hidden="true">
            <span />
            <span />
            <span />
          </span>
        </button>
        <nav
          id="app-navigation"
          className="app-navigation"
          aria-label={t('Navegación principal')}
          hidden={!espacioAbierto}
        >
          {NAVEGACION.map((item) => {
            const activo = esDestinoActivo(item.id, ruta)
            return (
              <Enlace
                key={item.id}
                ruta={item.ruta}
                title={t(item.etiqueta)}
                className={
                  activo
                    ? 'app-navigation__link is-active'
                    : 'app-navigation__link'
                }
                aria-current={activo ? 'page' : undefined}
              >
                <span
                  className={`app-navigation__icon app-navigation__icon--${item.id}`}
                  aria-hidden="true"
                />
                {t(item.etiqueta)}
              </Enlace>
            )
          })}
        </nav>
      </aside>
      {children}
    </div>
  )
}

export function MarcoAplicacion(props: PropsMarcoAplicacion) {
  return <MarcoAplicacionConEstado {...props} />
}

function tituloDeRuta(ruta: Ruta, t: (clave: ClaveTraduccion) => string): string {
  switch (ruta.nombre) {
    case 'mercados':
    case 'mercado':
      return t('Mercados')
    case 'operar':
      return t('Operar')
    case 'cartera':
      return t('Cartera')
    case 'herramientas':
      return t('Herramientas')
    case 'perfil':
      return t('Perfil')
    case 'informacion':
      return t('Cómo funciona')
    case 'privacidad':
      return t('Política de privacidad')
    case 'terminos':
      return t('Términos de uso')
    case 'no-encontrada':
      return t('Página no encontrada')
  }
}

function RutaPrivada({
  ruta,
  children,
}: {
  ruta: Ruta
  children: ReactNode
}) {
  const auth = useAuthApp()
  const cartera = useCarteraOpcional()
  const { t } = useIdioma()

  if (esRutaPrivada(ruta) && cartera === null) {
    if (auth.cargando) {
      return (
        <main className="app-content">
          <p className="screen-status" role="status">
            {t('Comprobando tu sesión…')}
          </p>
        </main>
      )
    }
    return <AccesoRequerido paraPerfil={ruta.nombre === 'perfil'} />
  }

  return <>{children}</>
}

function ContenidoRuta({ ruta }: { ruta: Ruta }) {
  switch (ruta.nombre) {
    case 'mercados':
      return <PantallaMercado />
    case 'mercado':
      return <DetalleMercado simbolo={ruta.simbolo} />
    case 'operar':
      return (
        <Operar
          simbolo={ruta.simbolo ?? 'BTCUSDT'}
          accion={ruta.accion}
        />
      )
    case 'cartera':
      return (
        <RutaPrivada ruta={ruta}>
          <PantallaCartera seccion={ruta.seccion} />
        </RutaPrivada>
      )
    case 'herramientas':
      return <PantallaHerramientas />
    case 'perfil':
      return (
        <RutaPrivada ruta={ruta}>
          <PantallaPerfil />
        </RutaPrivada>
      )
    case 'informacion':
      return <ComoFunciona />
    case 'privacidad':
      return <PantallaPrivacidad />
    case 'terminos':
      return <PantallaTerminos />
    case 'no-encontrada':
      return <PantallaNoEncontrada />
  }
}

function App() {
  const { ruta, navegar } = useRuta()
  const { t } = useIdioma()

  useEffect(() => {
    document.title = `${tituloDeRuta(ruta, t)} · EyesFX`
  }, [ruta, t])

  return (
    <ErrorBoundary>
      <ContextoNavegacion.Provider value={{ ruta, navegar }}>
        <ProveedorCartera>
          <MarcoAplicacion ruta={ruta}>
            <div className="app-workspace">
              <header className="app-topbar">
                <Enlace className="app-brand app-topbar__brand" ruta={{ nombre: 'mercados' }}>
                  <span className="app-brand__accent">EyesFX</span>
                </Enlace>
                <div className="app-topbar__actions">
                  <SelectorIdioma />
                  <PanelAcceso />
                </div>
              </header>
              <AvisoSincronizacion />
              <p className="demo-brief" role="note">
                {t('Demo educativa: saldo ficticio; no se ejecutan operaciones reales.')}
              </p>
              <Suspense
                fallback={
                  <main className="app-content" role="status">
                    {t('Cargando pantalla…')}
                  </main>
                }
              >
                <ContenidoRuta ruta={ruta} />
              </Suspense>
              <footer className="app-footer">
                <nav
                  className="app-footer__nav"
                  aria-label={t('Navegación del pie de página')}
                >
                  <Enlace ruta={{ nombre: 'informacion' }}>
                    {t('How it works')}
                  </Enlace>
                  <Enlace ruta={{ nombre: 'privacidad' }}>
                    {t('Privacy Policy')}
                  </Enlace>
                  <Enlace ruta={{ nombre: 'terminos' }}>
                    {t('Terms of Use')}
                  </Enlace>
                </nav>
              </footer>
            </div>
            <DialogoMigracion />
            <nav
              className="mobile-navigation"
              aria-label={t('Navegación móvil')}
            >
              {NAVEGACION.map((item) => {
                const activo = esDestinoActivo(item.id, ruta)
                return (
                  <Enlace
                    key={item.id}
                    ruta={item.ruta}
                    className={
                      activo
                        ? 'mobile-navigation__item is-active'
                        : 'mobile-navigation__item'
                    }
                    aria-current={activo ? 'page' : undefined}
                  >
                    <span
                      className={`mobile-navigation__icon mobile-navigation__icon--${item.id}`}
                      aria-hidden="true"
                    />
                    <span>{t(item.etiqueta)}</span>
                  </Enlace>
                )
              })}
            </nav>
          </MarcoAplicacion>
        </ProveedorCartera>
      </ContextoNavegacion.Provider>
    </ErrorBoundary>
  )
}

export default App
