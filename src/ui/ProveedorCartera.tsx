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
import type { RepositorioCarteraRemota } from '../data/almacenCarteraRemota'
import { supabase } from '../data/supabase'
import { useAuth } from '../data/useAuth'
import type { EstadoAuth } from '../data/useAuth'
import { useCartera } from '../data/useCartera'
import { usePreciosActivos } from '../data/usePreciosEnVivo'
import { useReloj } from '../data/useReloj'
import type { PreciosPorActivo } from '../data/tipos'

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
  const { liquidarPorMark, cargandoCartera, migracionPendiente } = cartera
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
  const repositorio = useMemo(
    () => (supabase ? crearRepositorioSupabase(supabase) : null),
    [],
  )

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
