import { describe, expect, it } from 'vitest'
import {
  esMayorDeEdad,
  evaluarRequisitosContrasena,
  validarDatosRegistro,
  validarContrasenaRegistro,
  validarConfirmacionContrasena,
  validarEdadRegistro,
} from './validacionRegistro'

describe('esMayorDeEdad', () => {
  it('acepta a quien cumple 18 años en la fecha actual', () => {
    expect(esMayorDeEdad('2008-12-27', '2026-12-27')).toBe(true)
  })

  it('rechaza a quien todavía no cumple 18 años', () => {
    expect(esMayorDeEdad('2008-12-28', '2026-12-27')).toBe(false)
  })

  it('rechaza fechas inexistentes, futuras o con formato incorrecto', () => {
    expect(esMayorDeEdad('2000-02-30', '2026-12-27')).toBe(false)
    expect(esMayorDeEdad('2030-01-01', '2026-12-27')).toBe(false)
    expect(esMayorDeEdad('01-01-2000', '2026-12-27')).toBe(false)
  })

  it('aplica el límite del 1 de marzo a un cumpleaños del 29 de febrero', () => {
    expect(esMayorDeEdad('2008-02-29', '2026-02-28')).toBe(false)
    expect(esMayorDeEdad('2008-02-29', '2026-03-01')).toBe(true)
  })

  it('detecta cada requisito de contraseña y valida la coincidencia', () => {
    expect(evaluarRequisitosContrasena('Abcdefg1!')).toEqual({
      longitud: true,
      mayuscula: true,
      minuscula: true,
      numero: true,
      caracterEspecial: true,
    })
    expect(evaluarRequisitosContrasena('abcdefg1')).toEqual({
      longitud: true,
      mayuscula: false,
      minuscula: true,
      numero: true,
      caracterEspecial: false,
    })
    expect(
      validarDatosRegistro('corta7', 'corta7', '2000-01-01'),
    ).toContain('carácter especial')
    expect(
      validarDatosRegistro('Abcdefg1!', 'Abcdefg2!', '2000-01-01'),
    ).toBe('Las contraseñas no coinciden.')
    expect(
      validarDatosRegistro('Abcdefg1!', 'Abcdefg1!', '2000-01-01'),
    ).toBe(null)
  })

  it('valida contraseña, confirmación y edad por separado', () => {
    expect(validarContrasenaRegistro('corta7')).toContain('carácter especial')
    expect(
      validarConfirmacionContrasena('Abcdefg2!', 'Abcdefg1!'),
    ).toBe('Las contraseñas no coinciden.')
    expect(validarEdadRegistro('2015-01-01')).toContain('18 años')
    expect(validarEdadRegistro('1990-01-01')).toBeNull()
  })
})
