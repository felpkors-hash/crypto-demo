import { Component } from 'react'
import type { ErrorInfo, ReactNode } from 'react'

type Props = {
  children: ReactNode
}

type State = {
  hasError: boolean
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

  private recargar = (): void => {
    window.location.reload()
  }

  render(): ReactNode {
    if (this.state.hasError) {
      return (
        <main className="app-content error-boundary" role="alert">
          <h1>Algo salió mal</h1>
          <p>No se pudo mostrar esta pantalla.</p>
          <button type="button" className="boton boton--primario" onClick={this.recargar}>
            Recargar
          </button>
        </main>
      )
    }

    return this.props.children
  }
}
