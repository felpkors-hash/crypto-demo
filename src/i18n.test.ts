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

  it('traduce la sexta pregunta obligatoria del registro al portugués brasileño', () => {
    expect(
      traducir(
        'En el plazo estimado, ¿cuál es el resultado esperado?',
        'pt-BR',
      ),
    ).toBe('No prazo estimado, qual é o resultado esperado?')
    expect(traducir('Más de 30%', 'pt-BR')).toBe('Mais de 30%')
  })

  it('traduce el aviso general de simulación en ambos idiomas', () => {
    const aviso =
      'Herramienta educativa de simulación y análisis. El saldo y las operaciones son ficticios; las cotizaciones son de mercado. No ofrece predicciones ni promesas y no opera con dinero real ni envía órdenes a exchanges.'

    expect(traducir(aviso, 'es')).toContain('No ofrece predicciones ni promesas')
    expect(traducir(aviso, 'pt-BR')).toContain('Não oferece previsões nem promessas')
  })

  it('distingue compra y venta spot y traduce las etiquetas de perfil', () => {
    expect(traducir('Comprar {activo}', 'es', { activo: 'BTC' })).toBe(
      'Comprar BTC',
    )
    expect(traducir('Vender {activo}', 'pt-BR', { activo: 'BTC' })).toBe(
      'Vender BTC',
    )
    expect(traducir('Horizonte de inversión', 'pt-BR')).toBe(
      'Horizonte de investimento',
    )
    expect(traducir('Sin respuestas', 'pt-BR')).toBe('Sem respostas')
  })

  it('presenta la navegación y el acceso como operación educativa en ambos idiomas', () => {
    expect(traducir('Operar', 'es')).toBe('Operar')
    expect(traducir('Operar', 'pt-BR')).toBe('Operar')
    expect(traducir('Inicia sesión para operar', 'es')).toBe(
      'Inicia sesión para operar',
    )
    expect(traducir('Inicia sesión para operar', 'pt-BR')).toBe(
      'Entre para operar',
    )
  })

  it('describe la edad mínima como dato declarado y no como verificación documental', () => {
    const edad =
      'El registro está destinado a personas mayores de 18 años, conforme a la validación de la fecha de nacimiento.'

    expect(traducir(edad, 'es')).toContain('declarada por la persona usuaria')
    expect(traducir(edad, 'pt-BR')).toContain('declarada pela pessoa usuária')
    expect(traducir(edad, 'es')).not.toContain('validación')
    expect(traducir(edad, 'pt-BR')).not.toContain('validação')
  })

  it('no muestra nombres de proveedores técnicos en mensajes dirigidos al usuario', () => {
    const mensajes = [
      'Supabase no está configurado.',
      'No se pudo conectar con Supabase. Inténtalo de nuevo.',
      'Las tablas de seguimiento aún no están disponibles en Supabase.',
      'Configura Supabase e inicia sesión para guardar escenarios hipotéticos.',
      'Estos datos se usan solo para prestar la simulación educativa y sincronizar tu cuenta. La app se aloja en Vercel y usa Supabase para autenticación y base de datos; no vende datos ni envía órdenes a exchanges.',
    ] as const

    for (const idioma of ['es', 'pt-BR'] as const) {
      for (const mensaje of mensajes) {
        expect(traducir(mensaje, idioma)).not.toContain('Supabase')
        expect(traducir(mensaje, idioma)).not.toContain('Vercel')
      }
    }
  })
})
