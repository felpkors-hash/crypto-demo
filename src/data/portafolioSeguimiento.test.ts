import { describe, expect, it } from 'vitest'
import type { SupabaseClient } from '@supabase/supabase-js'
import type { PreciosPorActivo } from './tipos'
import {
  crearRepositorioPortafolioSeguimiento,
  valorarPortafolioSeguimiento,
} from './portafolioSeguimiento'
import type { PortafolioSeguimiento } from './portafolioSeguimiento'

function crearPortafolio(
  activos: PortafolioSeguimiento['activos'],
  monedaBase = 'USDT',
): PortafolioSeguimiento {
  return {
    id: 'portfolio-1',
    nombre: 'Seguimiento',
    monedaBase,
    version: 1,
    actualizadoEn: '2026-12-28T12:00:00.000Z',
    activos,
  }
}

function crearActivo(
  cambios: Partial<PortafolioSeguimiento['activos'][number]> = {},
): PortafolioSeguimiento['activos'][number] {
  return {
    id: 'asset-1',
    portafolioId: 'portfolio-1',
    simbolo: 'BTCUSDT',
    cantidadDeclarada: 1,
    costoPromedioDeclarado: 40_000,
    monedaCosto: 'USDT',
    fuenteReferencia: 'declarado_por_usuario',
    fechaReferencia: '2026-12-28T12:00:00.000Z',
    ...cambios,
  }
}

function crearPrecios(
  btc: { precio: number | null; actualizadoEn: number | null } = { precio: 50_000, actualizadoEn: 1000 },
  eth: { precio: number | null; actualizadoEn: number | null } = { precio: 2500, actualizadoEn: 2000 },
): PreciosPorActivo {
  const base = {
    estado: 'conectado' as const,
    intentosReconexion: 0,
  }
  return {
    BTCUSDT: { ...base, ...btc },
    ETHUSDT: { ...base, ...eth },
    SOLUSDT: { ...base, precio: null, actualizadoEn: null },
    BNBUSDT: { ...base, precio: null, actualizadoEn: null },
    ADAUSDT: { ...base, precio: 1.2, actualizadoEn: 500 },
    DOTUSDT: { ...base, precio: 5.5, actualizadoEn: 600 },
    DOGEUSDT: { ...base, precio: 0.1, actualizadoEn: 700 },
    POLUSDT: { ...base, precio: 0.8, actualizadoEn: 800 },
    PAXGUSDT: { ...base, precio: 2000, actualizadoEn: 1100 },
  }
}

describe('valorarPortafolioSeguimiento', () => {
  it('valora posiciones declaradas con cotizaciones spot vigentes', () => {
    const portafolio = crearPortafolio([
      crearActivo(),
      crearActivo({
        id: 'asset-2',
        simbolo: 'ETHUSDT',
        cantidadDeclarada: 2,
        costoPromedioDeclarado: 2000,
      }),
    ])
    const resultado = valorarPortafolioSeguimiento(
      portafolio,
      crearPrecios(
        { precio: 50_000, actualizadoEn: 99_500 },
        { precio: 2500, actualizadoEn: 99_600 },
      ),
      100_000,
    )

    expect(resultado.valorTotal).toBe(55_000)
    expect(resultado.cantidadSinCotizacion).toBe(0)
    expect(resultado.filas[0].gananciaNoRealizada).toBe(10_000)
    expect(resultado.filas[1].gananciaNoRealizada).toBe(1000)
    expect(resultado.filas[0].fuenteCotizacion).toBe('binance-spot')
    expect(resultado.filas[0].antiguedadMs).toBe(500)
  })

  it('bloquea el total si una cotización está vencida y conserva su hora', () => {
    const resultado = valorarPortafolioSeguimiento(
      crearPortafolio([
        crearActivo(),
        crearActivo({ id: 'asset-2', simbolo: 'ETHUSDT' }),
      ]),
      crearPrecios(
        { precio: 50_000, actualizadoEn: 99_500 },
        { precio: 2500, actualizadoEn: 80_000 },
      ),
      100_000,
    )

    expect(resultado.valorTotal).toBeNull()
    expect(resultado.cantidadSinCotizacion).toBe(1)
    expect(resultado.filas[0].valorMercado).toBe(50_000)
    expect(resultado.filas[1].precioVigente).toBeNull()
    expect(resultado.filas[1].actualizadoEn).toBe(80_000)
    expect(resultado.filas[1].fuenteCotizacion).toBe('binance-spot')
  })

  it('bloquea activos sin feed compatible y monedas base sin conversión disponible', () => {
    const sinActivo = valorarPortafolioSeguimiento(
      crearPortafolio([crearActivo({ simbolo: 'XAUUSD' })]),
      crearPrecios({ precio: 50_000, actualizadoEn: 99_500 }),
      100_000,
    )
    const monedaNoSoportada = valorarPortafolioSeguimiento(
      crearPortafolio([crearActivo()], 'USD'),
      crearPrecios({ precio: 50_000, actualizadoEn: 99_500 }),
      100_000,
    )

    expect(sinActivo.valorTotal).toBeNull()
    expect(sinActivo.filas[0].fuenteCotizacion).toBeNull()
    expect(monedaNoSoportada.valorTotal).toBeNull()
    expect(monedaNoSoportada.filas[0].precioVigente).toBeNull()
  })

  it('presenta cartera vacía como cero y no inventa un PnL sin costo', () => {
    const vacia = valorarPortafolioSeguimiento(
      crearPortafolio([]),
      crearPrecios({ precio: null, actualizadoEn: null }),
      100_000,
    )
    const sinCosto = valorarPortafolioSeguimiento(
      crearPortafolio([
        crearActivo({ costoPromedioDeclarado: null, monedaCosto: null }),
      ]),
      crearPrecios({ precio: 50_000, actualizadoEn: 99_500 }),
      100_000,
    )

    expect(vacia.valorTotal).toBe(0)
    expect(sinCosto.valorTotal).toBe(50_000)
    expect(sinCosto.filas[0].gananciaNoRealizada).toBeNull()
  })
})

describe('crearRepositorioPortafolioSeguimiento', () => {
  it('carga seguimientos con símbolos retirados sin descartar los activos', async () => {
    const respuestas: Record<string, unknown[]> = {
      portafolios_seguimiento: [
        {
          id: 'portfolio-legacy',
          nombre: 'Seguimiento anterior',
          moneda_base: 'USDT',
          version: 1,
          actualizado_en: '2026-12-28T12:00:00.000Z',
        },
      ],
      activos_seguimiento: [
        {
          id: 'asset-legacy',
          portafolio_id: 'portfolio-legacy',
          simbolo: 'ORO',
          cantidad_declarada: 2,
          costo_promedio_declarado: 1900,
          moneda_costo: 'USDT',
          fuente_referencia: 'declarado_por_usuario',
          fecha_referencia: '2026-12-28T12:00:00.000Z',
        },
      ],
      escenarios_cfd: [],
    }

    const cliente = {
      from(tabla: string) {
        return {
          select() {
            return this
          },
          eq() {
            return this
          },
          async order() {
            return { data: respuestas[tabla] ?? [], error: null }
          },
        }
      },
    } as unknown as SupabaseClient
    const repo = crearRepositorioPortafolioSeguimiento(cliente)

    const resultado = await repo.cargar('user-1')

    expect(resultado.ok).toBe(true)
    if (!resultado.ok) return
    expect(resultado.valor.portafolios[0].activos).toEqual([
      expect.objectContaining({
        id: 'asset-legacy',
        simbolo: 'ORO',
        cantidadDeclarada: 2,
        costoPromedioDeclarado: 1900,
      }),
    ])
  })

  it('conserva escenarios guardados con otra versión de modelo sin fallar toda la carga', async () => {
    const respuestas: Record<string, unknown[]> = {
      portafolios_seguimiento: [],
      activos_seguimiento: [],
      escenarios_cfd: [
        {
          id: 'esc-1',
          nombre: 'Escenario antiguo',
          simbolo: 'BTCUSDT',
          lado: 'long',
          precio_referencia: 50_000,
          capital_simulado: 1000,
          apalancamiento: 5,
          horizonte_horas: 24,
          modelo_version: 'cfd-educativo-v0',
          creado_en: '2026-12-28T12:00:00.000Z',
          parametros: {
            moneda: 'USDT',
            precioSalidaHipotetico: 55_000,
            fuentePrecioReferencia: 'binance_spot',
            precioReferenciaActualizadoEn: '2026-12-28T12:00:00.000Z',
            costos: {
              tasaComisionApertura: 0.0007,
              tasaComisionCierre: 0.0007,
              tasaFinanciacionDiaria: 0,
            },
          },
        },
      ],
    }

    const cliente = {
      from(tabla: string) {
        return {
          select() {
            return this
          },
          eq() {
            return this
          },
          async order() {
            return { data: respuestas[tabla] ?? [], error: null }
          },
        }
      },
    } as unknown as SupabaseClient

    const repo = crearRepositorioPortafolioSeguimiento(cliente)
    const resultado = await repo.cargar('user-1')

    expect(resultado.ok).toBe(true)
    if (!resultado.ok) return
    expect(resultado.valor.escenarios).toHaveLength(1)
    expect(resultado.valor.escenarios[0].proyeccion).toBeNull()
    expect(resultado.valor.escenarios[0].entrada.versionModelo).toBe(
      'cfd-educativo-v0',
    )
  })
})