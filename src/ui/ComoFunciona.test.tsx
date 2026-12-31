import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { traducir } from '../i18n'
import { ContextoIdioma } from './contextoIdioma'
import { ComoFunciona } from './ComoFunciona'

describe('sección Cómo funciona', () => {
  it('explica el producto y los datos guardados en español y portugués', () => {
    for (const idioma of ['es', 'pt-BR'] as const) {
      const html = renderToStaticMarkup(
        <ContextoIdioma.Provider
          value={{
            idioma,
            cambiarIdioma: () => undefined,
            t: (clave, parametros) => traducir(clave, idioma, parametros),
          }}
        >
          <ComoFunciona />
        </ContextoIdioma.Provider>,
      )

      expect(html).toContain(idioma === 'es' ? 'Qué es EyesFX' : 'O que é EyesFX')
      expect(html).toContain(
        idioma === 'es' ? 'Qué datos se guardan' : 'Quais dados são armazenados',
      )
      expect(html).toContain(
        idioma === 'es'
          ? 'se sincroniza con tu cuenta'
          : 'é sincronizada com ela',
      )
      expect(html).not.toContain('Supabase')
      expect(html).toContain('Spot')
      expect(html).toContain(idioma === 'es' ? 'Apalancamiento' : 'Alavancagem')
    }
  })
})
