import type { User } from '@supabase/supabase-js'
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { comprarActivo } from '../engine'
import { ContextoAuth } from '../data/contextoAuth'
import { ContextoCartera } from '../data/contextoCartera'
import type { CarteraApp } from '../data/contextoCartera'
import {
  aplicarCompraSpot,
  crearEstadoCarteraInicial,
} from '../data/carteraUnificada'
import type { EstadoAuth } from '../data/useAuth'
import { AvisoSincronizacion } from './AvisoSincronizacion'
import { DialogoMigracion } from './DialogoMigracion'
import { formatearUsdt } from './formato'
import { PanelAcceso } from './PanelAcceso'

const usuarioFalso = {
  id: 'user-1',
  email: 'ana@ejemplo.com',
} as User

function crearAuth(sobreescritura: Partial<EstadoAuth> = {}): EstadoAuth {
  return {
    configurado: false,
    cargando: false,
    usuario: null,
    iniciarSesion: async () => ({ ok: true }),
    registrarse: async () => ({ ok: true }),
    cerrarSesion: async () => ({ ok: true }),
    ...sobreescritura,
  }
}

function crearCartera(
  sobreescritura: Partial<CarteraApp> = {},
): CarteraApp {
  return {
    estado: crearEstadoCarteraInicial(),
    modoSincronizacion: 'local',
    cargandoCartera: false,
    guardando: false,
    resultadoIncierto: false,
    avisoSincronizacion: null,
    migracionPendiente: null,
    limpiarAvisoSincronizacion: () => undefined,
    confirmarSubirLocal: async () => true,
    confirmarEmpezarNueva: async () => true,
    recargarCartera: async () => undefined,
    limpiarSesion: () => undefined,
    comprar: async () => ({ ok: false, error: 'PRECIO_INVALIDO' }),
    vender: async () => ({ ok: false, error: 'PRECIO_INVALIDO' }),
    abrir: async () => ({ ok: false, error: 'PRECIO_INVALIDO' }),
    cerrar: async () => ({ ok: false, error: 'POSICION_NO_ENCONTRADA' }),
    cerrarParcial: async () => ({ ok: false, error: 'POSICION_NO_ENCONTRADA' }),
    liquidarPorMark: async () => ({ estado: 'procesada', liquidadas: [] }),
    ...sobreescritura,
  }
}

function Proveedores({
  auth,
  cartera,
  children,
}: {
  auth: EstadoAuth
  cartera?: CarteraApp | null
  children: React.ReactNode
}) {
  const contenido =
    cartera === undefined || cartera === null ? (
      children
    ) : (
      <ContextoCartera.Provider value={cartera}>
        {children}
      </ContextoCartera.Provider>
    )

  return (
    <ContextoAuth.Provider value={auth}>{contenido}</ContextoAuth.Provider>
  )
}

describe('UI de acceso y sincronización', () => {
  afterEach(cleanup)

  it('no muestra controles de sesión cuando Supabase no está configurado', () => {
    const html = renderToStaticMarkup(
      <Proveedores auth={crearAuth()} cartera={crearCartera()}>
        <PanelAcceso />
        <AvisoSincronizacion />
        <DialogoMigracion />
      </Proveedores>,
    )

    expect(html).toBe('')
  })

  it('muestra iniciar sesión sin pedir sincronizar la cartera a usuarios anónimos', () => {
    const html = renderToStaticMarkup(
      <Proveedores
        auth={crearAuth({ configurado: true })}
        cartera={null}
      >
        <PanelAcceso />
        <AvisoSincronizacion />
      </Proveedores>,
    )

    expect(html).toContain('Iniciar sesión')
    expect(html).not.toContain('sincronizar tu cartera')
  })

  it('marca los campos requeridos y muestra errores accesibles al enviar el acceso vacío', () => {
    render(
      <Proveedores auth={crearAuth({ configurado: true })}>
        <PanelAcceso />
      </Proveedores>,
    )

    fireEvent.click(screen.getAllByRole('button', { name: 'Iniciar sesión' })[0]!)
    const form = document.body.querySelector('form.auth-form')
    if (form === null) throw new Error('No se encontró el formulario de acceso')
    fireEvent.submit(form)

    const correo = screen.getByLabelText(/Correo electrónico/)
    expect(correo.getAttribute('required')).not.toBeNull()
    expect(correo.getAttribute('aria-invalid')).toBe('true')
    const erroresCampos = Array.from(
      document.body.querySelectorAll('.auth-form .formulario-error'),
    ).filter((elemento) => elemento.textContent === 'Este campo es obligatorio.')
    expect(erroresCampos).toHaveLength(2)
    expect(screen.getByRole('alert').textContent).toContain(
      'Revisa los campos marcados e inténtalo de nuevo.',
    )

    fireEvent.click(screen.getByRole('tab', { name: 'Registrarse' }))
    fireEvent.submit(form)
    const camposRegistro = Array.from(
      document.body.querySelectorAll('.auth-form input[required]'),
    )
    expect(camposRegistro).toHaveLength(8)
    expect(
      camposRegistro.every((campo) => campo.getAttribute('aria-invalid') === 'true'),
    ).toBe(true)
    expect(document.body.querySelectorAll('.auth-form .formulario-error')).toHaveLength(8)
  })

  it('muestra a la vez los errores de contraseña, confirmación y edad', () => {
    render(
      <Proveedores auth={crearAuth({ configurado: true })}>
        <PanelAcceso />
      </Proveedores>,
    )

    fireEvent.click(screen.getByRole('button', { name: 'Iniciar sesión' }))
    fireEvent.click(screen.getByRole('tab', { name: 'Registrarse' }))
    fireEvent.change(screen.getByLabelText(/Correo electrónico/), {
      target: { value: 'ana@ejemplo.com' },
    })
    fireEvent.change(screen.getByLabelText(/^Nombre/), {
      target: { value: 'Ana' },
    })
    fireEvent.change(screen.getByLabelText(/^Apellido/), {
      target: { value: 'Pérez' },
    })
    fireEvent.change(screen.getByLabelText(/Contacto/), {
      target: { value: '5551234' },
    })
    fireEvent.change(screen.getByLabelText(/Fecha de nacimiento/), {
      target: { value: '2015-01-01' },
    })
    fireEvent.change(screen.getByLabelText(/^Contraseña/), {
      target: { value: 'weak' },
    })
    fireEvent.change(screen.getByLabelText(/Confirmar contraseña/), {
      target: { value: 'different' },
    })
    fireEvent.click(screen.getByLabelText(/Acepto que se guarden/))
    const form = document.body.querySelector('form.auth-form')
    if (form === null) throw new Error('No se encontró el formulario de registro')
    fireEvent.submit(form)

    expect(
      screen.getByText(
        'La contraseña debe tener al menos 8 caracteres, una mayúscula, una minúscula, un número y un carácter especial.',
      ),
    ).toBeTruthy()
    expect(screen.getByText('Las contraseñas no coinciden.')).toBeTruthy()
    expect(
      screen.getByText('Debes tener al menos 18 años para crear una cuenta.'),
    ).toBeTruthy()
  })

  it('mantiene el modal abierto al clicar el fondo y lo cierra con la X', () => {
    render(
      <Proveedores auth={crearAuth({ configurado: true })}>
        <PanelAcceso />
      </Proveedores>,
    )

    fireEvent.click(screen.getByRole('button', { name: 'Iniciar sesión' }))
    const dialogo = screen.getByRole('dialog')
    if (dialogo.parentElement === null) throw new Error('No se encontró el fondo del diálogo')
    fireEvent.click(dialogo.parentElement)
    expect(screen.getByRole('dialog')).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: 'Cerrar ventana' }))
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('muestra el rechazo de acceso una vez encima del botón, sin repetirlo en los campos', async () => {
    const iniciarSesion = vi.fn<EstadoAuth['iniciarSesion']>(async () => ({
      ok: false,
      error: 'Correo o contraseña incorrectos.',
    }))
    render(
      <Proveedores auth={crearAuth({ configurado: true, iniciarSesion })}>
        <PanelAcceso />
      </Proveedores>,
    )
    fireEvent.click(screen.getByRole('button', { name: 'Iniciar sesión' }))
    fireEvent.change(screen.getByLabelText(/Correo electrónico/), {
      target: { value: 'ana@ejemplo.com' },
    })
    fireEvent.change(screen.getByLabelText(/^Contraseña/), {
      target: { value: 'Incorrecta123!' },
    })
    const form = document.body.querySelector('form.auth-form')
    if (form === null) throw new Error('No se encontró el formulario de acceso')
    fireEvent.submit(form)

    const error = await screen.findByRole('alert')
    expect(error.textContent).toBe('Correo o contraseña incorrectos.')
    expect(
      Array.from(form.querySelectorAll('.formulario-error')).filter(
        (elemento) => !elemento.hasAttribute('hidden'),
      ),
    ).toHaveLength(0)
    const boton = screen.getByRole('button', { name: 'Entrar a mi cartera' })
    const elementos = Array.from(form.children)
    expect(elementos.indexOf(error)).toBeLessThan(elementos.indexOf(boton))
  })

  it('muestra el correo y cerrar sesión, sin una entrada antigua de edición de perfil', () => {
    const html = renderToStaticMarkup(
      <Proveedores
        auth={crearAuth({ configurado: true, usuario: usuarioFalso })}
      >
        <PanelAcceso />
      </Proveedores>,
    )

    expect(html).toContain('ana@ejemplo.com')
    expect(html).not.toContain('Mi perfil')
    expect(html).toContain('Cerrar sesión')
  })

  it('muestra criterios accesibles de contraseña solo durante el registro', () => {
    render(
      <Proveedores auth={crearAuth({ configurado: true })}>
        <PanelAcceso />
      </Proveedores>,
    )

    fireEvent.click(screen.getAllByRole('button', { name: 'Iniciar sesión' })[0]!)
    fireEvent.click(screen.getByRole('tab', { name: 'Registrarse' }))
    fireEvent.change(screen.getByLabelText(/Contraseña/), {
      target: { value: 'Abcd123!' },
    })
    fireEvent.change(screen.getByLabelText(/Confirmar contraseña/), {
      target: { value: 'Abcd123?' },
    })

    const medidor = screen.getByRole('list', {
      name: 'Requisitos de contraseña',
    })
    expect(medidor.classList.contains('is-complete')).toBe(true)
    expect(screen.getByText('8 caracteres')).toBeTruthy()
    expect(screen.getByText('Mayúscula')).toBeTruthy()
    expect(screen.queryByText('Cumplido')).toBeNull()
    expect(screen.getByRole('listitem', { name: '8 caracteres: Cumplido' })).toBeTruthy()
    expect(screen.getByText('5/5')).toBeTruthy()
    expect(screen.getByText('Las contraseñas no coinciden.')).toBeTruthy()

    fireEvent.click(screen.getByRole('tab', { name: 'Entrar' }))
    expect(
      screen.queryByRole('list', { name: 'Requisitos de contraseña' }),
    ).toBeNull()
  })

  it('crea la cuenta solo después de responder el cuestionario y conserva los datos al volver', async () => {
    const registrarse = vi.fn<EstadoAuth['registrarse']>(async () => ({
      ok: true,
    }))
    render(
      <Proveedores
        auth={crearAuth({ configurado: true, registrarse })}
      >
        <PanelAcceso />
      </Proveedores>,
    )
    fireEvent.click(screen.getAllByRole('button', { name: 'Iniciar sesión' })[0]!)
    fireEvent.click(screen.getByRole('tab', { name: 'Registrarse' }))
    const indicador = document.body.querySelector('.auth-step-indicator')
    expect(indicador?.closest('form')).toBeNull()

    fireEvent.change(screen.getByLabelText(/Correo electrónico/), {
      target: { value: 'ana@ejemplo.com' },
    })
    fireEvent.change(screen.getByLabelText(/^Nombre/), {
      target: { value: 'Ana' },
    })
    fireEvent.change(screen.getByLabelText(/^Apellido/), {
      target: { value: 'Pérez' },
    })
    fireEvent.change(screen.getByLabelText(/Contacto/), {
      target: { value: '5551234' },
    })
    fireEvent.change(screen.getByLabelText(/Fecha de nacimiento/), {
      target: { value: '1990-05-10' },
    })
    fireEvent.change(screen.getByLabelText(/^Contraseña/), {
      target: { value: 'Abcd123!' },
    })
    fireEvent.change(screen.getByLabelText(/Confirmar contraseña/), {
      target: { value: 'Abcd123!' },
    })
    const consentimiento = document.querySelector<HTMLInputElement>(
      '.auth-consent input',
    )
    if (consentimiento === null) throw new Error('No se encontró el consentimiento')
    fireEvent.click(consentimiento)

    fireEvent.click(screen.getByRole('button', { name: 'Continuar' }))
    expect(screen.getByRole('heading', { name: 'Formulario' })).toBeTruthy()
    expect(
      screen.queryByText(
        'Cuestionario educativo; tus respuestas son declaradas y no son una recomendación financiera.',
      ),
    ).toBeNull()
    expect(screen.getAllByRole('group')).toHaveLength(6)
    expect(
      screen.getByText('En el plazo estimado, ¿cuál es el resultado esperado?'),
    ).toBeTruthy()
    expect(registrarse).not.toHaveBeenCalled()

    fireEvent.click(screen.getByRole('button', { name: 'Crear cuenta' }))
    expect(registrarse).not.toHaveBeenCalled()
    expect(screen.getByRole('alert').textContent).toContain(
      'Responde todas las preguntas',
    )

    fireEvent.click(
      screen.getByRole('button', { name: 'Volver a datos de cuenta' }),
    )
    expect(screen.getByLabelText(/Correo electrónico/)).toHaveProperty(
      'value',
      'ana@ejemplo.com',
    )
    fireEvent.click(screen.getByRole('button', { name: 'Continuar' }))

    const respuestas = [
      'ninguna',
      'uno-a-tres',
      'aprender',
      'media',
      'basico',
      '8-a-15',
    ]
    const grupos = screen.getAllByRole('group')
    grupos.slice(0, 5).forEach((grupo, indice) => {
      const radio = grupo.querySelector<HTMLInputElement>(
        `input[value="${respuestas[indice]}"]`,
      )
      if (radio === null) throw new Error(`No se encontró respuesta ${indice}`)
      fireEvent.click(radio)
    })

    fireEvent.click(screen.getByRole('button', { name: 'Crear cuenta' }))
    expect(registrarse).not.toHaveBeenCalled()
    expect(grupos[5]?.getAttribute('aria-invalid')).toBe('true')

    const respuestaFinal = grupos[5]?.querySelector<HTMLInputElement>(
      `input[value="${respuestas[5]}"]`,
    )
    if (respuestaFinal === null || respuestaFinal === undefined) {
      throw new Error('No se encontró la sexta respuesta esperada')
    }
    fireEvent.click(respuestaFinal)
    fireEvent.click(screen.getByRole('button', { name: 'Crear cuenta' }))
    await waitFor(() => expect(registrarse).toHaveBeenCalledTimes(1))
    const metadata = registrarse.mock.calls[0]?.[2]
    expect(metadata?.perfil_inversor).toEqual({
      experiencia: 'ninguna',
      horizonte: 'uno-a-tres',
      objetivo: 'aprender',
      tolerancia: 'media',
      conocimiento: 'basico',
      resultadoEsperado: '8-a-15',
    })
    expect(metadata?.numero_cuenta).toMatch(/^EFX-[0-9A-F]{16}$/)
  })

  it('muestra el diálogo de confirmación para subir la cartera local sin sobrescribir automáticamente', () => {
    const creada = crearEstadoCarteraInicial()
    const inicial = { ...creada, cartera: { ...creada.cartera, saldo: 10_000 } }
    const compra = comprarActivo(inicial.cartera, 'BTCUSDT', 1000, 50_000, 100)
    if (!compra.ok) {
      throw new Error('No se pudo crear cartera local')
    }
    const estadoLocal = aplicarCompraSpot(inicial, compra.valor)

    const html = renderToStaticMarkup(
      <Proveedores
        auth={crearAuth({ configurado: true, usuario: usuarioFalso })}
        cartera={crearCartera({
          modoSincronizacion: 'remoto',
          migracionPendiente: estadoLocal,
        })}
      >
        <DialogoMigracion />
      </Proveedores>,
    )

    expect(html).toContain('¿Subir tu cartera local?')
    expect(html).toContain('Subir mi cartera local')
    expect(html).toContain('Empezar con una cartera nueva')
    expect(html).toContain(`${formatearUsdt(8999.5)} USDT`)
  })

  it('muestra alertas de sincronización y permite reintentar con sesión activa', () => {
    const html = renderToStaticMarkup(
      <Proveedores
        auth={crearAuth({ configurado: true, usuario: usuarioFalso })}
        cartera={crearCartera({
          modoSincronizacion: 'remoto',
          avisoSincronizacion:
            'Tu cartera cambió en otro dispositivo. Ya la actualizamos.',
        })}
      >
        <AvisoSincronizacion />
      </Proveedores>,
    )

    expect(html).toContain('Tu cartera cambió en otro dispositivo')
    expect(html).toContain('Reintentar')
    expect(html).toContain('Cerrar')
  })

  it('mantiene Reintentar y oculta Cerrar cuando el resultado es incierto', () => {
    const html = renderToStaticMarkup(
      <Proveedores
        auth={crearAuth({ configurado: true, usuario: usuarioFalso })}
        cartera={crearCartera({
          modoSincronizacion: 'remoto',
          resultadoIncierto: true,
          avisoSincronizacion:
            'No se pudo confirmar si la operación se guardó. Recarga la cartera antes de volver a operar.',
        })}
      >
        <AvisoSincronizacion />
      </Proveedores>,
    )

    expect(html).toContain('Reintentar')
    expect(html).not.toContain('>Cerrar</button>')
  })
})
