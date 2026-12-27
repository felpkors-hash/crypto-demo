import type { SupabaseClient } from '@supabase/supabase-js'
import { describe, expect, it } from 'vitest'
import { serializarEstadoCartera } from './almacenCarteraRemota'
import { crearEstadoCarteraInicial } from './carteraUnificada'
import {
  clasificarErrorSupabase,
  crearRepositorioSupabase,
} from './repositorioSupabase'
import { leerConfiguracionSupabase } from './supabase'

type RespuestaFalsa = {
  data: unknown
  error: { code?: string; message?: string; status?: number } | null
}

function crearClienteFalso(manejador: {
  onSelect?: (filtros: Record<string, unknown>) => RespuestaFalsa | Promise<RespuestaFalsa>
  onInsert?: (carga: Record<string, unknown>) => RespuestaFalsa | Promise<RespuestaFalsa>
  onUpdate?: (
    carga: Record<string, unknown>,
    filtros: Record<string, unknown>,
  ) => RespuestaFalsa | Promise<RespuestaFalsa>
}): SupabaseClient {
  const cliente = {
    from() {
      const filtros: Record<string, unknown> = {}
      let modo: 'select' | 'insert' | 'update' = 'select'
      let carga: Record<string, unknown> = {}

      const constructor = {
        select() {
          return constructor
        },
        insert(datos: Record<string, unknown>) {
          modo = 'insert'
          carga = datos
          return constructor
        },
        update(datos: Record<string, unknown>) {
          modo = 'update'
          carga = datos
          return constructor
        },
        eq(columna: string, valor: unknown) {
          filtros[columna] = valor
          return constructor
        },
        async maybeSingle() {
          if (modo === 'update') {
            return (
              manejador.onUpdate?.(carga, filtros) ?? {
                data: null,
                error: null,
              }
            )
          }
          return manejador.onSelect?.(filtros) ?? { data: null, error: null }
        },
        async single() {
          return manejador.onInsert?.(carga) ?? { data: null, error: null }
        },
      }

      return constructor
    },
  }

  return cliente as unknown as SupabaseClient
}

describe('supabase config', () => {
  it('devuelve null si falta la URL o la publishable key', () => {
    expect(leerConfiguracionSupabase({})).toBeNull()
    expect(
      leerConfiguracionSupabase({ VITE_SUPABASE_URL: 'https://ejemplo.supabase.co' }),
    ).toBeNull()
    expect(
      leerConfiguracionSupabase({ VITE_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_x' }),
    ).toBeNull()
    expect(
      leerConfiguracionSupabase({
        VITE_SUPABASE_URL: '   ',
        VITE_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_x',
      }),
    ).toBeNull()
  })

  it('recorta espacios y devuelve la configuración cuando ambos valores están presentes', () => {
    expect(
      leerConfiguracionSupabase({
        VITE_SUPABASE_URL: '  https://ejemplo.supabase.co  ',
        VITE_SUPABASE_PUBLISHABLE_KEY: '  sb_publishable_x  ',
      }),
    ).toEqual({
      url: 'https://ejemplo.supabase.co',
      publishableKey: 'sb_publishable_x',
    })
  })
})

describe('repositorioSupabase', () => {
  const estado = crearEstadoCarteraInicial()
  const filaBase = {
    user_id: 'u1',
    estado: serializarEstadoCartera(estado),
    version: 1,
    updated_at: '2026-12-27T09:00:00.000Z',
  }

  it('clasifica errores conocidos de PostgREST y red', () => {
    expect(clasificarErrorSupabase({ code: '23505' })).toBe('YA_EXISTE')
    expect(clasificarErrorSupabase({ code: '42501' })).toBe('NO_AUTORIZADO')
    expect(clasificarErrorSupabase({ status: 401 })).toBe('NO_AUTORIZADO')
    expect(clasificarErrorSupabase({ message: 'JWT expired' })).toBe('NO_AUTORIZADO')
    expect(clasificarErrorSupabase({ message: 'Failed to fetch' })).toBe('ERROR_RED')
    expect(clasificarErrorSupabase({ message: 'otro error' })).toBe('ERROR_DESCONOCIDO')
  })

  it('carga null cuando no hay cartera y normaliza la fila cuando existe', async () => {
    const vacio = crearRepositorioSupabase(crearClienteFalso({}))
    expect(await vacio.cargar('u1')).toEqual({ ok: true, valor: null })

    const conDatos = crearRepositorioSupabase(
      crearClienteFalso({
        onSelect: () => ({ data: filaBase, error: null }),
      }),
    )
    expect(await conDatos.cargar('u1')).toEqual({
      ok: true,
      valor: {
        userId: 'u1',
        estado,
        version: 1,
        updatedAt: '2026-12-27T09:00:00.000Z',
      },
    })
  })

  it('detecta datos corruptos recibidos desde Supabase', async () => {
    const repo = crearRepositorioSupabase(
      crearClienteFalso({
        onSelect: () => ({
          data: { ...filaBase, estado: { version: 99 } },
          error: null,
        }),
      }),
    )
    const resultado = await repo.cargar('u1')
    expect(resultado.ok).toBe(false)
    if (!resultado.ok) {
      expect(resultado.error).toBe('DATOS_INVALIDOS')
    }
  })

  it('filtra por user_id y version al guardar y reporta CONFLICTO_VERSION si actualiza 0 filas', async () => {
    let filtrosCapturados: Record<string, unknown> = {}
    let cargaCapturada: Record<string, unknown> = {}

    const repoConflicto = crearRepositorioSupabase(
      crearClienteFalso({
        onUpdate: (carga, filtros) => {
          cargaCapturada = carga
          filtrosCapturados = filtros
          return { data: null, error: null }
        },
      }),
      () => '2026-12-27T09:05:00.000Z',
    )

    const resultado = await repoConflicto.guardar('u1', estado, 3)

    expect(filtrosCapturados).toEqual({ user_id: 'u1', version: 3 })
    expect(cargaCapturada.version).toBe(4)
    expect(cargaCapturada.updated_at).toBe('2026-12-27T09:05:00.000Z')
    expect(resultado.ok).toBe(false)
    if (!resultado.ok) {
      expect(resultado.error).toBe('CONFLICTO_VERSION')
    }
  })

  it('traduce clave duplicada en crear a YA_EXISTE', async () => {
    const repo = crearRepositorioSupabase(
      crearClienteFalso({
        onInsert: () => ({
          data: null,
          error: { code: '23505', message: 'duplicate key value' },
        }),
      }),
    )

    const resultado = await repo.crear('u1', estado)
    expect(resultado.ok).toBe(false)
    if (!resultado.ok) {
      expect(resultado.error).toBe('YA_EXISTE')
    }
  })

  it('devuelve ERROR_RED cuando el cliente lanza una excepción de conexión', async () => {
    const repo = crearRepositorioSupabase(
      crearClienteFalso({
        onUpdate: () => {
          throw new TypeError('Failed to fetch')
        },
      }),
    )

    const resultado = await repo.guardar('u1', estado, 1)
    expect(resultado.ok).toBe(false)
    if (!resultado.ok) {
      expect(resultado.error).toBe('ERROR_RED')
    }
  })
})
