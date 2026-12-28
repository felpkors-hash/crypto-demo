import { useContext } from 'react'
import type { AnchorHTMLAttributes, MouseEvent, ReactNode } from 'react'
import { ContextoNavegacion } from './contextoNavegacion'
import { rutaAUrl } from './rutas'
import type { Ruta } from './rutas'

type PropsEnlace = Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'href'> & {
  ruta: Ruta
  children: ReactNode
}

export function Enlace({ ruta, children, onClick, ...resto }: PropsEnlace) {
  const navegacion = useContext(ContextoNavegacion)
  const href = rutaAUrl(ruta)

  function manejarClick(evento: MouseEvent<HTMLAnchorElement>): void {
    onClick?.(evento)
    if (
      evento.defaultPrevented ||
      evento.button !== 0 ||
      evento.metaKey ||
      evento.ctrlKey ||
      evento.shiftKey ||
      evento.altKey ||
      navegacion === null
    ) {
      return
    }
    evento.preventDefault()
    navegacion.navegar(ruta)
  }

  return (
    <a href={href} onClick={manejarClick} {...resto}>
      {children}
    </a>
  )
}
