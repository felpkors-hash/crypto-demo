import { describe, expect, it, vi } from 'vitest'
import {
  establecerIdiomaFormato,
  formatearBtcEntrada,
  formatearCantidadActivo,
  formatearCantidadBtc,
  formatearFechaHora,
  formatearGanancia,
  formatearUsdt,
  formatearUsdtEntrada,
} from './formato'
import { parsearNumeroDecimal } from './entradaNumerica'

describe('formato de importes', () => {
  it('muestra USDT siempre con 2 decimales', () => {
    expect(formatearUsdt(12_345.678)).toBe('12.345,68')
    expect(formatearUsdt(1000)).toBe('1000,00')
    expect(formatearUsdt(0.004)).toBe('0,00')
    expect(formatearGanancia(12.3)).toBe('+12,30')
    expect(formatearGanancia(-12.3)).toBe('-12,30')
    expect(formatearGanancia(0)).toBe('0,00')
  })

  it('muestra BTC siempre con 8 decimales', () => {
    expect(formatearCantidadBtc(0.02)).toBe('0,02000000')
    expect(formatearCantidadBtc(1.234567891)).toBe('1,23456789')
    expect(formatearCantidadBtc(12_345.5)).toBe('12.345,50000000')
  })

  it('reutiliza el formateador de cantidad para la misma precisión', () => {
    const crearFormateador = vi.spyOn(Intl, 'NumberFormat')

    try {
      expect(formatearCantidadActivo(1.234567, 6)).toBe('1,234567')
      expect(formatearCantidadActivo(2.345678, 6)).toBe('2,345678')
      expect(crearFormateador).toHaveBeenCalledTimes(1)
    } finally {
      crearFormateador.mockRestore()
    }
  })

  it('usa la configuración regional seleccionada para números y fechas', () => {
    const crearNumero = vi.spyOn(Intl, 'NumberFormat')
    const crearFecha = vi.spyOn(Intl, 'DateTimeFormat')

    establecerIdiomaFormato('pt-BR')

    try {
      expect(formatearUsdt(1234.5)).toBe('1.234,50')
      formatearFechaHora(Date.UTC(2026, 11, 27, 12, 0))
      expect(crearNumero).toHaveBeenCalledWith(
        'pt-BR',
        expect.objectContaining({ minimumFractionDigits: 2 }),
      )
      expect(crearFecha).toHaveBeenCalledWith(
        'pt-BR',
        expect.objectContaining({ hour: '2-digit', minute: '2-digit' }),
      )
    } finally {
      crearNumero.mockRestore()
      crearFecha.mockRestore()
      establecerIdiomaFormato('es')
    }
  })

  it('prepara valores editables sin separadores de miles y con 2 u 8 decimales', () => {
    expect(formatearUsdtEntrada(9995.002498750624)).toBe('9995,00')
    expect(formatearUsdtEntrada(12_345.6)).toBe('12345,60')
    expect(formatearBtcEntrada(0.1999000499)).toBe('0,19990005')
    expect(formatearBtcEntrada(12_345.123456789)).toBe('12345,12345679')
  })

  it('los valores editables se pueden volver a interpretar sin ambigüedad', () => {
    expect(parsearNumeroDecimal(formatearUsdtEntrada(9995.002498750624))).toEqual({
      ok: true,
      valor: 9995,
    })
    expect(
      parsearNumeroDecimal(formatearBtcEntrada(0.1999000499)),
    ).toEqual({
      ok: true,
      valor: 0.19990005,
    })
    expect(
      parsearNumeroDecimal(formatearBtcEntrada(12_345.123456789)),
    ).toEqual({
      ok: true,
      valor: 12_345.12345679,
    })
  })
})
