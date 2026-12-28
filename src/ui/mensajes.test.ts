import { describe, expect, it } from 'vitest'
import type { Posicion } from '../engine'
import type { OperacionLiquidacion } from '../data/carteraUnificada'
import {
  explicarLiquidacion,
  mensajeErrorApalancado,
  mensajeErrorPersistencia,
} from './mensajes'
import { formatearUsdt } from './formato'

const posicion: Posicion = {
  id: 'pos-1',
  simbolo: 'BTCUSDT',
  lado: 'long',
  entryPrice: 50_000,
  margin: 1000,
  leverage: 10,
  quantity: 0.2,
  openFee: 5,
  tipoOrden: 'taker',
  timestamp: 100,
}

function liquidacion(
  origen: OperacionLiquidacion['origen'],
): OperacionLiquidacion {
  return {
    tipo: 'liquidacion',
    timestamp: 200,
    posicion,
    precioMark: 45_000,
    precioLiquidacion: 45_227.75,
    resultado: {
      posicionId: 'pos-1',
      timestamp: 200,
      montoDevuelto: 0,
      pnlNeto: -1005,
    },
    origen,
  }
}

describe('mensajes de apalancamiento', () => {
  it('explica una liquidación automática con mark, liquidación y pérdidas', () => {
    const texto = explicarLiquidacion(liquidacion('automatica'))

    expect(texto).toContain('Liquidación automática')
    expect(texto).toContain('Long 10x')
    expect(texto).toContain('45.000,00 USDT')
    expect(texto).toContain('45.227,75 USDT')
    expect(texto).toContain(`${formatearUsdt(posicion.margin)} USDT`)
    expect(texto).toContain(`${formatearUsdt(posicion.openFee)} USDT`)
  })

  it('explica una liquidación al intentar cerrar', () => {
    const texto = explicarLiquidacion(liquidacion('intento-cierre'))

    expect(texto).toContain('al intentar cerrar')
    expect(texto).toContain('zona de liquidación')
    expect(texto).toContain('45.227,75 USDT')
  })

  it('traduce los errores del motor y de la cartera unificada', () => {
    expect(mensajeErrorApalancado('SALDO_INSUFICIENTE')).toContain('Saldo')
    expect(mensajeErrorApalancado('MARGEN_INVALIDO')).toContain('margen')
    expect(mensajeErrorApalancado('LEVERAGE_INVALIDO')).toContain('1 y 100')
    expect(mensajeErrorApalancado('FRACCION_INVALIDA')).toContain('porcentaje')
    expect(mensajeErrorApalancado('POSICION_NO_ENCONTRADA')).toContain(
      'ya no está abierta',
    )
    expect(mensajeErrorApalancado('SIN_SESION')).toBe(
      'Inicia sesión para simular.',
    )
  })

  it('indica que no se debe operar mientras el resultado remoto sea incierto', () => {
    expect(mensajeErrorPersistencia('RESULTADO_INCIERTO')).toContain(
      'Recarga la cartera',
    )
  })
})
