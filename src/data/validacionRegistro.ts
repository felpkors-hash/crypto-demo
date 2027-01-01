function esFechaIsoValida(fecha: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha)) {
    return false
  }

  const fechaParseada = new Date(`${fecha}T00:00:00.000Z`)
  return (
    !Number.isNaN(fechaParseada.getTime()) &&
    fechaParseada.toISOString().slice(0, 10) === fecha
  )
}

function fechaLocalActualComoIso(): string {
  const hoy = new Date()
  const anio = hoy.getFullYear()
  const mes = String(hoy.getMonth() + 1).padStart(2, '0')
  const dia = String(hoy.getDate()).padStart(2, '0')
  return `${anio}-${mes}-${dia}`
}

export type RequisitosContrasena = {
  longitud: boolean
  mayuscula: boolean
  minuscula: boolean
  numero: boolean
  caracterEspecial: boolean
}

export function evaluarRequisitosContrasena(
  contrasena: string,
): RequisitosContrasena {
  return {
    longitud: contrasena.length >= 8,
    mayuscula: /\p{Lu}/u.test(contrasena),
    minuscula: /\p{Ll}/u.test(contrasena),
    numero: /[0-9]/.test(contrasena),
    caracterEspecial: /[^\p{L}\p{N}\s]/u.test(contrasena),
  }
}

export function validarDatosRegistro(
  contrasena: string,
  confirmarContrasena: string,
  fechaNacimiento: string,
): string | null {
  return (
    validarContrasenaRegistro(contrasena) ??
    validarConfirmacionContrasena(confirmarContrasena, contrasena) ??
    validarEdadRegistro(fechaNacimiento)
  )
}

export function validarContrasenaRegistro(contrasena: string): string | null {
  const requisitos = evaluarRequisitosContrasena(contrasena)
  if (Object.values(requisitos).some((cumplido) => !cumplido)) {
    return 'La contraseña debe tener al menos 8 caracteres, una mayúscula, una minúscula, un número y un carácter especial.'
  }

  return null
}

export function validarConfirmacionContrasena(
  confirmarContrasena: string,
  contrasena: string,
): string | null {
  if (confirmarContrasena !== contrasena) {
    return 'Las contraseñas no coinciden.'
  }

  return null
}

export function validarEdadRegistro(fechaNacimiento: string): string | null {
  if (!esMayorDeEdad(fechaNacimiento)) {
    return 'Debes tener al menos 18 años para crear una cuenta.'
  }

  return null
}

export function esMayorDeEdad(
  fechaNacimiento: string,
  hoy = fechaLocalActualComoIso(),
): boolean {
  if (!esFechaIsoValida(fechaNacimiento) || !esFechaIsoValida(hoy)) {
    return false
  }

  const [anioNacimiento, mesNacimiento, diaNacimiento] = fechaNacimiento
    .split('-')
    .map(Number)
  const cumple18 = new Date(
    Date.UTC(anioNacimiento + 18, mesNacimiento - 1, diaNacimiento),
  )
    .toISOString()
    .slice(0, 10)

  return hoy >= cumple18
}
