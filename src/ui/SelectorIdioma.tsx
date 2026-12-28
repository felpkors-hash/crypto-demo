import { useIdioma } from './contextoIdioma'
import type { Idioma } from '../i18n'

function esIdioma(valor: string): valor is Idioma {
  return valor === 'es' || valor === 'pt-BR'
}

export function SelectorIdioma() {
  const { idioma, cambiarIdioma, t } = useIdioma()

  return (
    <label className="language-selector">
      <span className="visually-hidden">{t('Idioma')}</span>
      <select
        aria-label={t('Idioma')}
        value={idioma}
        onChange={(evento) => {
          if (esIdioma(evento.target.value)) {
            cambiarIdioma(evento.target.value)
          }
        }}
      >
        <option value="es">{t('Español')}</option>
        <option value="pt-BR">{t('Português (Brasil)')}</option>
      </select>
    </label>
  )
}
