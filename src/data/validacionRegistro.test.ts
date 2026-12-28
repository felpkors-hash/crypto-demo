import { describe, expect, it } from 'vitest'
import {
  esMayorDeEdad,
  validarDatosRegistro,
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

  it('valida mínimo de ocho caracteres y coincidencia de contraseñas', () => {
    expect(
      validarDatosRegistro('corta7', 'corta7', '2000-01-01'),
    ).toBe('La contraseña debe tener al menos 8 caracteres.')
    expect(
      validarDatosRegistro('contraseña8', 'contraseña9', '2000-01-01'),
    ).toBe('Las contraseñas no coinciden.')
    expect(
      validarDatosRegistro('contraseña8', 'contraseña8', '2000-01-01'),
    ).toBe(null)
  })
})
