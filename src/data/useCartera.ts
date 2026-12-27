import { useCallback, useEffect, useRef, useState } from 'react'
import { comprarActivo, venderActivo } from '../engine'
import type {
  Lado,
  Posicion,
  ResultadoCartera,
  ResultadoCompra,
  ResultadoVenta,
} from '../engine'
import { SIMBOLO } from './activos'
import { CLAVE_ALMACEN_CARTERA } from './almacenCartera'
import {
  CLAVE_ALMACEN_CARTERA_UNIFICADA,
  cargarCarteraUnificada,
  ejecutarMutacionCartera,
  liquidarAutomaticamentePersistida,
  reiniciarAlmacenCartera,
} from './almacenCarteraUnificada'
import {
  abrirPosicionEnCartera,
  aplicarCompraSpot,
  aplicarVentaSpot,
  crearEstadoCarteraInicial,
  cierreParcialEnCartera,
  cerrarPosicionEnCartera,
} from './carteraUnificada'
import type {
  EstadoCartera,
  EventoApalancado,
  OperacionLiquidacion,
  ResultadoUnificado,
} from './carteraUnificada'
import type { PrecioEnVivo } from './tipos'

export type SolicitudAperturaHook = {
  simbolo?: string
  lado: Lado
  margin: number
  leverage: number
  precio: number
  timestamp: number
}

export type UseCarteraResultado = {
  estado: EstadoCartera
  comprar: (
    monto: number,
    precio: number,
    timestamp: number,
    simbolo?: string,
  ) => ResultadoCartera<ResultadoCompra>
  vender: (
    cantidad: number,
    precio: number,
    timestamp: number,
    simbolo?: string,
  ) => ResultadoCartera<ResultadoVenta>
  abrir: (
    solicitud: SolicitudAperturaHook,
  ) => ResultadoUnificado<{ posicion: Posicion; saldoRestante: number }>
  cerrar: (
    posicionId: string,
    precio: number,
    timestamp: number,
  ) => ResultadoUnificado<EventoApalancado>
  cerrarParcial: (
    posicionId: string,
    fraccion: number,
    precio: number,
    timestamp: number,
  ) => ResultadoUnificado<EventoApalancado>
  liquidarPorMark: (
    simbolo: string,
    mark: PrecioEnVivo,
    ahora: number,
  ) => OperacionLiquidacion[]
  reiniciar: () => void
}

let secuenciaId = 0

function crearIdPosicion(timestamp: number): string {
  secuenciaId += 1
  const aleatorio =
    typeof globalThis.crypto?.randomUUID === 'function'
      ? globalThis.crypto.randomUUID()
      : `${timestamp}-${secuenciaId}`

  return `pos-${aleatorio}`
}

export function useCartera(): UseCarteraResultado {
  const [estado, setEstado] = useState<EstadoCartera>(() =>
    cargarCarteraUnificada(),
  )
  const estadoRef = useRef(estado)

  const actualizar = useCallback((siguiente: EstadoCartera) => {
    estadoRef.current = siguiente
    setEstado(siguiente)
  }, [])

  useEffect(() => {
    function alCambiarAlmacen(evento: StorageEvent): void {
      if (
        evento.key !== null &&
        evento.key !== CLAVE_ALMACEN_CARTERA_UNIFICADA &&
        evento.key !== CLAVE_ALMACEN_CARTERA
      ) {
        return
      }

      actualizar(cargarCarteraUnificada())
    }

    window.addEventListener('storage', alCambiarAlmacen)

    return () => {
      window.removeEventListener('storage', alCambiarAlmacen)
    }
  }, [actualizar])

  const comprar = useCallback(
    (
      monto: number,
      precio: number,
      timestamp: number,
      simbolo: string = SIMBOLO,
    ): ResultadoCartera<ResultadoCompra> => {
      const resultado = ejecutarMutacionCartera(
        estadoRef.current,
        (vigente) => {
          const compra = comprarActivo(
            vigente.cartera,
            simbolo,
            monto,
            precio,
            timestamp,
          )

          if (!compra.ok) {
            return compra
          }

          return {
            ok: true,
            estado: aplicarCompraSpot(vigente, compra.valor),
            valor: compra.valor,
          }
        },
      )

      if (!resultado.ok) {
        return resultado
      }

      actualizar(resultado.estado)
      return { ok: true, valor: resultado.valor }
    },
    [actualizar],
  )

  const vender = useCallback(
    (
      cantidad: number,
      precio: number,
      timestamp: number,
      simbolo: string = SIMBOLO,
    ): ResultadoCartera<ResultadoVenta> => {
      const resultado = ejecutarMutacionCartera(
        estadoRef.current,
        (vigente) => {
          const venta = venderActivo(
            vigente.cartera,
            simbolo,
            cantidad,
            precio,
            timestamp,
          )

          if (!venta.ok) {
            return venta
          }

          return {
            ok: true,
            estado: aplicarVentaSpot(vigente, venta.valor),
            valor: venta.valor,
          }
        },
      )

      if (!resultado.ok) {
        return resultado
      }

      actualizar(resultado.estado)
      return { ok: true, valor: resultado.valor }
    },
    [actualizar],
  )

  const abrir = useCallback(
    (
      solicitud: SolicitudAperturaHook,
    ): ResultadoUnificado<{ posicion: Posicion; saldoRestante: number }> => {
      const resultado = ejecutarMutacionCartera(
        estadoRef.current,
        (vigente) => {
          const apertura = abrirPosicionEnCartera(vigente, {
            ...solicitud,
            id: crearIdPosicion(solicitud.timestamp),
          })

          if (!apertura.ok) {
            return apertura
          }

          return {
            ok: true,
            estado: apertura.valor.estado,
            valor: {
              posicion: apertura.valor.posicion,
              saldoRestante: apertura.valor.saldoRestante,
            },
          }
        },
      )

      if (!resultado.ok) {
        return resultado
      }

      actualizar(resultado.estado)
      return { ok: true, valor: resultado.valor }
    },
    [actualizar],
  )

  const cerrar = useCallback(
    (
      posicionId: string,
      precio: number,
      timestamp: number,
    ): ResultadoUnificado<EventoApalancado> => {
      const resultado = ejecutarMutacionCartera(
        estadoRef.current,
        (vigente) => {
          const cierre = cerrarPosicionEnCartera(
            vigente,
            posicionId,
            precio,
            timestamp,
          )

          if (!cierre.ok) {
            return cierre
          }

          return {
            ok: true,
            estado: cierre.valor.estado,
            valor: cierre.valor.evento,
          }
        },
      )

      if (!resultado.ok) {
        return resultado
      }

      actualizar(resultado.estado)
      return { ok: true, valor: resultado.valor }
    },
    [actualizar],
  )

  const cerrarParcial = useCallback(
    (
      posicionId: string,
      fraccion: number,
      precio: number,
      timestamp: number,
    ): ResultadoUnificado<EventoApalancado> => {
      const resultado = ejecutarMutacionCartera(
        estadoRef.current,
        (vigente) => {
          const cierre = cierreParcialEnCartera(
            vigente,
            posicionId,
            fraccion,
            precio,
            timestamp,
          )

          if (!cierre.ok) {
            return cierre
          }

          return {
            ok: true,
            estado: cierre.valor.estado,
            valor: cierre.valor.evento,
          }
        },
      )

      if (!resultado.ok) {
        return resultado
      }

      actualizar(resultado.estado)
      return { ok: true, valor: resultado.valor }
    },
    [actualizar],
  )

  const liquidarPorMark = useCallback(
    (
      simbolo: string,
      mark: PrecioEnVivo,
      ahora: number,
    ): OperacionLiquidacion[] => {
      const resultado = liquidarAutomaticamentePersistida(
        estadoRef.current,
        simbolo,
        mark,
        ahora,
      )

      if (resultado.liquidadas.length > 0) {
        actualizar(resultado.estado)
      }

      return resultado.liquidadas
    },
    [actualizar],
  )

  const reiniciar = useCallback(() => {
    reiniciarAlmacenCartera()
    actualizar(crearEstadoCarteraInicial())
  }, [actualizar])

  return {
    estado,
    comprar,
    vender,
    abrir,
    cerrar,
    cerrarParcial,
    liquidarPorMark,
    reiniciar,
  }
}
