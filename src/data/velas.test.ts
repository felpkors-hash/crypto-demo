import { describe, expect, it } from 'vitest'
import {
  aplicarVelaEnVivo,
  combinarHistorialConVivo,
  fusionarVelas,
} from './velas'
import type { Vela } from './tipos'

function vela(
  time: number,
  close: number,
  cambios: Partial<Vela> = {},
): Vela {
  return {
    time,
    open: 100,
    high: 101,
    low: 99,
    close,
    ...cambios,
  }
}

describe('aplicarVelaEnVivo', () => {
  it('actualiza la última vela cuando coincide el tiempo', () => {
    const velas = [vela(1, 100), vela(2, 101)]
    const actualizada = vela(2, 105, { high: 106 })

    const resultado = aplicarVelaEnVivo(velas, actualizada)

    expect(resultado).toEqual([vela(1, 100), actualizada])
    expect(resultado).not.toBe(velas)
    expect(velas[1].close).toBe(101)
  })

  it('añade una vela nueva al final', () => {
    const velas = [vela(1, 100), vela(2, 101)]

    expect(aplicarVelaEnVivo(velas, vela(3, 102))).toEqual([
      vela(1, 100),
      vela(2, 101),
      vela(3, 102),
    ])
  })

  it('ignora una vela más antigua que la última', () => {
    const velas = [vela(1, 100), vela(2, 101)]

    expect(aplicarVelaEnVivo(velas, vela(1, 99))).toBe(velas)
  })
})

describe('fusionarVelas', () => {
  it('une velas sin duplicados, ordena por tiempo y da prioridad a la segunda lista', () => {
    const base = [vela(3, 30), vela(1, 10), vela(2, 20)]
    const prioridad = [vela(2, 25), vela(4, 40)]

    const resultado = fusionarVelas(base, prioridad)

    expect(resultado).toEqual([
      vela(1, 10),
      vela(2, 25),
      vela(3, 30),
      vela(4, 40),
    ])
    expect(resultado).toHaveLength(4)
    expect(base[0].close).toBe(30)
    expect(prioridad[0].close).toBe(25)
  })
})

describe('combinarHistorialConVivo', () => {
  it('rellena huecos tras una reconexión sin duplicar velas', () => {
    const actuales = [vela(1, 10), vela(2, 20), vela(3, 30)]
    const historial = [
      vela(2, 21, { high: 22 }),
      vela(3, 31, { high: 32 }),
      vela(4, 40),
      vela(5, 50),
    ]
    const vivasRecientes = [
      vela(5, 55, { high: 56 }),
      vela(6, 60),
    ]

    const resultado = combinarHistorialConVivo(
      actuales,
      historial,
      vivasRecientes,
    )

    expect(resultado).toEqual([
      vela(1, 10),
      vela(2, 21, { high: 22 }),
      vela(3, 31, { high: 32 }),
      vela(4, 40),
      vela(5, 55, { high: 56 }),
      vela(6, 60),
    ])
    expect(resultado.map((item) => item.time)).toEqual([1, 2, 3, 4, 5, 6])
    expect(new Set(resultado.map((item) => item.time)).size).toBe(resultado.length)
  })

  it('el historial corrige una vela incompleta previa a la desconexión', () => {
    const actuales = [vela(1, 10), vela(2, 20, { high: 20 })]
    const historial = [vela(2, 28, { high: 29 }), vela(3, 30)]

    const resultado = combinarHistorialConVivo(actuales, historial, [])

    expect(resultado).toEqual([
      vela(1, 10),
      vela(2, 28, { high: 29 }),
      vela(3, 30),
    ])
  })

  it('las velas en vivo recibidas durante la recarga tienen prioridad sobre REST', () => {
    const actuales = [vela(1, 10)]
    const historial = [vela(2, 20), vela(3, 30)]
    const vivasRecientes = [vela(3, 35, { high: 36 })]

    const resultado = combinarHistorialConVivo(
      actuales,
      historial,
      vivasRecientes,
    )

    expect(resultado).toEqual([
      vela(1, 10),
      vela(2, 20),
      vela(3, 35, { high: 36 }),
    ])
  })
})
