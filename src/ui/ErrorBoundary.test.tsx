import { describe, expect, it } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import { ErrorBoundary } from './ErrorBoundary'

describe('ErrorBoundary', () => {
  it('muestra una acción de recarga al entrar en estado de error', () => {
    const boundary = new ErrorBoundary({ children: null })
    boundary.state = ErrorBoundary.getDerivedStateFromError(
      new Error('fallo de renderizado'),
    )

    const html = renderToStaticMarkup(boundary.render())

    expect(html).toContain('role="alert"')
    expect(html).toContain('Algo salió mal')
    expect(html).toContain('>Recargar</button>')
  })
})
