import type { User } from '@supabase/supabase-js'
import {
  cleanup,
  render,
  screen,
} from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { PerfilInversor } from '../data/perfilInversor'
import { ContextoAuth } from '../data/contextoAuth'
import type { EstadoAuth } from '../data/useAuth'
import { ContextoIdioma } from './contextoIdioma'
import { PantallaPerfil } from './PantallaPerfil'

const mocks = vi.hoisted(() => ({
  cargarPerfil: vi.fn(),
  asegurarNumeroCuenta: vi.fn(),
  guardarPerfilInversor: vi.fn(),
  leerDatosPerfilInversor: vi.fn(),
}))

vi.mock('../data/perfil', () => ({
  cargarPerfil: mocks.cargarPerfil,
}))

vi.mock('../data/perfilInversor', () => ({
  asegurarNumeroCuenta: mocks.asegurarNumeroCuenta,
  guardarPerfilInversor: mocks.guardarPerfilInversor,
  leerDatosPerfilInversor: mocks.leerDatosPerfilInversor,
}))

const usuario = {
  id: 'uuid-no-debe-mostrarse',
  email: 'ana@ejemplo.com',
  user_metadata: {
    nombre: 'Ana',
    apellido: 'Pérez',
    contacto: '5551234',
    fecha_nacimiento: '1990-05-10',
  },
} as unknown as User

const perfilCompleto: PerfilInversor = {
  experiencia: 'ninguna',
  horizonte: 'uno-a-tres',
  objetivo: 'aprender',
  tolerancia: 'media',
  conocimiento: 'basico',
}

function crearAuth(sesion: User | null): EstadoAuth {
  return {
    configurado: true,
    cargando: false,
    usuario: sesion,
    iniciarSesion: async () => ({ ok: true }),
    registrarse: async () => ({ ok: true }),
    cerrarSesion: async () => ({ ok: true }),
  }
}

function renderPerfil(sesion: User | null = usuario) {
  return render(
    <ContextoAuth.Provider value={crearAuth(sesion)}>
      <ContextoIdioma.Provider
        value={{
          idioma: 'es',
          cambiarIdioma: () => undefined,
          t: (clave) => String(clave),
        }}
      >
        <PantallaPerfil />
      </ContextoIdioma.Provider>
    </ContextoAuth.Provider>,
  )
}

describe('PantallaPerfil', () => {
  afterEach(cleanup)

  beforeEach(() => {
    vi.clearAllMocks()
    mocks.cargarPerfil.mockResolvedValue({
      ok: true,
      valor: {
        nombre: 'Ana',
        apellido: 'Pérez',
        contacto: '5551234',
        fecha_nacimiento: '1990-05-10',
      },
    })
    mocks.leerDatosPerfilInversor.mockReturnValue({
      numero_cuenta: 'EFX-0123456789ABCDEF',
      perfil_inversor: perfilCompleto,
    })
    mocks.asegurarNumeroCuenta.mockResolvedValue({
      ok: true,
      numeroCuenta: 'EFX-0123456789ABCDEF',
    })
    mocks.guardarPerfilInversor.mockResolvedValue({
      ok: true,
      numeroCuenta: 'EFX-0123456789ABCDEF',
    })
  })

  it('muestra datos de cuenta y respuestas, sin exponer el UUID', async () => {
    renderPerfil()

    expect(await screen.findByText('EFX-0123456789ABCDEF')).toBeTruthy()
    expect(screen.getByText('Ana Pérez')).toBeTruthy()
    expect(screen.getByText('ana@ejemplo.com')).toBeTruthy()
    expect(screen.getByText('Aún no tengo experiencia')).toBeTruthy()
    expect(screen.getByText('Nivel de experiencia')).toBeTruthy()
    expect(
      screen.queryByText('¿Cuánto tiempo llevas aprendiendo sobre inversiones?'),
    ).toBeNull()
    expect(screen.queryByRole('radio')).toBeNull()
    expect(document.body.textContent).not.toContain('uuid-no-debe-mostrarse')
    expect(screen.queryByLabelText(/^Nombre/)).toBeNull()
    expect(screen.queryByRole('button', { name: 'Editar respuestas' })).toBeNull()
  })

  it('conserva los datos de cuenta si falla la lectura auxiliar del perfil', async () => {
    mocks.cargarPerfil.mockRejectedValue(new Error('fallo de red'))
    renderPerfil()

    expect(await screen.findByText('No se pudo cargar el perfil.')).toBeTruthy()
    expect(screen.getByText('Ana Pérez')).toBeTruthy()
    expect(screen.queryByText('No se pudo guardar el número de cuenta.')).toBeNull()
  })

  it('muestra respuestas vacías sin permitir editarlas', async () => {
    mocks.leerDatosPerfilInversor.mockReturnValue({
      numero_cuenta: null,
      perfil_inversor: null,
    })
    renderPerfil()

    expect(
      await screen.findByText('No hay respuestas educativas registradas.'),
    ).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Guardar perfil' })).toBeNull()
  })

  it('indica errores al asegurar el número de cuenta', async () => {
    mocks.leerDatosPerfilInversor.mockReturnValue({
      numero_cuenta: null,
      perfil_inversor: perfilCompleto,
    })
    mocks.asegurarNumeroCuenta.mockResolvedValue({
      ok: false,
      error: 'No se pudo guardar el número de cuenta.',
    })
    renderPerfil()

    expect(
      await screen.findByText('No se pudo guardar el número de cuenta.'),
    ).toBeTruthy()
    expect(screen.queryByText('uuid-no-debe-mostrarse')).toBeNull()
  })
})
