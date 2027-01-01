import { renderToStaticMarkup } from 'react-dom/server'
import { fireEvent, render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import {
  CONFIG_POR_DEFECTO,
  calcularPnL,
  precioLiquidacion,
} from '../engine'
import {
  abrirPosicionEnCartera,
  cierreParcialEnCartera,
  cerrarPosicionEnCartera,
  crearEstadoCarteraInicial,
  liquidarAutomaticamente,
} from '../data/carteraUnificada'
import type { EstadoCartera } from '../data/carteraUnificada'
import type { PrecioEnVivo } from '../data/tipos'
import {
  formatearGanancia,
  formatearUsdt,
} from './formato'
import { explicarLiquidacion } from './mensajes'
import { PanelApalancamiento } from './PanelApalancamiento'

const MARK_FRESCO: PrecioEnVivo = {
  precio: 50_000,
  actualizadoEn: 1000,
  estado: 'conectado',
  intentosReconexion: 0,
}

const SIN_ACCIONES = {
  abrir: async () => ({ ok: false as const, error: 'SALDO_INSUFICIENTE' as const }),
  cerrar: async () => ({
    ok: false as const,
    error: 'POSICION_NO_ENCONTRADA' as const,
  }),
  cerrarParcial: async () => ({
    ok: false as const,
    error: 'POSICION_NO_ENCONTRADA' as const,
  }),
}

function desenvolver<T>(resultado: {
  ok: boolean
  valor?: T
  error?: string
}): T {
  if (!resultado.ok) {
    throw new Error(`Error inesperado: ${resultado.error}`)
  }

  return resultado.valor as T
}

function crearEstadoPrueba(): EstadoCartera {
  const estado = crearEstadoCarteraInicial()
  return {
    ...estado,
    cartera: { ...estado.cartera, saldo: 10_000 },
  }
}

function abrir(
  estado: EstadoCartera,
  id: string,
  lado: 'long' | 'short',
  margin: number,
  leverage: number,
  timestamp: number,
  precio = 50_000,
): EstadoCartera {
  return desenvolver(
    abrirPosicionEnCartera(estado, {
      id,
      lado,
      margin,
      leverage,
      precio,
      timestamp,
    }),
  ).estado
}

function renderizar(
  estado: EstadoCartera,
  mark: PrecioEnVivo = MARK_FRESCO,
  ahora = 2000,
  inicial?: {
    lado?: 'long' | 'short'
    margen?: string
    apalancamiento?: string
  },
): string {
  return renderToStaticMarkup(
    <PanelApalancamiento
      estado={estado}
      mark={mark}
      ahora={ahora}
      inicial={inicial}
      {...SIN_ACCIONES}
    />,
  )
}

describe('PanelApalancamiento', () => {
  it('muestra el margen obligatorio junto al campo y bajo el formulario al enviar vacío', () => {
    const ahora = Date.now()
    const mark = { ...MARK_FRESCO, actualizadoEn: ahora }
    const { container } = render(
      <PanelApalancamiento
        estado={crearEstadoPrueba()}
        mark={mark}
        ahora={ahora}
        {...SIN_ACCIONES}
      />,
    )
    const form = container.querySelector('form')
    if (form === null) throw new Error('No se encontró el formulario')
    fireEvent.submit(form)

    const margen = container.querySelector<HTMLInputElement>(
      'input[aria-describedby$="-margen-error"]',
    )
    expect(margen?.getAttribute('required')).not.toBeNull()
    expect(margen?.getAttribute('aria-invalid')).toBe('true')
    expect(container.querySelector('[aria-live="assertive"]')?.textContent).toContain(
      'Este campo es obligatorio.',
    )
    expect(container.querySelector('.formulario-error')?.textContent).toContain(
      'Este campo es obligatorio.',
    )
  })

  it('muestra el formulario Long/Short, el aviso de riesgo y los estados vacíos', () => {
    const html = renderizar(crearEstadoPrueba())

    expect(html).toContain('Abrir posición')
    expect(html).toContain('>Long</button>')
    expect(html).toContain('>Short</button>')
    expect(html).toContain('selector-lado__boton--long selector-unidad__boton--activo')
    expect(html).toContain('selector-lado__boton--short')
    expect(html).toContain('Margen en USDT')
    expect(html).toContain('Apalancamiento (1x a 100x)')
    expect(html).toContain('Aviso de riesgo:')
    expect(html).toContain('modelo simplificado de esta simulación')
    expect(html).toContain('Abrir posición')
    expect(html).toContain('No hay posiciones abiertas.')
    expect(html).toContain('Aún no hay posiciones apalancadas.')
    expect(html).toContain('Mark price actual:')
    expect(html).toContain('50.000,00 USDT')
    expect(html).not.toMatch(
      /<button[^>]*disabled=""[^>]*>Abrir posición<\/button>/,
    )
  })

  it('muestra la vista previa con tamaño, comisión, liquidación y riesgo', () => {
    const estado = crearEstadoPrueba()
    const html = renderizar(estado, MARK_FRESCO, 2000, {
      lado: 'long',
      margen: '1000',
      apalancamiento: '10',
    })

    const apertura = desenvolver(
      abrirPosicionEnCartera(estado, {
        id: 'preview',
        lado: 'long',
        margin: 1000,
        leverage: 10,
        precio: 50_000,
        timestamp: 0,
      }),
    )
    const liquidacion = precioLiquidacion(
      apertura.posicion,
      CONFIG_POR_DEFECTO,
    )

    expect(html).toContain('Tamaño de la posición')
    expect(html).toContain('10.000,00 USDT')
    expect(html).toContain('Comisión de apertura')
    expect(html).toContain('5,00 USDT')
    expect(html).toContain('Saldo restante')
    expect(html).toContain(`${formatearUsdt(8995)} USDT`)
    expect(html).toContain('Precio de liquidación')
    expect(html).toContain(`${formatearUsdt(liquidacion)} USDT`)
    expect(html).toContain('Se liquidará automáticamente si el mark price baja')
    expect(html.indexOf('vista-previa__lista')).toBeGreaterThan(-1)
    expect(html.indexOf('vista-previa__riesgo')).toBeGreaterThan(
      html.indexOf('</dl>'),
    )
    expect(html).not.toMatch(
      /<button[^>]*disabled=""[^>]*>Abrir posición<\/button>/,
    )
  })

  it('bloquea las operaciones si el mark price no está conectado o está desactualizado', () => {
    const estado = abrir(
      crearEstadoPrueba(),
      'pos-1',
      'short',
      1000,
      10,
      100,
    )

    const desconectado = renderizar(
      estado,
      { ...MARK_FRESCO, estado: 'desconectado' },
      2000,
    )
    expect(desconectado).toContain(
      'Sin conexión con el mark price. La simulación está desactivada.',
    )
    expect(desconectado).toMatch(
      /<button[^>]*disabled=""[^>]*>Cerrar total<\/button>/,
    )
    expect(desconectado).toMatch(
      /<button[^>]*disabled=""[^>]*>Cerrar 25 %<\/button>/,
    )

    const desactualizado = renderizar(
      estado,
      { ...MARK_FRESCO, actualizadoEn: 1000 },
      11_001,
    )
    expect(desactualizado).toContain(
      'El mark price lleva más de 10 segundos sin actualizarse. La simulación está desactivada.',
    )
    expect(desactualizado).toMatch(
      /<button[^>]*disabled=""[^>]*>Cerrar total<\/button>/,
    )

    const enLimite = renderizar(
      estado,
      { ...MARK_FRESCO, actualizadoEn: 1000 },
      11_000,
    )
    expect(enLimite).not.toContain(
      'El mark price lleva más de 10 segundos sin actualizarse.',
    )
    expect(enLimite).not.toMatch(
      /<button[^>]*disabled=""[^>]*>Cerrar total<\/button>/,
    )
    expect(enLimite).toContain('>Cerrar total</button>')
    expect(enLimite).toContain('>Cerrar 25 %</button>')
    expect(enLimite).toContain('>Cerrar 50 %</button>')
    expect(enLimite).toContain('>Cerrar 75 %</button>')
  })

  it('muestra las posiciones con PnL en vivo y precio de liquidación', () => {
    const estado = abrir(
      crearEstadoPrueba(),
      'pos-long',
      'long',
      1000,
      10,
      100,
    )
    const posicion = estado.posiciones[0]
    const mark: PrecioEnVivo = {
      ...MARK_FRESCO,
      precio: 55_000,
    }
    const html = renderizar(estado, mark)
    const pnl = calcularPnL(posicion, mark.precio as number)
    const liquidacion = precioLiquidacion(posicion, CONFIG_POR_DEFECTO)

    expect(html).toContain('posicion__lado--long')
    expect(html).toContain('>Long</span>')
    expect(html).toContain('10x')
    expect(html).toContain('BTCUSDT')
    expect(html).toContain('PnL no realizado')
    expect(html).toContain(`${formatearGanancia(pnl)} USDT`)
    expect(html).toContain(`${formatearUsdt(liquidacion)} USDT`)
    expect(html).toContain('Se liquidará si el mark price alcanza')
    expect(html).toContain('Cerrar total')
    expect(html).toContain('Cerrar 25 %')
    expect(html).toContain('Cerrar 50 %')
    expect(html).toContain('Cerrar 75 %')
  })

  it('explica en el historial aperturas, cierres y liquidaciones', () => {
    let estado = crearEstadoPrueba()
    estado = abrir(estado, 'pos-1', 'long', 1000, 10, 100)
    estado = desenvolver(
      cierreParcialEnCartera(estado, 'pos-1', 0.5, 55_000, 200),
    ).estado
    estado = desenvolver(
      cerrarPosicionEnCartera(estado, 'pos-1', 56_000, 300),
    ).estado

    estado = abrir(estado, 'pos-2', 'short', 500, 5, 400)
    estado = liquidarAutomaticamente(estado, 'BTCUSDT', 60_000, 500).estado

    estado = abrir(estado, 'pos-3', 'long', 200, 2, 600)
    estado = desenvolver(
      cerrarPosicionEnCartera(estado, 'pos-3', 20_000, 700),
    ).estado

    expect(estado.posiciones).toEqual([])

    const html = renderizar(estado)
    const liquidaciones = estado.operacionesApalancadas.filter(
      (operacion) => operacion.tipo === 'liquidacion',
    )

    expect(liquidaciones).toHaveLength(2)
    expect(html).toContain('Apertura')
    expect(html).toContain('Cierre parcial')
    expect(html).toContain('Cierre total')
    expect(html).toContain('Liquidación automática')
    expect(html).toContain('Liquidación al intentar cerrar')
    expect(html).toContain('50 %')
    expect(html).toContain('Automática')
    expect(html).toContain('Intento de cierre')

    for (const liquidacion of liquidaciones) {
      if (liquidacion.tipo !== 'liquidacion') {
        continue
      }

      expect(html).toContain(explicarLiquidacion(liquidacion))
    }
  })
})
