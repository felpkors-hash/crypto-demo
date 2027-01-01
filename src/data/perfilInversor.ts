import type { User } from '@supabase/supabase-js'
import { supabase } from './supabase'

export type PerfilInversorBase = {
  experiencia: 'ninguna' | 'menos-un-ano' | 'uno-a-tres' | 'mas-de-tres'
  horizonte: 'menos-de-un-ano' | 'uno-a-tres' | 'tres-a-cinco' | 'mas-de-cinco'
  objetivo: 'aprender' | 'preservar' | 'crecimiento' | 'ingresos'
  tolerancia: 'baja' | 'media' | 'alta'
  conocimiento: 'ninguno' | 'basico' | 'intermedio' | 'avanzado'
}

export type ResultadoEsperadoInversion = '8' | '8-a-15' | '15-a-30' | 'mas-de-30'

export type PerfilInversor = PerfilInversorBase & {
  resultadoEsperado: ResultadoEsperadoInversion
}

export type PerfilInversorGuardado = PerfilInversorBase & {
  resultadoEsperado?: ResultadoEsperadoInversion
}

export type DatosPerfilInversor = {
  numero_cuenta: string | null
  perfil_inversor: PerfilInversorGuardado | null
}

const OPCIONES_PERFIL_BASE: {
  [K in keyof PerfilInversorBase]: readonly PerfilInversorBase[K][]
} = {
  experiencia: ['ninguna', 'menos-un-ano', 'uno-a-tres', 'mas-de-tres'],
  horizonte: ['menos-de-un-ano', 'uno-a-tres', 'tres-a-cinco', 'mas-de-cinco'],
  objetivo: ['aprender', 'preservar', 'crecimiento', 'ingresos'],
  tolerancia: ['baja', 'media', 'alta'],
  conocimiento: ['ninguno', 'basico', 'intermedio', 'avanzado'],
}

const CLAVES_PERFIL_BASE: readonly (keyof PerfilInversorBase)[] = [
  'experiencia',
  'horizonte',
  'objetivo',
  'tolerancia',
  'conocimiento',
]

const OPCIONES_RESULTADO_ESPERADO: readonly ResultadoEsperadoInversion[] = [
  '8',
  '8-a-15',
  '15-a-30',
  'mas-de-30',
]

export function crearNumeroCuenta(): string {
  const bytes = new Uint8Array(8)
  globalThis.crypto.getRandomValues(bytes)
  const codigo = Array.from(bytes, (byte) =>
    byte.toString(16).padStart(2, '0'),
  ).join('')
  return `EFX-${codigo.toUpperCase()}`
}

function esPerfilInversor(valor: unknown): valor is PerfilInversorGuardado {
  if (typeof valor !== 'object' || valor === null || Array.isArray(valor)) {
    return false
  }

  const datos = valor as Record<string, unknown>
  const respuestasBaseValidas = CLAVES_PERFIL_BASE.every((clave) => {
    const respuesta = datos[clave]
    return (
      typeof respuesta === 'string' &&
      OPCIONES_PERFIL_BASE[clave].some((opcion) => opcion === respuesta)
    )
  })
  if (!respuestasBaseValidas) return false

  const claves = Object.keys(datos)
  if (claves.length === CLAVES_PERFIL_BASE.length) {
    return true
  }
  if (claves.length !== CLAVES_PERFIL_BASE.length + 1) {
    return false
  }

  const resultadoEsperado = datos.resultadoEsperado
  return (
    typeof resultadoEsperado === 'string' &&
    OPCIONES_RESULTADO_ESPERADO.some((opcion) => opcion === resultadoEsperado)
  )
}

export function leerDatosPerfilInversor(usuario: User): DatosPerfilInversor {
  const metadata = usuario.user_metadata
  const numeroCuenta =
    typeof metadata.numero_cuenta === 'string' &&
    /^EFX-[0-9A-F]{16}$/.test(metadata.numero_cuenta)
      ? metadata.numero_cuenta
      : null

  return {
    numero_cuenta: numeroCuenta,
    perfil_inversor: esPerfilInversor(metadata.perfil_inversor)
      ? metadata.perfil_inversor
      : null,
  }
}

export type ResultadoGuardarPerfilInversor =
  | { ok: true; numeroCuenta: string }
  | { ok: false; error: string }

export async function guardarPerfilInversor(
  numeroCuenta: string,
  perfil: PerfilInversor,
): Promise<ResultadoGuardarPerfilInversor> {
  if (!supabase) {
    return { ok: false, error: 'El perfil no está disponible en este momento.' }
  }

  const { error } = await supabase.auth.updateUser({
    data: {
      numero_cuenta: numeroCuenta,
      perfil_inversor: perfil,
    },
  })

  if (error) {
    return { ok: false, error: 'No se pudo guardar el perfil de inversor.' }
  }

  return { ok: true, numeroCuenta }
}

export async function asegurarNumeroCuenta(
  usuario: User,
): Promise<ResultadoGuardarPerfilInversor> {
  const datos = leerDatosPerfilInversor(usuario)
  if (datos.numero_cuenta !== null) {
    return {
      ok: true,
      numeroCuenta: datos.numero_cuenta,
    }
  }

  if (!supabase) {
    return { ok: false, error: 'El número de cuenta no está disponible.' }
  }

  const numeroCuenta = crearNumeroCuenta()
  const { error } = await supabase.auth.updateUser({
    data: { numero_cuenta: numeroCuenta },
  })

  if (error) {
    return { ok: false, error: 'No se pudo guardar el número de cuenta.' }
  }

  return { ok: true, numeroCuenta }
}
