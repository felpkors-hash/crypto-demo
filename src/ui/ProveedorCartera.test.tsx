import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'
import { evaluarMarksPendientes } from '../data/liquidacionesAutomaticas'
import type { UltimosMarksEvaluados } from '../data/liquidacionesAutomaticas'
import type { PrecioEnVivo, PreciosPorActivo } from '../data/tipos'
import App from '../App'

function precio(valor: number, actualizadoEn: number): PrecioEnVivo {
  return {
    precio: valor,
    actualizadoEn,
    estado: 'conectado',
    intentosReconexion: 0,
  }
}

describe('ProveedorCartera: regresión de render tras marcas', () => {
  it('conserva la navegación renderizable después de procesar marks', async () => {
    const marks: PreciosPorActivo = {
      BTCUSDT: precio(50_000, 1000),
      ETHUSDT: precio(2500, 1000),
      SOLUSDT: precio(150, 1000),
      BNBUSDT: precio(600, 1000),
      ADAUSDT: precio(1.2, 500),
      DOTUSDT: precio(5.5, 600),
      DOGEUSDT: precio(0.1, 700),
      MATICUSDT: precio(0.8, 800),
      DOTCOM: precio(150, 900),
      ORO: precio(2000, 1000),
      PETRO: precio(80, 1100),
    }
    const evaluados: UltimosMarksEvaluados = {}
    const liquidar = vi.fn(async () => ({ estado: 'procesada' as const }))

    evaluarMarksPendientes(marks, 1500, evaluados, 1, () => 1, liquidar)
    await Promise.resolve()

    const html = renderToStaticMarkup(createElement(App))
    for (const etiqueta of ['Mercados', 'Operar', 'Cartera', 'Herramientas']) {
      expect(html).toContain(`>${etiqueta}</a>`)
    }
    for (const etiqueta of ['Inicio', 'Simular', 'Historial']) {
      expect(html).not.toContain(`>${etiqueta}</a>`)
    }
  })
})
