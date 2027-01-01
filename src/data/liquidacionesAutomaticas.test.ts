import { describe, expect, it, vi } from 'vitest'
import {
  abrirPosicionEnCartera,
  crearEstadoCarteraInicial,
  liquidarConMarkPrice,
} from './carteraUnificada'
import {
  claveMark,
  evaluarMarksPendientes,
  obtenerMarksPendientes,
} from './liquidacionesAutomaticas'
import type { UltimosMarksEvaluados } from './liquidacionesAutomaticas'
import type { PrecioEnVivo, PreciosPorActivo } from './tipos'
import { SIMBOLOS_ACTIVOS } from './activos'

function precio(
  valor: number | null,
  actualizadoEn: number | null,
): PrecioEnVivo {
  return {
    precio: valor,
    actualizadoEn,
    estado: 'conectado',
    intentosReconexion: 0,
  }
}

function preciosMark(): PreciosPorActivo {
  return {
    BTCUSDT: precio(50_000, 1000),
    ETHUSDT: precio(2500, 2000),
    SOLUSDT: precio(100, 3000),
    BNBUSDT: precio(600, 4000),
    ADAUSDT: precio(1.2, 500),
    DOTUSDT: precio(5.5, 600),
    DOGEUSDT: precio(0.1, 700),
    POLUSDT: precio(null, null),
    PAXGUSDT: precio(null, null),
  }
}

function soloMarkBtc(): PreciosPorActivo {
  const marks = preciosMark()
  for (const simbolo of SIMBOLOS_ACTIVOS) {
    if (simbolo !== 'BTCUSDT') {
      marks[simbolo] = precio(null, null)
    }
  }
  return marks
}

describe('liquidaciones automáticas multi-activo', () => {
  it('no evalúa marks mientras el catch-up histórico está bloqueado', () => {
    const mark = preciosMark()
    const ultimos: UltimosMarksEvaluados = {}
    const liquidar = vi.fn(async () => ({ estado: 'procesada' as const }))

    expect(
      evaluarMarksPendientes(
        mark,
        4500,
        ultimos,
        1,
        () => 1,
        liquidar,
        true,
      ),
    ).toBe(0)
    expect(liquidar).not.toHaveBeenCalled()
    expect(ultimos).toEqual({})
  })

  it('calcula una clave solo con precio y actualización presentes', () => {
    expect(claveMark(precio(50_000, 1000))).toBe('1000:50000')
    expect(claveMark(precio(null, null))).toBeNull()
    expect(claveMark(precio(50_000, null))).toBeNull()
    expect(claveMark(precio(null, 1000))).toBeNull()
  })

  it('devuelve un pendiente por cada activo con mark price fresco y no evaluado', () => {
    const pendientes = obtenerMarksPendientes(preciosMark(), 4500, {})

    expect(pendientes.map((pendiente) => pendiente.simbolo)).toEqual([
      'BTCUSDT',
      'ETHUSDT',
      'SOLUSDT',
      'BNBUSDT',
      'ADAUSDT',
      'DOTUSDT',
      'DOGEUSDT',
    ])
    expect(pendientes[0]).toMatchObject({
      simbolo: 'BTCUSDT',
      clave: '1000:50000',
      mark: { precio: 50_000 },
    })
  })

  it('omite los activos ya evaluados con el mismo mark y los que no tienen precio fresco', () => {
    const mark = preciosMark()
    mark.ETHUSDT = precio(2500, 1000)
    mark.SOLUSDT = precio(null, null)
    mark.BNBUSDT = {
      ...precio(600, 4000),
      estado: 'reconectando',
    }
    const ultimos: UltimosMarksEvaluados = {
      BTCUSDT: { clave: '1000:50000', estado: 'procesada' },
    }

    // BTC ya se evaluó; SOL no tiene precio y BNB está reconectando.
    // Los precios restantes son frescos en esta primera comprobación.
    expect(
      obtenerMarksPendientes(mark, 10_000, ultimos).map(
        (pendiente) => pendiente.simbolo,
      ),
    ).toEqual([
      'ETHUSDT',
      'ADAUSDT',
      'DOTUSDT',
      'DOGEUSDT',
    ])

    // ETH justo en el límite de 10 s sigue siendo válido.
    const enElLimite = obtenerMarksPendientes(mark, 11_000, ultimos)
    expect(enElLimite.map((pendiente) => pendiente.simbolo)).toEqual([
      'ETHUSDT',
    ])
    expect(enElLimite[0].clave).toBe('1000:2500')

    // Pasado el umbral, ETH queda bloqueado por precio desactualizado.
    expect(obtenerMarksPendientes(mark, 11_001, ultimos)).toEqual([])
  })

  it('vuelve a evaluar un activo cuando cambia su mark price', () => {
    const mark = preciosMark()
    const ultimos: UltimosMarksEvaluados = {
      BTCUSDT: { clave: '1000:50000', estado: 'procesada' },
    }
    mark.BTCUSDT = precio(49_500, 2000)

    const pendientes = obtenerMarksPendientes(mark, 4500, ultimos)

    expect(pendientes[0]).toMatchObject({
      simbolo: 'BTCUSDT',
      clave: '2000:49500',
    })
  })

  it('no reevalúa inmediatamente el mismo mark después de un conflicto remoto', () => {
    const mark = preciosMark()
    const ultimos: UltimosMarksEvaluados = {
      BTCUSDT: { clave: '1000:50000', estado: 'conflicto' },
    }

    expect(obtenerMarksPendientes(mark, 4500, ultimos)).toHaveLength(6)
    expect(obtenerMarksPendientes(mark, 4500, ultimos)[0].simbolo).toBe(
      'ETHUSDT',
    )
  })

  it('retiene el mark no procesable mientras no cambie la sesión y lo procesa al autenticar', async () => {
    const mark = preciosMark()
    const ultimos: UltimosMarksEvaluados = {}
    let version = 1
    const liquidarPendiente = vi.fn(async () => ({
      estado: 'pendiente' as const,
    }))

    expect(
      evaluarMarksPendientes(
        mark,
        4500,
        ultimos,
        version,
        () => version,
        liquidarPendiente,
      ),
    ).toBe(7)
    await Promise.resolve()
    expect(ultimos.BTCUSDT?.estado).toBe('pendiente')
    expect(
      evaluarMarksPendientes(
        mark,
        4500,
        ultimos,
        version,
        () => version,
        liquidarPendiente,
      ),
    ).toBe(0)
    expect(liquidarPendiente).toHaveBeenCalledTimes(7)

    version += 1
    const evaluadosTrasLogin: UltimosMarksEvaluados = {}
    const liquidarAutenticado = vi.fn(async () => ({
      estado: 'procesada' as const,
    }))
    expect(
      evaluarMarksPendientes(
        mark,
        4500,
        evaluadosTrasLogin,
        version,
        () => version,
        liquidarAutenticado,
      ),
    ).toBe(7)
    await Promise.resolve()
    expect(evaluadosTrasLogin.BTCUSDT?.estado).toBe('procesada')
  })

  it('tras cerrar sesión procesa nuevos marks una vez y reanuda al volver a autenticar', async () => {
    const mark = soloMarkBtc()
    let version = 1
    const evaluadosAutenticados: UltimosMarksEvaluados = {}
    const liquidarAutenticado = vi.fn(async () => ({
      estado: 'procesada' as const,
    }))
    evaluarMarksPendientes(
      mark,
      4500,
      evaluadosAutenticados,
      version,
      () => version,
      liquidarAutenticado,
    )
    await Promise.resolve()

    version += 1
    const evaluadosSinSesion: UltimosMarksEvaluados = {}
    const liquidarSinSesion = vi.fn(async () => ({
      estado: 'pendiente' as const,
    }))
    mark.BTCUSDT = precio(49_000, 5000)
    expect(
      evaluarMarksPendientes(
        mark,
        5500,
        evaluadosSinSesion,
        version,
        () => version,
        liquidarSinSesion,
      ),
    ).toBe(1)
    await Promise.resolve()
    expect(evaluadosSinSesion.BTCUSDT).toEqual({
      clave: '5000:49000',
      estado: 'pendiente',
    })
    expect(
      evaluarMarksPendientes(
        mark,
        5500,
        evaluadosSinSesion,
        version,
        () => version,
        liquidarSinSesion,
      ),
    ).toBe(0)
    expect(liquidarSinSesion).toHaveBeenCalledTimes(1)

    version += 1
    const evaluadosTrasReautenticar: UltimosMarksEvaluados = {}
    const liquidarTrasReautenticar = vi.fn(async () => ({
      estado: 'procesada' as const,
    }))
    expect(
      evaluarMarksPendientes(
        mark,
        5500,
        evaluadosTrasReautenticar,
        version,
        () => version,
        liquidarTrasReautenticar,
      ),
    ).toBe(1)
    await Promise.resolve()
    expect(evaluadosTrasReautenticar.BTCUSDT?.estado).toBe('procesada')
  })

  it('no vuelve a evaluar el mismo mark durante renderizados repetidos', async () => {
    const mark = preciosMark()
    const ultimos: UltimosMarksEvaluados = {}
    const liquidar = vi.fn(async () => ({ estado: 'procesada' as const }))

    for (let render = 0; render < 20; render += 1) {
      evaluarMarksPendientes(mark, 4500, ultimos, 3, () => 3, liquidar)
    }
    await Promise.resolve()

    expect(liquidar).toHaveBeenCalledTimes(7)
    expect(
      Object.values(ultimos).every((ultimo) => ultimo?.estado === 'procesada'),
    ).toBe(true)
  })

  it('no bloquea una liquidación real válida en sesión autenticada', async () => {
    const creada = crearEstadoCarteraInicial()
    const inicialPrueba = { ...creada, cartera: { ...creada.cartera, saldo: 10_000 } }
    const apertura = abrirPosicionEnCartera(inicialPrueba, {
      id: 'posicion-regresion',
      simbolo: 'BTCUSDT',
      lado: 'long',
      margin: 1000,
      leverage: 10,
      precio: 50_000,
      timestamp: 100,
    })
    if (!apertura.ok) {
      throw new Error('No se pudo crear la posición de regresión')
    }

    const mark = preciosMark()
    mark.BTCUSDT = precio(40_000, 2000)
    const ultimos: UltimosMarksEvaluados = {}
    let liquidaciones: ReturnType<typeof liquidarConMarkPrice>['liquidadas'] = []
    const liquidar = vi.fn(async () => {
      const resultado = liquidarConMarkPrice(
        apertura.valor.estado,
        'BTCUSDT',
        mark.BTCUSDT,
        2500,
      )
      liquidaciones = resultado.liquidadas
      return { estado: 'procesada' as const }
    })

    evaluarMarksPendientes(mark, 2500, ultimos, 8, () => 8, liquidar)
    await Promise.resolve()

    expect(liquidaciones).toHaveLength(1)
    expect(ultimos.BTCUSDT?.estado).toBe('procesada')
  })

  it('reevalúa un mark tras un conflicto remoto en cuanto llega precio nuevo', async () => {
    const mark = soloMarkBtc()
    const ultimos: UltimosMarksEvaluados = {}
    const liquidar = vi
      .fn()
      .mockResolvedValue({ estado: 'conflicto' as const })

    evaluarMarksPendientes(mark, 4500, ultimos, 1, () => 1, liquidar)
    await Promise.resolve()
    await Promise.resolve()
    // El conflicto borra la marca para reevalúar con el siguiente mark.
    expect(ultimos.BTCUSDT).toBeUndefined()
    expect(liquidar).toHaveBeenCalledTimes(1)

    // Mismo mark: como no hay marca guardada, se reevalúa de nuevo.
    expect(
      evaluarMarksPendientes(mark, 4500, ultimos, 1, () => 1, liquidar),
    ).toBe(1)
    await Promise.resolve()
    await Promise.resolve()
    expect(ultimos.BTCUSDT).toBeUndefined()
    expect(liquidar).toHaveBeenCalledTimes(2)

    // Al cambiar el mark, también se reevaluará.
    mark.BTCUSDT = precio(49_000, 5000)
    liquidar.mockResolvedValue({ estado: 'error' })
    expect(
      evaluarMarksPendientes(mark, 5500, ultimos, 1, () => 1, liquidar),
    ).toBe(1)
    await Promise.resolve()
    await Promise.resolve()
    expect(ultimos.BTCUSDT?.estado).toBe('error')
    expect(liquidar).toHaveBeenCalledTimes(3)
  })
})
