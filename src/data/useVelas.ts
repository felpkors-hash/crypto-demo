import { useCallback, useEffect, useRef, useState } from 'react'
import {
  LIMITE_VELAS,
  parsearKlines,
  parsearMensajeKline,
  urlKlineWs,
  urlKlines,
} from './binance'
import { useConexionWebSocket } from './useConexionWebSocket'
import { aplicarVelaEnVivo, combinarHistorialConVivo } from './velas'
import type {
  EstadoCargaVelas,
  EstadoConexion,
  IntervaloVela,
  Vela,
} from './tipos'

export type ResultadoVelas = {
  velas: Vela[]
  estadoCarga: EstadoCargaVelas
  error: string | null
  estadoConexion: EstadoConexion
  intentosReconexion: number
  reintentar: () => void
}

type CargaVelas = {
  clave: string
  velas: Vela[]
  estadoCarga: EstadoCargaVelas
  error: string | null
}

export function useVelas(intervalo: IntervaloVela): ResultadoVelas {
  const [versionReintento, setVersionReintento] = useState(0)
  const clave = `${intervalo}:${versionReintento}`
  const [carga, setCarga] = useState<CargaVelas>(() => ({
    clave,
    velas: [],
    estadoCarga: 'cargando',
    error: null,
  }))
  const vivasDuranteCargaRef = useRef<Vela[]>([])
  const capturandoVivasRef = useRef(false)

  const alMensaje = useCallback(
    (datos: unknown) => {
      const vela = parsearMensajeKline(datos)

      if (!vela) {
        return
      }

      if (capturandoVivasRef.current) {
        vivasDuranteCargaRef.current.push(vela)
      }

      setCarga((anterior) => {
        const mismaCarga = anterior.clave === clave

        return {
          clave,
          velas: aplicarVelaEnVivo(
            mismaCarga ? anterior.velas : [],
            vela,
          ),
          estadoCarga: mismaCarga ? anterior.estadoCarga : 'cargando',
          error: mismaCarga ? anterior.error : null,
        }
      })
    },
    [clave],
  )

  const { estado, intentosReconexion, reconexiones } = useConexionWebSocket(
    urlKlineWs(intervalo),
    alMensaje,
  )

  useEffect(() => {
    const controlador = new AbortController()
    let activo = true

    vivasDuranteCargaRef.current = []
    capturandoVivasRef.current = true

    async function cargarHistorial(): Promise<void> {
      try {
        const respuesta = await fetch(urlKlines(intervalo, LIMITE_VELAS), {
          signal: controlador.signal,
        })

        if (!respuesta.ok) {
          throw new Error(`Respuesta HTTP ${respuesta.status}`)
        }

        const datos: unknown = await respuesta.json()

        if (!activo) {
          return
        }

        const historial = parsearKlines(datos)
        const vivas = vivasDuranteCargaRef.current.map((vela) => ({
          ...vela,
        }))
        capturandoVivasRef.current = false

        setCarga((anterior) => {
          const base = anterior.clave === clave ? anterior.velas : []

          return {
            clave,
            velas: combinarHistorialConVivo(base, historial, vivas),
            estadoCarga: 'listo',
            error: null,
          }
        })
      } catch (errorCarga: unknown) {
        if (
          !activo ||
          (errorCarga instanceof Error && errorCarga.name === 'AbortError')
        ) {
          return
        }

        capturandoVivasRef.current = false

        setCarga((anterior) => {
          // Una recarga en segundo plano nunca borra las velas ya visibles.
          if (anterior.clave === clave && anterior.estadoCarga === 'listo') {
            return anterior
          }

          return {
            clave,
            velas: anterior.clave === clave ? anterior.velas : [],
            estadoCarga: 'error',
            error: 'No se pudo cargar el historial de velas de Binance.',
          }
        })
      }
    }

    void cargarHistorial()

    return () => {
      activo = false
      controlador.abort()
      capturandoVivasRef.current = false
    }
  }, [clave, intervalo, reconexiones])

  const reintentar = useCallback(() => {
    setVersionReintento((valor) => valor + 1)
  }, [])

  const mismaCarga = carga.clave === clave

  return {
    velas: mismaCarga ? carga.velas : [],
    estadoCarga: mismaCarga ? carga.estadoCarga : 'cargando',
    error: mismaCarga ? carga.error : null,
    estadoConexion: estado,
    intentosReconexion,
    reintentar,
  }
}
