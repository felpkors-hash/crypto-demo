import { useCallback, useMemo, useState } from 'react'
import { SIMBOLOS_ACTIVOS } from './activos'
import type { SimboloActivo } from './activos'
import {
  URL_WS_MARK_COMBINADO,
  URL_WS_SPOT_COMBINADO,
  parsearMarkPriceActivo,
  parsearPrecioSpotActivo,
} from './binance'
import type { PrecioActivoParseado } from './binance'
import { useConexionWebSocket } from './useConexionWebSocket'
import type {
  EstadoConexion,
  PrecioEnVivo,
  PreciosPorActivo,
} from './tipos'

export type PrecioPorSimbolo = {
  precio: number | null
  cambio24h?: number | null
  actualizadoEn: number | null
}

export type EstadoPreciosPorSimbolo = Record<
  SimboloActivo,
  PrecioPorSimbolo
>

export type PreciosEnVivo = {
  spot: PreciosPorActivo
  mark: PreciosPorActivo
}

export function crearEstadoPreciosInicial(): EstadoPreciosPorSimbolo {
  const estado = {} as EstadoPreciosPorSimbolo

  for (const simbolo of SIMBOLOS_ACTIVOS) {
    estado[simbolo] = { precio: null, actualizadoEn: null }
  }

  return estado
}

export function aplicarPrecioActivo(
  anterior: EstadoPreciosPorSimbolo,
  actualizacion: PrecioActivoParseado,
  actualizadoEn: number,
): EstadoPreciosPorSimbolo {
  const cambio24h =
    actualizacion.cambio24h ?? anterior[actualizacion.simbolo].cambio24h

  return {
    ...anterior,
    [actualizacion.simbolo]: {
      precio: actualizacion.precio,
      actualizadoEn,
      ...(cambio24h !== undefined && cambio24h !== null ? { cambio24h } : {}),
    },
  }
}

export function construirPreciosEnVivo(
  estadoPorSimbolo: EstadoPreciosPorSimbolo,
  conexion: {
    estado: EstadoConexion
    intentosReconexion: number
  },
): PreciosPorActivo {
  const precios = {} as PreciosPorActivo

  for (const simbolo of SIMBOLOS_ACTIVOS) {
    const dato = estadoPorSimbolo[simbolo]

    precios[simbolo] = {
      precio: dato.precio,
      actualizadoEn: dato.actualizadoEn,
      estado: conexion.estado,
      intentosReconexion: conexion.intentosReconexion,
      ...(dato.cambio24h !== undefined && dato.cambio24h !== null
        ? { cambio24h: dato.cambio24h }
        : {}),
    } satisfies PrecioEnVivo
  }

  return precios
}

function usePreciosDesdeWebSocket(
  url: string,
  parsear: (datos: unknown) => PrecioActivoParseado | null,
): PreciosPorActivo {
  const [porSimbolo, setPorSimbolo] = useState<EstadoPreciosPorSimbolo>(
    crearEstadoPreciosInicial,
  )

  const alMensaje = useCallback(
    (datos: unknown) => {
      const actualizacion = parsear(datos)

      if (actualizacion === null) {
        return
      }

      const actualizadoEn = Date.now()
      setPorSimbolo((anterior) =>
        aplicarPrecioActivo(anterior, actualizacion, actualizadoEn),
      )
    },
    [parsear],
  )

  const { estado, intentosReconexion } = useConexionWebSocket(url, alMensaje)

  return useMemo(
    () =>
      construirPreciosEnVivo(porSimbolo, {
        estado,
        intentosReconexion,
      }),
    [porSimbolo, estado, intentosReconexion],
  )
}

export function usePreciosActivos(): PreciosEnVivo {
  const spot = usePreciosDesdeWebSocket(
    URL_WS_SPOT_COMBINADO,
    parsearPrecioSpotActivo,
  )
  const mark = usePreciosDesdeWebSocket(
    URL_WS_MARK_COMBINADO,
    parsearMarkPriceActivo,
  )

  return { spot, mark }
}
