import { useAuthApp } from '../data/contextoAuth'
import { useCarteraOpcional } from '../data/contextoCartera'
import { useAhora } from '../data/contextoReloj'
import { useMercadoApp } from '../data/contextoMercado'
import { supabase } from '../data/supabase'
import type { EstadoAuth } from '../data/useAuth'
import { usePortafolioSeguimiento } from '../data/usePortafolioSeguimiento'
import { AccesoRequerido } from './AccesoRequerido'
import { Enlace } from './navegacion'
import { PanelCarteraSeguimiento } from './PanelCarteraSeguimiento'
import { ResumenCartera } from './ResumenCartera'
import { Historial } from './Historial'
import { useIdioma } from './contextoIdioma'

export type SeccionCartera = 'resumen' | 'seguimiento' | 'actividad'

const SECCIONES: readonly {
  seccion: SeccionCartera
  etiqueta: 'Resumen' | 'Seguimiento' | 'Actividad'
}[] = [
  { seccion: 'resumen', etiqueta: 'Resumen' },
  { seccion: 'seguimiento', etiqueta: 'Seguimiento' },
  { seccion: 'actividad', etiqueta: 'Actividad' },
]

export function PantallaCartera({ seccion }: { seccion: SeccionCartera }) {
  const auth = useAuthApp()
  const cartera = useCarteraOpcional()
  const { t } = useIdioma()

  if (cartera === null) {
    if (auth.cargando) {
      return (
        <main className="app-content">
          <p className="screen-status" role="status">
            {t('Comprobando tu sesión…')}
          </p>
        </main>
      )
    }
    return <AccesoRequerido />
  }

  return <ContenidoCartera auth={auth} seccion={seccion} />
}

function ContenidoCartera({
  auth,
  seccion,
}: {
  auth: EstadoAuth
  seccion: SeccionCartera
}) {
  const { t } = useIdioma()

  return (
    <main className="app-content cartera-screen">
      <header className="screen-heading">
        <p className="screen-kicker">{t('Cartera privada de simulación')}</p>
        <h1>{t('Cartera')}</h1>
        <p className="screen-description">
          {t(
            'Saldo ficticio, posiciones y actividad guardados en tu cuenta. Los precios de mercado son datos públicos en vivo.',
          )}
        </p>
      </header>
      {!auth.configurado && (
        <p className="dev-mode-banner" role="note">
          {t(
            'Modo local de desarrollo: Supabase no está configurado, así que esta cartera se guarda solo en este navegador.',
          )}
        </p>
      )}
      <nav className="cartera-tabs" aria-label={t('Secciones de la cartera')}>
        {SECCIONES.map((item) => {
          const activa = item.seccion === seccion
          return (
            <Enlace
              key={item.seccion}
              ruta={{ nombre: 'cartera', seccion: item.seccion }}
              className={
                activa ? 'cartera-tabs__link is-active' : 'cartera-tabs__link'
              }
              aria-current={activa ? 'page' : undefined}
            >
              {t(item.etiqueta)}
            </Enlace>
          )
        })}
      </nav>
      {seccion === 'resumen' && <ResumenCartera />}
      {seccion === 'seguimiento' && <SeccionSeguimiento auth={auth} />}
      {seccion === 'actividad' && <Historial />}
    </main>
  )
}

function SeccionSeguimiento({ auth }: { auth: EstadoAuth }) {
  const { spot } = useMercadoApp()
  const ahora = useAhora()
  const seguimiento = usePortafolioSeguimiento(
    supabase,
    auth.usuario?.id ?? null,
    auth.cargando,
  )

  return (
    <PanelCarteraSeguimiento
      auth={auth}
      spot={spot}
      ahora={ahora}
      seguimiento={seguimiento}
    />
  )
}
