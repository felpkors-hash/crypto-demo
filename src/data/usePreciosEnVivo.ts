import { useCallback, useState } from 'react'
import {
  URL_WS_MARK_PRICE,
  URL_WS_SPOT_TICKER,
  parsearMarkPrice,
  parsearPrecioSpot,
} from './binance'
import { useConexionWebSocket } from './useConexionWebSocket'
import type { PrecioEnVivo } from './tipos'

function usePrecioDesdeWebSocket(
  url: string,
  parsear: (datos: unknown) => number | null,
): PrecioEnVivo {
  const [precio, setPrecio] = useState<number | null>(null)
  const [actualizadoEn, setActualizadoEn] = useState<number | null>(null)

  const alMensaje = useCallback(
    (datos: unknown) => {
      const nuevoPrecio = parsear(datos)

      if (nuevoPrecio === null) {
        return
      }

      setPrecio(nuevoPrecio)
      setActualizadoEn(Date.now())
    },
    [parsear],
  )

  const { estado, intentosReconexion } = useConexionWebSocket(url, alMensaje)

  return { precio, actualizadoEn, estado, intentosReconexion }
}

export function usePrecioSpot(): PrecioEnVivo {
  return usePrecioDesdeWebSocket(URL_WS_SPOT_TICKER, parsearPrecioSpot)
}

export function useMarkPriceFuturos(): PrecioEnVivo {
  return usePrecioDesdeWebSocket(URL_WS_MARK_PRICE, parsearMarkPrice)
}
