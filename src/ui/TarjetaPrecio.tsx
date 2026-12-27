import type { EstadoConexion } from '../data/tipos'
import {
  etiquetaEstado,
  formatearHora,
  formatearPrecio,
} from './formato'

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
  const segundosSinActualizar =
    actualizadoEn !== null
      ? Math.max(0, Math.floor((ahora - actualizadoEn) / 1000))
      : null

  return (
    <article
      className={`tarjeta${desactualizado ? ' tarjeta--desactualizada' : ''}`}
      aria-label={titulo}
    >
      <header className="tarjeta__cabecera">
        <div>
          <h2 className="tarjeta__titulo">{titulo}</h2>
          <p className="tarjeta__descripcion">{descripcion}</p>
        </div>
        <span className={`estado estado--${estado}`}>
          <span className="estado__punto" aria-hidden="true" />
          {etiquetaEstado(estado, intentosReconexion)}
        </span>
      </header>

      <p className="tarjeta__precio">
        {precio !== null ? formatearPrecio(precio) : '—'}
        {precio !== null && <span className="tarjeta__unidad"> USDT</span>}
      </p>

      <p className="tarjeta__meta">
        {actualizadoEn !== null
          ? `Última actualización: ${formatearHora(actualizadoEn)} (hora local)`
          : 'Esperando el primer dato…'}
      </p>

      {desactualizado && segundosSinActualizar !== null && (
        <p className="aviso-precio" role="status">
          Precio desactualizado: {segundosSinActualizar} s sin actualizar
          (más de 10 s).
        </p>
      )}
    </article>
  )
}
