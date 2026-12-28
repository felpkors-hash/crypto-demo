import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { SupabaseClient } from '@supabase/supabase-js'
import { crearRepositorioPortafolioSeguimiento } from './portafolioSeguimiento'
import type {
  ActivoSeguimiento,
  DatosPortafolioSeguimiento,
  EntradaActivoSeguimiento,
  EscenarioCfdGuardado,
  ErrorDatosSeguimiento,
  PortafolioSeguimiento,
  ReferenciaPrecioEscenario,
  ResultadoDatosSeguimiento,
} from './portafolioSeguimiento'
import type { EntradaProyeccionCfd } from '../engine/proyeccionCfd-tipos'

const DATOS_VACIOS: DatosPortafolioSeguimiento = {
  portafolios: [],
  escenarios: [],
}

export type EstadoPortafolioSeguimiento = {
  datos: DatosPortafolioSeguimiento
  cargando: boolean
  guardando: boolean
  error: ErrorDatosSeguimiento | null
  recargar: () => Promise<void>
  crearPortafolio: (
    nombre: string,
  ) => Promise<ResultadoDatosSeguimiento<PortafolioSeguimiento>>
  guardarActivo: (
    entrada: EntradaActivoSeguimiento,
  ) => Promise<ResultadoDatosSeguimiento<ActivoSeguimiento>>
  eliminarActivo: (
    activoId: string,
  ) => Promise<ResultadoDatosSeguimiento<void>>
  guardarEscenario: (
    nombre: string,
    entrada: EntradaProyeccionCfd,
    referencia: ReferenciaPrecioEscenario,
  ) => Promise<ResultadoDatosSeguimiento<EscenarioCfdGuardado>>
  eliminarEscenario: (
    escenarioId: string,
  ) => Promise<ResultadoDatosSeguimiento<void>>
}

export function usePortafolioSeguimiento(
  cliente: SupabaseClient | null,
  userId: string | null,
  cargandoSesion: boolean,
): EstadoPortafolioSeguimiento {
  const repositorio = useMemo(
    () =>
      cliente === null
        ? null
        : crearRepositorioPortafolioSeguimiento(cliente),
    [cliente],
  )
  const [datos, setDatos] = useState<DatosPortafolioSeguimiento>(DATOS_VACIOS)
  const [userIdCargado, setUserIdCargado] = useState<string | null>(null)
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState<ErrorDatosSeguimiento | null>(null)
  const solicitud = useRef(0)

  const recargar = useCallback(async () => {
    const actual = ++solicitud.current
    if (cargandoSesion || userId === null || repositorio === null) return
    try {
      const resultado = await repositorio.cargar(userId)
      if (actual !== solicitud.current) return
      if (resultado.ok) {
        setDatos(resultado.valor)
        setError(null)
      } else {
        setDatos(DATOS_VACIOS)
        setError(resultado.error)
      }
      setUserIdCargado(userId)
    } catch {
      if (actual !== solicitud.current) return
      setDatos(DATOS_VACIOS)
      setError('ERROR_RED')
      setUserIdCargado(userId)
    }
  }, [cargandoSesion, repositorio, userId])

  useEffect(() => {
    let activa = true
    queueMicrotask(() => {
      if (activa) void recargar()
    })
    return () => {
      activa = false
      solicitud.current += 1
    }
  }, [recargar])

  const cargando =
    cargandoSesion || (userId !== null && userIdCargado !== userId)
  const datosVisibles =
    userId === null || userIdCargado !== userId ? DATOS_VACIOS : datos
  const errorVisible =
    userId === null || userIdCargado !== userId ? null : error

  const ejecutar = async <T,>(
    accion: (
      repositorioActual: NonNullable<typeof repositorio>,
      usuarioActual: string,
    ) => Promise<ResultadoDatosSeguimiento<T>>,
  ): Promise<ResultadoDatosSeguimiento<T>> => {
    if (userId === null || repositorio === null) {
      const resultado = {
        ok: false,
        error: 'NO_AUTENTICADO',
      } as const
      setError(resultado.error)
      return resultado
    }
    if (guardando) {
      return { ok: false, error: 'ERROR_DESCONOCIDO' }
    }

    setGuardando(true)
    setError(null)
    try {
      const resultado = await accion(repositorio, userId)
      if (resultado.ok) {
        await recargar()
      } else {
        setError(resultado.error)
      }
      return resultado
    } catch {
      const resultado = { ok: false, error: 'ERROR_RED' } as const
      setError(resultado.error)
      return resultado
    } finally {
      setGuardando(false)
    }
  }

  return {
    datos: datosVisibles,
    cargando,
    guardando,
    error: errorVisible,
    recargar,
    crearPortafolio: (nombre) =>
      ejecutar((repo, id) => repo.crearPortafolio(id, nombre)),
    guardarActivo: (entrada) =>
      ejecutar((repo, id) => repo.guardarActivo(id, entrada)),
    eliminarActivo: (activoId) =>
      ejecutar((repo, id) => repo.eliminarActivo(id, activoId)),
    guardarEscenario: (nombre, entrada, referencia) =>
      ejecutar((repo, id) =>
        repo.guardarEscenario(id, nombre, entrada, referencia),
      ),
    eliminarEscenario: (escenarioId) =>
      ejecutar((repo, id) => repo.eliminarEscenario(id, escenarioId)),
  }
}
