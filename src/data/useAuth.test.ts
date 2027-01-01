import { describe, expect, it } from 'vitest'
import { crearMetadataRegistro } from './useAuth'
import type { PerfilRegistro } from './useAuth'

const datosPerfil: PerfilRegistro = {
  nombre: ' Ana ',
  apellido: ' Pérez ',
  contacto: ' 5551234 ',
  fecha_nacimiento: '2000-01-31',
  numero_cuenta: 'EFX-0011223344556677',
  perfil_inversor: {
    experiencia: 'ninguna',
    horizonte: 'uno-a-tres',
    objetivo: 'aprender',
    tolerancia: 'media',
    conocimiento: 'basico',
    resultadoEsperado: '8-a-15',
  },
}

describe('crearMetadataRegistro', () => {
  it('incluye la fecha de nacimiento con el formato ISO requerido', () => {
    expect(
      crearMetadataRegistro(datosPerfil),
    ).toEqual({
      nombre: 'Ana',
      apellido: 'Pérez',
      contacto: '5551234',
      fecha_nacimiento: '2000-01-31',
      numero_cuenta: 'EFX-0011223344556677',
      perfil_inversor: datosPerfil.perfil_inversor,
    })
  })
})
