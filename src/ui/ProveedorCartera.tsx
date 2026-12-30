import { useEffect, useMemo, useRef } from 'react'
import type { ReactNode } from 'react'
import { ContextoAuth, useAuthApp } from '../data/contextoAuth'
import { ContextoCartera } from '../data/contextoCartera'
import {
  ContextoMercado,
  useMercadoApp,
} from '../data/contextoMercado'
import type { MercadoApp } from '../data/contextoMercado'
import { ContextoReloj, useAhora } from '../data/contextoReloj'
import { evaluarMarksPendientes } from '../data/liquidacionesAutomaticas'
import type { UltimosMarksEvaluados } from '../data/liquidacionesAutomaticas'
import { crearRepositorioSupabase } from '../data/repositorioSupabase'
import { crearRepositorioSupabaseNormalizado } from '../data/repositorioSupabaseNormalizado'
import type { RepositorioCarteraRemota } from '../data/almacenCarteraRemota'
import { supabase } from '../data/supabase'
import { useAuth } from '../data/useAuth'
import type { EstadoAuth } from '../data/useAuth'
import { useCartera } from '../data/useCartera'
import { usePreciosActivos } from '../data/usePreciosEnVivo'
import { useReloj } from '../data/useReloj'
import type { PreciosPorActivo } from '../data/tipos'
import {
  ejecutarCatchUpLiquidacionesPersistida,
  obtenerVelasMarkHistoricas,
} from '../data/catchUpLiquidaciones'
import { CLAVE_ALMACEN_CARTERA_UNIFICADA } from '../data/almacenCarteraUnificada'

function ProveedorAuth({ children }: { children: ReactNode }) {
  const auth = useAuth()
  return (
    <ContextoAuth.Provider value={auth}>{children}</ContextoAuth.Provider>
  )
}

function ProveedorMercado({ children }: { children: ReactNode }) {
  const { spot, mark } = usePreciosActivos()
  const valor = useMemo<MercadoApp>(() => ({ spot, mark }), [spot, mark])
  return (
    <ContextoMercado.Provider value={valor}>{children}</ContextoMercado.Provider>
  )
}

function ProveedorReloj({ children }: { children: ReactNode }) {
  const ahora = useReloj(1000)
  return (
    <ContextoReloj.Provider value={ahora}>{children}</ContextoReloj.Provider>
  )
}

type PropsCarteraPrivada = {
  auth: EstadoAuth
  repositorio: RepositorioCarteraRemota | null
  mark: PreciosPorActivo
  ahora: number
  usuarioId: string | null
  children: ReactNode
}

function CarteraPrivada({
  auth,
  repositorio,
  mark,
  ahora,
  usuarioId,
  children,
}: PropsCarteraPrivada) {
  const cartera = useCartera({
    repositorio,
    usuarioId,
    versionSesion: auth.versionSesion,
    obtenerVersionSesion: auth.obtenerVersionSesion,
    remotoConfigurado: auth.configurado,
  })
  const ultimosEvaluados = useRef<UltimosMarksEvaluados>({})
  const cargandoAnterior = useRef(cartera.cargandoCartera)
  const catchUpEjecutado = useRef(false)
  const {
    liquidarPorMark,
    cargandoCartera,
    migracionPendiente,
    estado,
    recargarCartera,
  } = cartera
  const versionSesion = auth.versionSesion

  useEffect(() => {
    ultimosEvaluados.current = {}
  }, [usuarioId, versionSesion])

  useEffect(() => {
    if (cargandoAnterior.current && !cargandoCartera) {
      ultimosEvaluados.current = {}
    }
    cargandoAnterior.current = cargandoCartera
  }, [cargandoCartera])

  // Catch-up de liquidaciones ocurridas con la app cerrada.
  // Se ejecuta una sola vez tras cargar la cartera, antes de evaluar marks en vivo.
  useEffect(() => {
    if (
      cargandoCartera ||
      migracionPendiente !== null ||
      catchUpEjecutado.current
    ) {
      return
    }

    const posicionesAbiertas = estado.posiciones
    if (posicionesAbiertas.length === 0) {
      catchUpEjecutado.current = true
      return
    }

    catchUpEjecutado.current = true

    void ejecutarCatchUpLiquidacionesPersistida(estado, {
      obtenerVelasMark: obtenerVelasMarkHistoricas,
      ahora,
      persistir: true,
    })
      .then((resultado) => {
        if (resultado.liquidadas.length > 0) {
          // Forzar que useCartera recargue el estado desde la fuente de verdad
          // (localStorage en modo local, Supabase en modo remoto).
          if (repositorio && usuarioId) {
            void recargarCartera()
          } else {
            window.dispatchEvent(
              new StorageEvent('storage', {
                key: CLAVE_ALMACEN_CARTERA_UNIFICADA,
              }),
            )
          }
        }
      })
      .catch((error) => {
        console.error('Error en catch-up de liquidaciones:', error)
      })
  }, [ahora, cargandoCartera, migracionPendiente, estado, repositorio, usuarioId, recargarCartera])

  useEffect(() => {
    if (cargandoCartera || migracionPendiente !== null) {
      return
    }

    evaluarMarksPendientes(
      mark,
      ahora,
      ultimosEvaluados.current,
      versionSesion ?? 0,
      auth.obtenerVersionSesion ?? (() => versionSesion ?? 0),
      liquidarPorMark,
    )
  }, [
    ahora,
    auth.obtenerVersionSesion,
    cargandoCartera,
    liquidarPorMark,
    mark,
    migracionPendiente,
    versionSesion,
  ])

  return (
    <ContextoCartera.Provider value={cartera}>
      {children}
    </ContextoCartera.Provider>
  )
}

function ProveedorDatosPrivados({ children }: { children: ReactNode }) {
  const auth = useAuthApp()
  const { mark } = useMercadoApp()
  const ahora = useAhora()
  // La cartera privada solo se monta con sesión autenticada.
  // Sin Supabase configurado se mantiene un modo local explícito de desarrollo.
  const modoLocalDesarrollo = !auth.configurado
  const usuarioId = auth.usuario?.id ?? null
  const modoBD = (import.meta.env.VITE_MODO_BD ?? 'json') as
    | 'json'
    | 'normalizado'
  const repositorio = useMemo<RepositorioCarteraRemota | null>(() => {
    if (!supabase) {
      return null
    }
    if (modoBD === 'normalizado') {
      return crearRepositorioSupabaseNormalizado(supabase)
    }
    return crearRepositorioSupabase(supabase)
  }, [modoBD])

  if (!modoLocalDesarrollo && usuarioId === null) {
    return <>{children}</>
  }

  return (
    <CarteraPrivada
      key={modoLocalDesarrollo ? 'modo-local-desarrollo' : usuarioId}
      auth={auth}
      repositorio={modoLocalDesarrollo ? null : repositorio}
      mark={mark}
      ahora={ahora}
      usuarioId={modoLocalDesarrollo ? null : usuarioId}
    >
      {children}
    </CarteraPrivada>
  )
}

export function ProveedorCartera({
  children,
}: {
  children: ReactNode
}) {
  return (
    <ProveedorAuth>
      <ProveedorMercado>
        <ProveedorReloj>
          <ProveedorDatosPrivados>{children}</ProveedorDatosPrivados>
        </ProveedorReloj>
      </ProveedorMercado>
    </ProveedorAuth>
  )
}
