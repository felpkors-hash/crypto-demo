import { describe, expect, it } from 'vitest'
import { crearMetadataRegistro } from './useAuth'

describe('crearMetadataRegistro', () => {
  it('incluye la fecha de nacimiento con el formato ISO requerido', () => {
    expect(
      crearMetadataRegistro({
        nombre: ' Ana ',
        apellido: ' Pérez ',
        contacto: ' 5551234 ',
        fecha_nacimiento: '2000-01-31',
      }),
    ).toEqual({
      nombre: 'Ana',
      apellido: 'Pérez',
      contacto: '5551234',
      fecha_nacimiento: '2000-01-31',
    })
  })
})
