import type { EstadoConexion } from '../data/tipos'
import {
  etiquetaEstado,
  formatearHora,
  formatearNumero,
  formatearPrecio,
} from './formato'
import { useIdioma } from './contextoIdioma'
import { traducirMensaje } from '../i18n'

type Props = {
  titulo: string
  descripcion: string
  precio: number | null
  actualizadoEn: number | null
  estado: EstadoConexion
  intentosReconexion: number
  desactualizado: boolean
  ahora: number
}

export function TarjetaPrecio({
  titulo,
  descripcion,
  precio,
  actualizadoEn,
  estado,
  intentosReconexion,
  desactualizado,
  ahora,
}: Props) {
  const { idioma, t } = useIdioma()
  const segundosSinActualizar =
    actualizadoEn !== null
      ? Math.max(0, Math.floor((ahora - actualizadoEn) / 1000))
      : null

  return (
    <article
      className={`tarjeta${desactualizado ? ' tarjeta--desactualizada' : ''}`}
      aria-label={traducirMensaje(titulo, idioma)}
    >
      <header className="tarjeta__cabecera">
        <div>
          <h2 className="tarjeta__titulo">
            {traducirMensaje(titulo, idioma)}
          </h2>
          <p className="tarjeta__descripcion">
            {traducirMensaje(descripcion, idioma)}
          </p>
        </div>
        <span className={`estado estado--${estado}`}>
          <span className="estado__punto" aria-hidden="true" />
          {etiquetaEstado(estado, intentosReconexion, idioma)}
        </span>
      </header>

      <p className="tarjeta__precio">
        {precio !== null ? formatearPrecio(precio) : '—'}
        {precio !== null && <span className="tarjeta__unidad"> USDT</span>}
      </p>

      <p className="tarjeta__meta">
        {actualizadoEn !== null
          ? t('Última actualización: {hora} (hora local)', {
              hora: formatearHora(actualizadoEn),
            })
          : t('Esperando el primer dato…')}
      </p>

      {desactualizado && segundosSinActualizar !== null && (
        <p className="aviso-precio" role="status">
          {t('Precio desactualizado: {segundos} s sin actualizar (más de 10 s).', {
            segundos: formatearNumero(segundosSinActualizar),
          })}
        </p>
      )}
    </article>
  )
}
