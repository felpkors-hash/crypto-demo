import { useAuthApp } from '../data/contextoAuth'
import { useAhora } from '../data/contextoReloj'
import { useMercadoApp } from '../data/contextoMercado'
import { supabase } from '../data/supabase'
import { usePortafolioSeguimiento } from '../data/usePortafolioSeguimiento'
import { PanelEscenariosCfd } from './PanelEscenariosCfd'
import { useIdioma } from './contextoIdioma'

export function PantallaHerramientas() {
  const auth = useAuthApp()
  const { spot } = useMercadoApp()
  const ahora = useAhora()
  const { t } = useIdioma()
  const seguimiento = usePortafolioSeguimiento(
    supabase,
    auth.usuario?.id ?? null,
    auth.cargando,
  )

  return (
    <main className="app-content tools-screen">
      <header className="screen-heading">
        <p className="screen-kicker">{t('Herramientas de análisis')}</p>
        <h1>{t('Proyección de escenarios')}</h1>
        <p className="screen-description">
          {t(
            'Calcula un resultado hipotético con tus propios supuestos. No usa el saldo de la cartera ni ejecuta operaciones.',
          )}
        </p>
      </header>
      {!auth.configurado && (
        <p className="dev-mode-banner" role="note">
          {t(
            'Modo local de desarrollo: Supabase no está configurado; para guardar escenarios necesitas una cuenta.',
          )}
        </p>
      )}
      <PanelEscenariosCfd
        auth={auth}
        spot={spot}
        ahora={ahora}
        seguimiento={seguimiento}
      />
    </main>
  )
}
