import { useCallback, useEffect, useRef, useState } from 'react'
import { ACTIVOS } from './activos'
import { construirPreciosPorActivo, clienteBinance } from './mercadoBinance'
import type { PrecioMercado } from './tiposMercado'

const INTERVALO_REFRESCO_MS = 5_000

export type PreciosMercadoApp = Record<string, PrecioMercado>

export function crearPreciosInicial(): PreciosMercadoApp {
  const precios: PreciosMercadoApp = {}

  for (const activo of ACTIVOS) {
    precios[activo.simbolo] = {
      simbolo: activo.simbolo,
      precio: null,
      cambio24h: null,
      volumen24h: null,
      actualizadoEn: null,
      fuente: 'binance',
      estado: 'cargando',
      mensajeEstado: 'Cargando cotización…',
    }
  }

  return precios
}

export function usePreciosMercado(): {
  precios: PreciosMercadoApp
  estado: 'listo' | 'error' | 'cargando'
  error: string | null
  reintentar: () => void
} {
  const [precios, setPrecios] = useState<PreciosMercadoApp>(crearPreciosInicial)
  const [estado, setEstado] = useState<'listo' | 'error' | 'cargando'>('cargando')
  const [error, setError] = useState<string | null>(null)
  const intervaloRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const cargarPrecios = useCallback(async (): Promise<void> => {
    setEstado('cargando')
    setError(null)

    try {
      const spot = await clienteBinance.obtenerPreciosSpot()

      const ahora = Date.now()
      const siguientes = construirPreciosPorActivo(spot, ACTIVOS, ahora)

      setPrecios(siguientes)
      setEstado('listo')
      setError(null)
    } catch (errorCarga) {
      const mensaje =
        errorCarga instanceof Error
          ? errorCarga.message
          : 'No se pudieron cargar los precios de mercado.'

      setError(mensaje)
      setEstado('error')
    }
  }, [])

  useEffect(() => {
    void cargarPrecios()

    intervaloRef.current = setInterval(() => {
      void cargarPrecios()
    }, INTERVALO_REFRESCO_MS)

    return () => {
      if (intervaloRef.current !== null) {
        clearInterval(intervaloRef.current)
        intervaloRef.current = null
      }
    }
  }, [cargarPrecios])

  const reintentar = useCallback(() => {
    void cargarPrecios()
  }, [cargarPrecios])

  return { precios, estado, error, reintentar }
}
