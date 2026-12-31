type Props = {
  id: string
  mensaje: string | null
}

export function ErrorCampo({ id, mensaje }: Props) {
  return (
    <small
      id={id}
      className="formulario-error"
      aria-live="polite"
      hidden={mensaje === null}
    >
      {mensaje ?? ''}
    </small>
  )
}
