import { useIdioma } from './contextoIdioma'

export function SelectorIdioma() {
  const { idioma, cambiarIdioma, t } = useIdioma()

  return (
    <div className="language-selector" role="group" aria-label={t('Idioma')}>
      <button
        type="button"
        className="language-selector__option"
        aria-label={t('Español')}
        aria-pressed={idioma === 'es'}
        onClick={() => cambiarIdioma('es')}
      >
        ES
      </button>
      <span className="language-selector__divider" aria-hidden="true">
        |
      </span>
      <button
        type="button"
        className="language-selector__option"
        aria-label={t('Português (Brasil)')}
        aria-pressed={idioma === 'pt-BR'}
        onClick={() => cambiarIdioma('pt-BR')}
      >
        PT
      </button>
    </div>
  )
}
