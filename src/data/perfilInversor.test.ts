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

  it('acepta perfiles históricos de cinco respuestas y perfiles nuevos de seis', () => {
    const perfilHistorico = {
      experiencia: 'ninguna',
      horizonte: 'uno-a-tres',
      objetivo: 'aprender',
      tolerancia: 'media',
      conocimiento: 'basico',
    }
    const perfilNuevo = {
      ...perfilHistorico,
      resultadoEsperado: '8-a-15',
    }

    expect(
      leerDatosPerfilInversor(
        usuario({
          numero_cuenta: 'EFX-0011223344556677',
          perfil_inversor: perfilHistorico,
        }),
      ),
    ).toEqual({
      numero_cuenta: 'EFX-0011223344556677',
      perfil_inversor: perfilHistorico,
    })

    expect(
      leerDatosPerfilInversor(
        usuario({
          numero_cuenta: 'EFX-0011223344556677',
          perfil_inversor: perfilNuevo,
        }),
      ),
    ).toEqual({
      numero_cuenta: 'EFX-0011223344556677',
      perfil_inversor: perfilNuevo,
    })

    expect(
      leerDatosPerfilInversor(
        usuario({
          numero_cuenta: 'auth-user-id',
          perfil_inversor: { ...perfilNuevo, tolerancia: 'no-declarada' },
        }),
      ),
    ).toEqual({ numero_cuenta: null, perfil_inversor: null })

    expect(
      leerDatosPerfilInversor(
        usuario({
          perfil_inversor: { ...perfilNuevo, resultadoEsperado: '30-a-50' },
        }),
      ).perfil_inversor,
    ).toBeNull()
  })
})
