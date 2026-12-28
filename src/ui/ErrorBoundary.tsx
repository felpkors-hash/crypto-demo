import { Component } from 'react'
import type { ErrorInfo, ReactNode } from 'react'
import { useIdioma } from './contextoIdioma'

type Props = {
  children: ReactNode
}

type State = {
  hasError: boolean
}

function MensajeError() {
  const { t } = useIdioma()
  return (
    <main className="app-content error-boundary" role="alert">
      <h1>{t('Algo salió mal')}</h1>
      <p>{t('No se pudo mostrar esta pantalla.')}</p>
      <button
        type="button"
        className="boton boton--primario"
        onClick={() => window.location.reload()}
      >
        {t('Recargar')}
      </button>
    </main>
  )
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false }

  constructor(props: Props) {
    super(props)
  }

  static getDerivedStateFromError(_error: Error): State {
    return { hasError: true }
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo): void {
    console.error('Error no controlado en la interfaz:', error, errorInfo)
  }

  render(): ReactNode {
    if (this.state.hasError) {
      return <MensajeError />
    }

    return this.props.children
  }
}
