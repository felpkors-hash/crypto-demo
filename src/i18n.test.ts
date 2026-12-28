import { describe, expect, it } from 'vitest'
import {
  detectarIdioma,
  sonTraduccionesCompletas,
  traducir,
} from './i18n'

describe('traducciones de EyesFX', () => {
  it('incluye una traducción no vacía para cada clave en ambos idiomas', () => {
    expect(sonTraduccionesCompletas()).toBe(true)
  })

  it('detecta portugués brasileño y español según el idioma preferido', () => {
    expect(detectarIdioma(['pt-BR', 'es-AR'])).toBe('pt-BR')
    expect(detectarIdioma(['en-US', 'es-AR'])).toBe('es')
    expect(detectarIdioma(['en-US'])).toBe('es')
  })

  it('interpela parámetros de una traducción en portugués', () => {
    expect(
      traducir('Cargando velas de {codigo}…', 'pt-BR', { codigo: 'BTC' }),
    ).toBe('Carregando candles de BTC…')
  })

  it('traduce el aviso general de simulación en ambos idiomas', () => {
    const aviso =
      'Herramienta educativa de simulación y análisis. El saldo y las operaciones son ficticios; las cotizaciones son de mercado. No ofrece predicciones ni promesas y no opera con dinero real ni envía órdenes a exchanges.'

    expect(traducir(aviso, 'es')).toContain('No ofrece predicciones ni promesas')
    expect(traducir(aviso, 'pt-BR')).toContain('Não oferece previsões nem promessas')
  })
})
