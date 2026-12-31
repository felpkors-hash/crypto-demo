import type { User } from '@supabase/supabase-js'
import { describe, expect, it } from 'vitest'
import {
  crearNumeroCuenta,
  leerDatosPerfilInversor,
} from './perfilInversor'

function usuario(metadata: Record<string, unknown> = {}): User {
  return {
    id: 'auth-user-id-is-not-the-account-number',
    user_metadata: metadata,
  } as User
}

describe('perfil de inversor', () => {
  it('genera un número público aleatorio independiente del ID interno', () => {
    const numero = crearNumeroCuenta()

    expect(numero).toMatch(/^EFX-[0-9A-F]{16}$/)
    expect(numero).not.toContain('auth-user-id')
  })

  it('lee solo números y perfiles con el formato esperado', () => {
    const perfil = {
      experiencia: 'ninguna',
      horizonte: 'uno-a-tres',
      objetivo: 'aprender',
      tolerancia: 'media',
      conocimiento: 'basico',
    }

    expect(
      leerDatosPerfilInversor(
        usuario({
          numero_cuenta: 'EFX-0011223344556677',
          perfil_inversor: perfil,
        }),
      ),
    ).toEqual({
      numero_cuenta: 'EFX-0011223344556677',
      perfil_inversor: perfil,
    })

    expect(
      leerDatosPerfilInversor(
        usuario({
          numero_cuenta: 'auth-user-id',
          perfil_inversor: { ...perfil, tolerancia: 'no-declarada' },
        }),
      ),
    ).toEqual({ numero_cuenta: null, perfil_inversor: null })
  })
})
