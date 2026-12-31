import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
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
  ejecutarCatchUpLiquidaciones,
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
  const intentoCatchUpActual = useRef(-1)
  const catchUpEnCursoRef = useRef(false)
  const catchUpPendienteRef = useRef(false)
  const [intentoCatchUp, setIntentoCatchUp] = useState(0)
  const [catchUpPendiente, setCatchUpPendiente] = useState(false)
  const [catchUpEjecutando, setCatchUpEjecutando] = useState(false)
  const [avisoCatchUp, setAvisoCatchUp] = useState(false)
  const {
    liquidarPorMark,
    cargandoCartera,
    migracionPendiente,
    estado,
    recargarCartera,
    limpiarAvisoSincronizacion,
    resultadoIncierto,
    abrir: abrirCartera,
    persistirLiquidacionCatchUp,
  } = cartera
  const versionSesion = auth.versionSesion
  const reintentarCatchUp = useCallback(() => {
    if (catchUpEnCursoRef.current) {
      return
    }
    if (estado.posiciones.length === 0) {
      catchUpPendienteRef.current = false
      setCatchUpPendiente(false)
      setAvisoCatchUp(false)
      setCatchUpEjecutando(false)
      return
    }
    limpiarAvisoSincronizacion()
    if (resultadoIncierto) {
      void recargarCartera()
    }
    setIntentoCatchUp((actual) => actual + 1)
    setCatchUpEjecutando(true)
  }, [
    estado.posiciones.length,
    limpiarAvisoSincronizacion,
    recargarCartera,
    resultadoIncierto,
  ])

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
      intentoCatchUpActual.current === intentoCatchUp
    ) {
      return
    }

    const posicionesAbiertas = estado.posiciones
    if (posicionesAbiertas.length === 0) {
      catchUpPendienteRef.current = false
      intentoCatchUpActual.current = intentoCatchUp
      return
    }

    intentoCatchUpActual.current = intentoCatchUp
    catchUpEnCursoRef.current = true
    catchUpPendienteRef.current = true

    void Promise.resolve()
      .then(() => {
        setCatchUpPendiente(true)
        setCatchUpEjecutando(true)
        return ejecutarCatchUpLiquidaciones(estado, {
          obtenerVelasMark: obtenerVelasMarkHistoricas,
          ahora,
          persistir: true,
          persistirLiquidacion: repositorio
            ? persistirLiquidacionCatchUp
            : undefined,
        })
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
        if (resultado.completado) {
          catchUpPendienteRef.current = false
          setCatchUpPendiente(false)
          setAvisoCatchUp(false)
        } else {
          setAvisoCatchUp(true)
        }
        catchUpEnCursoRef.current = false
        setCatchUpEjecutando(false)
      })
      .catch((error) => {
        setAvisoCatchUp(true)
        catchUpEnCursoRef.current = false
        setCatchUpEjecutando(false)
        console.error('Error en catch-up de liquidaciones:', error)
      })
  }, [
    ahora,
    cargandoCartera,
    migracionPendiente,
    estado,
    repositorio,
    usuarioId,
    recargarCartera,
    intentoCatchUp,
    persistirLiquidacionCatchUp,
  ])

  useEffect(() => {
    if (
      cargandoCartera ||
      migracionPendiente !== null ||
      catchUpPendiente
    ) {
      return
    }

    evaluarMarksPendientes(
      mark,
      ahora,
      ultimosEvaluados.current,
      versionSesion ?? 0,
      auth.obtenerVersionSesion ?? (() => versionSesion ?? 0),
      liquidarPorMark,
      catchUpPendienteRef.current,
    )
  }, [
    ahora,
    auth.obtenerVersionSesion,
    cargandoCartera,
    catchUpPendiente,
    liquidarPorMark,
    mark,
    migracionPendiente,
    versionSesion,
  ])

  const abrir = useCallback(
    (solicitud: Parameters<typeof cartera.abrir>[0]) =>
      catchUpPendienteRef.current
        ? Promise.resolve({ ok: false as const, error: 'CARGANDO_CARTERA' as const })
        : abrirCartera(solicitud),
    [abrirCartera],
  )
  const carteraConCatchUp = useMemo(
    () => ({
      ...cartera,
      abrir,
      catchUpPendiente,
      avisoCatchUp,
      catchUpEjecutando,
      reintentarCatchUp,
    }),
    [
      cartera,
      abrir,
      catchUpPendiente,
      avisoCatchUp,
      catchUpEjecutando,
      reintentarCatchUp,
    ],
  )

  return (
    <ContextoCartera.Provider value={carteraConCatchUp}>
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
