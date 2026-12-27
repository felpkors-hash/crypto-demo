import {
  CONFIG_POR_DEFECTO,
  abrirPosicion,
  calcularPnL,
  cerrarPosicion,
  cierreParcial,
  evaluarLiquidaciones,
  liquidarPosicion,
  precioLiquidacion,
  valorCartera,
} from '../engine'
import type {
  Cartera,
  CodigoError,
  Lado,
  Posicion,
  Resultado,
  ResultadoCierre,
  ResultadoCompra,
  ResultadoLiquidacion,
  ResultadoVenta,
} from '../engine'
import { SIMBOLO, SIMBOLOS_ACTIVOS, obtenerActivo } from './activos'
import { obtenerBloqueoOperacion, obtenerPrecioVigente } from './precios'
import type { BloqueoOperacion } from './precios'
import type { PrecioEnVivo, PreciosMercado } from './tipos'
import {
  SALDO_INICIAL_USDT,
  crearOperacionCompra,
  crearOperacionVenta,
} from './carteraSpot'
import type { Operacion } from './carteraSpot'

export type OperacionApertura = {
  id?: string
  tipo: 'apertura'
  timestamp: number
  posicion: Posicion
}

export type OperacionCierre = {
  id?: string
  tipo: 'cierre'
  timestamp: number
  posicion: Posicion
  resultado: ResultadoCierre
}

export type OperacionCierreParcial = {
  id?: string
  tipo: 'cierre-parcial'
  timestamp: number
  posicion: Posicion
  fraccion: number
  resultado: ResultadoCierre
  posicionRestante: Posicion
}

export type OrigenLiquidacion = 'automatica' | 'intento-cierre'

export type OperacionLiquidacion = {
  id?: string
  tipo: 'liquidacion'
  timestamp: number
  posicion: Posicion
  precioMark: number
  precioLiquidacion: number
  resultado: ResultadoLiquidacion
  origen: OrigenLiquidacion
}

export type OperacionApalancada =
  | OperacionApertura
  | OperacionCierre
  | OperacionCierreParcial
  | OperacionLiquidacion

export type EstadoCartera = {
  cartera: Cartera
  posiciones: Posicion[]
  operaciones: Operacion[]
  operacionesApalancadas: OperacionApalancada[]
}

export type CodigoErrorUnificada =
  | CodigoError
  | 'POSICION_NO_ENCONTRADA'
  | 'POSICION_DUPLICADA'

export type ResultadoUnificado<T> =
  | { ok: true; valor: T }
  | { ok: false; error: CodigoErrorUnificada }

export type SolicitudApertura = {
  simbolo?: string
  lado: Lado
  margin: number
  leverage: number
  precio: number
}

export type SolicitudAperturaConId = SolicitudApertura & {
  id: string
  timestamp: number
}

export type VistaPreviaApertura = {
  posicion: Posicion
  saldoRestante: number
  notional: number
  precioLiquidacion: number
  comision: number
}

export type EventoApalancado =
  | {
      tipo: 'cierre'
      posicion: Posicion
      resultado: ResultadoCierre
    }
  | {
      tipo: 'cierre-parcial'
      posicion: Posicion
      fraccion: number
      resultado: ResultadoCierre
      posicionRestante: Posicion
    }
  | {
      tipo: 'liquidacion'
      liquidacion: OperacionLiquidacion
    }

export type ValorGestionApalancada = {
  estado: EstadoCartera
  evento: EventoApalancado
}

export type ResultadoGestion = ResultadoUnificado<ValorGestionApalancada>

export type ValoracionUnificada = {
  valorSpot: number | null
  valorPosiciones: number | null
  gananciaSpotNoRealizada: number | null
  pnlPosiciones: number | null
  valorTotal: number | null
}

export type FilaDistribucionActivo = {
  simbolo: string
  codigo: string
  valorSpot: number | null
  valorPosiciones: number | null
  valorTotal: number | null
  porcentaje: number | null
}

export type DistribucionCartera = {
  saldo: number
  porcentajeSaldo: number | null
  activos: FilaDistribucionActivo[]
  valorTotal: number | null
}

function clonarActivos(cartera: Cartera): Cartera['activos'] {
  return cartera.activos.map((activo) => ({ ...activo }))
}

function clonarPosicion(posicion: Posicion): Posicion {
  return { ...posicion }
}

export function crearEstadoCarteraInicial(): EstadoCartera {
  return {
    cartera: {
      saldo: SALDO_INICIAL_USDT,
      activos: [],
    },
    posiciones: [],
    operaciones: [],
    operacionesApalancadas: [],
  }
}

export function aplicarCompraSpot(
  estado: EstadoCartera,
  resultado: ResultadoCompra,
): EstadoCartera {
  return {
    ...estado,
    cartera: {
      saldo: resultado.cartera.saldo,
      activos: clonarActivos(resultado.cartera),
    },
    operaciones: [...estado.operaciones, crearOperacionCompra(resultado)],
  }
}

export function aplicarVentaSpot(
  estado: EstadoCartera,
  resultado: ResultadoVenta,
): EstadoCartera {
  return {
    ...estado,
    cartera: {
      saldo: resultado.cartera.saldo,
      activos: clonarActivos(resultado.cartera),
    },
    operaciones: [...estado.operaciones, crearOperacionVenta(resultado)],
  }
}

export function previsualizarApertura(
  estado: EstadoCartera,
  solicitud: SolicitudApertura,
): Resultado<VistaPreviaApertura> {
  const resultado = abrirPosicion(
    {
      id: 'previsualizacion',
      simbolo: solicitud.simbolo ?? SIMBOLO,
      lado: solicitud.lado,
      precio: solicitud.precio,
      margin: solicitud.margin,
      leverage: solicitud.leverage,
      tipoOrden: 'taker',
      saldoDisponible: estado.cartera.saldo,
      timestamp: 0,
    },
    CONFIG_POR_DEFECTO,
  )

  if (!resultado.ok) {
    return resultado
  }

  const { posicion, saldoRestante } = resultado.valor

  return {
    ok: true,
    valor: {
      posicion,
      saldoRestante,
      notional: posicion.margin * posicion.leverage,
      precioLiquidacion: precioLiquidacion(posicion, CONFIG_POR_DEFECTO),
      comision: posicion.openFee,
    },
  }
}

export function abrirPosicionEnCartera(
  estado: EstadoCartera,
  solicitud: SolicitudAperturaConId,
): ResultadoUnificado<{
  estado: EstadoCartera
  posicion: Posicion
  saldoRestante: number
}> {
  if (estado.posiciones.some((posicion) => posicion.id === solicitud.id)) {
    return { ok: false, error: 'POSICION_DUPLICADA' }
  }

  const resultado = abrirPosicion(
    {
      id: solicitud.id,
      simbolo: solicitud.simbolo ?? SIMBOLO,
      lado: solicitud.lado,
      precio: solicitud.precio,
      margin: solicitud.margin,
      leverage: solicitud.leverage,
      tipoOrden: 'taker',
      saldoDisponible: estado.cartera.saldo,
      timestamp: solicitud.timestamp,
    },
    CONFIG_POR_DEFECTO,
  )

  if (!resultado.ok) {
    return resultado
  }

  const { posicion, saldoRestante } = resultado.valor
  const posicionCopiada = clonarPosicion(posicion)
  const apertura: OperacionApertura = {
    tipo: 'apertura',
    timestamp: posicion.timestamp,
    posicion: clonarPosicion(posicion),
  }

  return {
    ok: true,
    valor: {
      estado: {
        ...estado,
        cartera: {
          saldo: saldoRestante,
          activos: clonarActivos(estado.cartera),
        },
        posiciones: [
          ...estado.posiciones.map(clonarPosicion),
          posicionCopiada,
        ],
        operacionesApalancadas: [
          ...estado.operacionesApalancadas,
          apertura,
        ],
      },
      posicion: posicionCopiada,
      saldoRestante,
    },
  }
}

function construirLiquidacion(
  estado: EstadoCartera,
  indice: number,
  precioMark: number,
  timestamp: number,
  origen: OrigenLiquidacion,
): ResultadoGestion {
  const posicion = estado.posiciones[indice]
  const resultado = liquidarPosicion(posicion, timestamp)

  if (!resultado.ok) {
    return resultado
  }

  const liquidacion: OperacionLiquidacion = {
    tipo: 'liquidacion',
    timestamp,
    posicion: clonarPosicion(posicion),
    precioMark,
    precioLiquidacion: precioLiquidacion(posicion, CONFIG_POR_DEFECTO),
    resultado: resultado.valor,
    origen,
  }

  return {
    ok: true,
    valor: {
      estado: {
        ...estado,
        cartera: {
          saldo: estado.cartera.saldo,
          activos: clonarActivos(estado.cartera),
        },
        posiciones: estado.posiciones
          .filter((_, posicionIndice) => posicionIndice !== indice)
          .map(clonarPosicion),
        operacionesApalancadas: [
          ...estado.operacionesApalancadas,
          liquidacion,
        ],
      },
      evento: {
        tipo: 'liquidacion',
        liquidacion,
      },
    },
  }
}

export function cerrarPosicionEnCartera(
  estado: EstadoCartera,
  posicionId: string,
  precio: number,
  timestamp: number,
): ResultadoGestion {
  const indice = estado.posiciones.findIndex(
    (posicion) => posicion.id === posicionId,
  )

  if (indice === -1) {
    return { ok: false, error: 'POSICION_NO_ENCONTRADA' }
  }

  const posicion = estado.posiciones[indice]
  const resultado = cerrarPosicion(
    posicion,
    precio,
    'taker',
    CONFIG_POR_DEFECTO,
    timestamp,
  )

  if (!resultado.ok) {
    if (resultado.error === 'POSICION_DEBE_LIQUIDARSE') {
      return construirLiquidacion(
        estado,
        indice,
        precio,
        timestamp,
        'intento-cierre',
      )
    }

    return resultado
  }

  const cierre: OperacionCierre = {
    tipo: 'cierre',
    timestamp,
    posicion: clonarPosicion(posicion),
    resultado: resultado.valor,
  }

  return {
    ok: true,
    valor: {
      estado: {
        ...estado,
        cartera: {
          saldo: estado.cartera.saldo + resultado.valor.montoDevuelto,
          activos: clonarActivos(estado.cartera),
        },
        posiciones: estado.posiciones
          .filter((_, posicionIndice) => posicionIndice !== indice)
          .map(clonarPosicion),
        operacionesApalancadas: [
          ...estado.operacionesApalancadas,
          cierre,
        ],
      },
      evento: {
        tipo: 'cierre',
        posicion: clonarPosicion(posicion),
        resultado: resultado.valor,
      },
    },
  }
}

export function cierreParcialEnCartera(
  estado: EstadoCartera,
  posicionId: string,
  fraccion: number,
  precio: number,
  timestamp: number,
): ResultadoGestion {
  const indice = estado.posiciones.findIndex(
    (posicion) => posicion.id === posicionId,
  )

  if (indice === -1) {
    return { ok: false, error: 'POSICION_NO_ENCONTRADA' }
  }

  const posicion = estado.posiciones[indice]
  const resultado = cierreParcial(
    posicion,
    fraccion,
    precio,
    'taker',
    CONFIG_POR_DEFECTO,
    timestamp,
  )

  if (!resultado.ok) {
    if (resultado.error === 'POSICION_DEBE_LIQUIDARSE') {
      return construirLiquidacion(
        estado,
        indice,
        precio,
        timestamp,
        'intento-cierre',
      )
    }

    return resultado
  }

  const { resultado: cierre, posicionRestante } = resultado.valor
  const parcial: OperacionCierreParcial = {
    tipo: 'cierre-parcial',
    timestamp,
    posicion: clonarPosicion(posicion),
    fraccion,
    resultado: cierre,
    posicionRestante: clonarPosicion(posicionRestante),
  }

  return {
    ok: true,
    valor: {
      estado: {
        ...estado,
        cartera: {
          saldo: estado.cartera.saldo + cierre.montoDevuelto,
          activos: clonarActivos(estado.cartera),
        },
        posiciones: estado.posiciones.map((item, posicionIndice) =>
          posicionIndice === indice
            ? clonarPosicion(posicionRestante)
            : clonarPosicion(item),
        ),
        operacionesApalancadas: [
          ...estado.operacionesApalancadas,
          parcial,
        ],
      },
      evento: {
        tipo: 'cierre-parcial',
        posicion: clonarPosicion(posicion),
        fraccion,
        resultado: cierre,
        posicionRestante: clonarPosicion(posicionRestante),
      },
    },
  }
}

export function liquidarAutomaticamente(
  estado: EstadoCartera,
  simbolo: string,
  markPrice: number,
  timestamp: number,
): { estado: EstadoCartera; liquidadas: OperacionLiquidacion[] } {
  const posicionesDelActivo = estado.posiciones.filter(
    (posicion) => posicion.simbolo === simbolo,
  )

  if (posicionesDelActivo.length === 0) {
    return { estado, liquidadas: [] }
  }

  const resultado = evaluarLiquidaciones(
    posicionesDelActivo,
    markPrice,
    CONFIG_POR_DEFECTO,
    timestamp,
  )

  if (!resultado.ok || resultado.valor.length === 0) {
    return { estado, liquidadas: [] }
  }

  const posicionesPorId = new Map(
    posicionesDelActivo.map((posicion) => [posicion.id, posicion]),
  )
  const liquidadas: OperacionLiquidacion[] = []
  const idsLiquidados = new Set<string>()

  for (const liquidacion of resultado.valor) {
    if (idsLiquidados.has(liquidacion.posicionId)) {
      continue
    }

    const posicion = posicionesPorId.get(liquidacion.posicionId)

    if (!posicion) {
      continue
    }

    idsLiquidados.add(posicion.id)
    liquidadas.push({
      tipo: 'liquidacion',
      timestamp: liquidacion.timestamp,
      posicion: clonarPosicion(posicion),
      precioMark: markPrice,
      precioLiquidacion: precioLiquidacion(posicion, CONFIG_POR_DEFECTO),
      resultado: liquidacion,
      origen: 'automatica',
    })
  }

  if (liquidadas.length === 0) {
    return { estado, liquidadas: [] }
  }

  return {
    estado: {
      ...estado,
      cartera: {
        saldo: estado.cartera.saldo,
        activos: clonarActivos(estado.cartera),
      },
      posiciones: estado.posiciones
        .filter((posicion) => !idsLiquidados.has(posicion.id))
        .map(clonarPosicion),
      operacionesApalancadas: [
        ...estado.operacionesApalancadas,
        ...liquidadas,
      ],
    },
    liquidadas,
  }
}

export function liquidarConMarkPrice(
  estado: EstadoCartera,
  simbolo: string,
  mark: PrecioEnVivo,
  ahora: number,
): {
  estado: EstadoCartera
  liquidadas: OperacionLiquidacion[]
  bloqueo: BloqueoOperacion | null
} {
  const bloqueo = obtenerBloqueoOperacion(mark, ahora)

  if (
    bloqueo !== null ||
    mark.precio === null ||
    !Number.isFinite(mark.precio) ||
    mark.precio <= 0
  ) {
    return {
      estado,
      liquidadas: [],
      bloqueo: bloqueo ?? 'sin-precio',
    }
  }

  return {
    ...liquidarAutomaticamente(estado, simbolo, mark.precio, ahora),
    bloqueo: null,
  }
}

function obtenerPreciosVigentes(
  precios: Readonly<Partial<Record<string, PrecioEnVivo>>>,
  simbolos: readonly string[],
  ahora: number,
): Record<string, number> | null {
  const vigentes: Record<string, number> = {}

  for (const simbolo of simbolos) {
    const precio = obtenerPrecioVigente(precios[simbolo], ahora)

    if (precio === null) {
      return null
    }

    vigentes[simbolo] = precio
  }

  return vigentes
}

export function valorarCarteraUnificada(
  estado: EstadoCartera,
  precios: PreciosMercado,
  ahora: number,
): ValoracionUnificada {
  let valorSpot: number | null = 0
  let gananciaSpotNoRealizada: number | null = 0

  if (estado.cartera.activos.length > 0) {
    const preciosSpot = obtenerPreciosVigentes(
      precios.spot,
      estado.cartera.activos.map((activo) => activo.simbolo),
      ahora,
    )

    if (preciosSpot !== null) {
      const valoracion = valorCartera(estado.cartera, preciosSpot)

      if (valoracion.ok) {
        valorSpot = valoracion.valor.valorActivos
        gananciaSpotNoRealizada = valoracion.valor.gananciaNoRealizadaTotal
      } else {
        valorSpot = null
        gananciaSpotNoRealizada = null
      }
    } else {
      valorSpot = null
      gananciaSpotNoRealizada = null
    }
  }

  let valorPosiciones: number | null = 0
  let pnlPosiciones: number | null = 0

  if (estado.posiciones.length > 0) {
    const preciosMark = obtenerPreciosVigentes(
      precios.mark,
      estado.posiciones.map((posicion) => posicion.simbolo),
      ahora,
    )

    if (preciosMark !== null) {
      valorPosiciones = 0
      pnlPosiciones = 0

      for (const posicion of estado.posiciones) {
        const precioMark = preciosMark[posicion.simbolo]
        const pnl = calcularPnL(posicion, precioMark)
        pnlPosiciones += pnl
        valorPosiciones += Math.max(0, posicion.margin + pnl)
      }
    } else {
      valorPosiciones = null
      pnlPosiciones = null
    }
  }

  const valorTotal =
    valorSpot !== null && valorPosiciones !== null
      ? estado.cartera.saldo + valorSpot + valorPosiciones
      : null

  return {
    valorSpot,
    valorPosiciones,
    gananciaSpotNoRealizada,
    pnlPosiciones,
    valorTotal,
  }
}

export function calcularDistribucionCartera(
  estado: EstadoCartera,
  precios: PreciosMercado,
  ahora: number,
): DistribucionCartera {
  const valoracion = valorarCarteraUnificada(estado, precios, ahora)
  const simbolos = new Set<string>(SIMBOLOS_ACTIVOS)

  for (const activo of estado.cartera.activos) {
    simbolos.add(activo.simbolo)
  }

  for (const posicion of estado.posiciones) {
    simbolos.add(posicion.simbolo)
  }

  const filas = [...simbolos].map((simbolo) => {
    const activo = estado.cartera.activos.find(
      (item) => item.simbolo === simbolo,
    )
    let valorSpot: number | null = 0

    if (activo) {
      const precioSpot = obtenerPrecioVigente(precios.spot[simbolo], ahora)
      valorSpot =
        precioSpot === null ? null : activo.cantidad * precioSpot
    }

    const posiciones = estado.posiciones.filter(
      (posicion) => posicion.simbolo === simbolo,
    )
    let valorPosiciones: number | null = 0

    if (posiciones.length > 0) {
      const precioMark = obtenerPrecioVigente(precios.mark[simbolo], ahora)

      if (precioMark === null) {
        valorPosiciones = null
      } else {
        let subtotal = 0

        for (const posicion of posiciones) {
          const pnl = calcularPnL(posicion, precioMark)
          subtotal += Math.max(0, posicion.margin + pnl)
        }

        valorPosiciones = subtotal
      }
    }

    const valorTotal =
      valorSpot !== null && valorPosiciones !== null
        ? valorSpot + valorPosiciones
        : null
    const total = valoracion.valorTotal
    const porcentaje =
      total !== null && total > 0 && valorTotal !== null
        ? (valorTotal / total) * 100
        : null

    return {
      simbolo,
      codigo: obtenerActivo(simbolo)?.codigo ?? simbolo,
      valorSpot,
      valorPosiciones,
      valorTotal,
      porcentaje,
    } satisfies FilaDistribucionActivo
  })

  const total = valoracion.valorTotal

  return {
    saldo: estado.cartera.saldo,
    porcentajeSaldo:
      total !== null && total > 0
        ? (estado.cartera.saldo / total) * 100
        : null,
    activos: filas,
    valorTotal: total,
  }
}
