import { useCallback, useRef, useState } from 'react'
import { comprarActivo, venderActivo } from '../engine'
import type { ResultadoCartera, ResultadoCompra, ResultadoVenta } from '../engine'
import {
  cargarCarteraSpot,
  guardarCarteraSpot,
} from './almacenCartera'
import { SIMBOLO } from './binance'
import {
  aplicarResultadoCompra,
  aplicarResultadoVenta,
  crearEstadoInicial,
} from './carteraSpot'
import type { EstadoCarteraSpot } from './carteraSpot'

export type UseCarteraSpotResultado = {
  estado: EstadoCarteraSpot
  comprar: (
    monto: number,
    precio: number,
    timestamp: number,
  ) => ResultadoCartera<ResultadoCompra>
  vender: (
    cantidad: number,
    precio: number,
    timestamp: number,
  ) => ResultadoCartera<ResultadoVenta>
  reiniciar: () => void
}

export function useCarteraSpot(): UseCarteraSpotResultado {
  const [estado, setEstado] = useState<EstadoCarteraSpot>(() =>
    cargarCarteraSpot(),
  )
  const estadoRef = useRef(estado)

  const comprar = useCallback(
    (
      monto: number,
      precio: number,
      timestamp: number,
    ): ResultadoCartera<ResultadoCompra> => {
      const resultado = comprarActivo(
        estadoRef.current.cartera,
        SIMBOLO,
        monto,
        precio,
        timestamp,
      )

      if (!resultado.ok) {
        return resultado
      }

      const siguiente = aplicarResultadoCompra(
        estadoRef.current,
        resultado.valor,
      )
      estadoRef.current = siguiente
      setEstado(siguiente)
      guardarCarteraSpot(siguiente)

      return resultado
    },
    [],
  )

  const vender = useCallback(
    (
      cantidad: number,
      precio: number,
      timestamp: number,
    ): ResultadoCartera<ResultadoVenta> => {
      const resultado = venderActivo(
        estadoRef.current.cartera,
        SIMBOLO,
        cantidad,
        precio,
        timestamp,
      )

      if (!resultado.ok) {
        return resultado
      }

      const siguiente = aplicarResultadoVenta(
        estadoRef.current,
        resultado.valor,
      )
      estadoRef.current = siguiente
      setEstado(siguiente)
      guardarCarteraSpot(siguiente)

      return resultado
    },
    [],
  )

  const reiniciar = useCallback(() => {
    const inicial = crearEstadoInicial()
    estadoRef.current = inicial
    setEstado(inicial)
    guardarCarteraSpot(inicial)
  }, [])

  return { estado, comprar, vender, reiniciar }
}
