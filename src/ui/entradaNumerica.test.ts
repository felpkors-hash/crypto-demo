import { describe, expect, it } from 'vitest'
import { mensajeErrorEntrada, parsearNumeroDecimal } from './entradaNumerica'

describe('parsearNumeroDecimal', () => {
  it('acepta enteros y decimales con coma o con punto', () => {
    expect(parsearNumeroDecimal('0,01')).toEqual({ ok: true, valor: 0.01 })
    expect(parsearNumeroDecimal('0.01')).toEqual({ ok: true, valor: 0.01 })
    expect(parsearNumeroDecimal('1000')).toEqual({ ok: true, valor: 1000 })
    expect(parsearNumeroDecimal('1000,5')).toEqual({ ok: true, valor: 1000.5 })
    expect(parsearNumeroDecimal('1000.5')).toEqual({ ok: true, valor: 1000.5 })
    expect(parsearNumeroDecimal('  12,34  ')).toEqual({ ok: true, valor: 12.34 })
    expect(parsearNumeroDecimal('0.00000001')).toEqual({
      ok: true,
      valor: 1e-8,
    })
  })

  it('rechaza textos ambiguos con separadores de miles y decimales mezclados', () => {
    for (const texto of [
      '1.000,50',
      '1,000.50',
      '1.000.000',
      '1,000,000',
      '12,34,56',
      '12.34.56',
    ]) {
      expect(parsearNumeroDecimal(texto)).toEqual({
        ok: false,
        error: 'AMBIGUO',
      })
    }
  })

  it('rechaza textos vacíos o con formato no válido', () => {
    expect(parsearNumeroDecimal('')).toEqual({ ok: false, error: 'VACIO' })
    expect(parsearNumeroDecimal('   ')).toEqual({ ok: false, error: 'VACIO' })

    for (const texto of [
      'abc',
      '12,',
      ',5',
      '12.',
      '.5',
      '-10',
      '1 000',
      '1e3',
      '10 USDT',
    ]) {
      expect(parsearNumeroDecimal(texto)).toEqual({
        ok: false,
        error: 'FORMATO_INVALIDO',
      })
    }
  })

  it('rechaza números fuera de rango', () => {
    expect(parsearNumeroDecimal('9'.repeat(400))).toEqual({
      ok: false,
      error: 'FORMATO_INVALIDO',
    })
  })
})

describe('mensajeErrorEntrada', () => {
  it('explica claramente el formato ambiguo', () => {
    const mensaje = mensajeErrorEntrada('AMBIGUO')

    expect(mensaje).toContain('ambiguo')
    expect(mensaje).toContain('coma')
    expect(mensaje).toContain('punto')
    expect(mensaje).toContain('separadores de miles')
    expect(mensaje).toContain('1.000,50')
  })

  it('explica el formato válido con ejemplos de coma y punto', () => {
    const mensaje = mensajeErrorEntrada('FORMATO_INVALIDO')

    expect(mensaje).toContain('0,01')
    expect(mensaje).toContain('0.01')
  })
})
