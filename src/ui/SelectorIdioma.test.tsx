import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { traducir } from '../i18n'
import { ContextoIdioma } from './contextoIdioma'
import { SelectorIdioma } from './SelectorIdioma'

describe('selector de idioma', () => {
  it('presenta dos opciones cortas con nombres accesibles y estado seleccionado', () => {
    const html = renderToStaticMarkup(
      <ContextoIdioma.Provider
        value={{
          idioma: 'es',
          cambiarIdioma: () => undefined,
          t: (clave, parametros) => traducir(clave, 'es', parametros),
        }}
      >
        <SelectorIdioma />
      </ContextoIdioma.Provider>,
    )

    expect(html).toContain('>ES</button>')
    expect(html).toContain('>PT</button>')
    expect(html).toContain('aria-label="Español"')
    expect(html).toContain('aria-label="Português (Brasil)"')
    expect(html).toContain('aria-pressed="true"')
    expect(html).toContain('aria-pressed="false"')
  })
})
