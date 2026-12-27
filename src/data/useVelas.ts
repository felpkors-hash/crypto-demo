import { useCallback, useEffect, useState } from 'react'
import {
  LIMITE_VELAS,
  parsearKlines,
  parsearMensajeKline,
  urlKlineWs,
  urlKlines,
} from './binance'
import { useConexionWebSocket } from './useConexionWebSocket'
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

  useEffect(() => {
    const controlador = new AbortController()
    let activo = true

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

        setCarga({
          clave,
          velas: parsearKlines(datos),
          estadoCarga: 'listo',
          error: null,
        })
      } catch (errorCarga: unknown) {
        if (
          !activo ||
          (errorCarga instanceof Error && errorCarga.name === 'AbortError')
        ) {
          return
        }

        setCarga({
          clave,
          velas: [],
          estadoCarga: 'error',
          error: 'No se pudo cargar el historial de velas de Binance.',
        })
      }
    }

    void cargarHistorial()

    return () => {
      activo = false
      controlador.abort()
    }
  }, [clave, intervalo])

  const alMensaje = useCallback(
    (datos: unknown) => {
      const vela = parsearMensajeKline(datos)

      if (!vela) {
        return
      }

      setCarga((anterior) => {
        const mismaCarga = anterior.clave === clave
        const velasPrevias = mismaCarga ? anterior.velas : []
        const estadoCarga: EstadoCargaVelas = mismaCarga
          ? anterior.estadoCarga
          : 'cargando'
        const error = mismaCarga ? anterior.error : null

        if (velasPrevias.length === 0) {
          return { clave, velas: [vela], estadoCarga, error }
        }

        const ultima = velasPrevias[velasPrevias.length - 1]

        if (vela.time === ultima.time) {
          return {
            clave,
            velas: [...velasPrevias.slice(0, -1), vela],
            estadoCarga,
            error,
          }
        }

        if (vela.time > ultima.time) {
          return {
            clave,
            velas: [...velasPrevias, vela],
            estadoCarga,
            error,
          }
        }

        return mismaCarga
          ? anterior
          : { clave, velas: velasPrevias, estadoCarga, error }
      })
    },
    [clave],
  )

  const { estado, intentosReconexion } = useConexionWebSocket(
    urlKlineWs(intervalo),
    alMensaje,
  )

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
