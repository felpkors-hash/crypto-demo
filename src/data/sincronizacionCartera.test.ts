import { describe, expect, it } from 'vitest'
import { comprarActivo } from '../engine'
import {
  CLAVE_ALMACEN_CARTERA,
} from './almacenCartera'
import {
  CLAVE_ALMACEN_CARTERA_UNIFICADA,
} from './almacenCarteraUnificada'
import type {
  CodigoErrorRemoto,
  RegistroCarteraRemota,
  RepositorioCarteraRemota,
} from './almacenCarteraRemota'
import {
  abrirPosicionEnCartera,
  aplicarCompraSpot,
  crearEstadoCarteraInicial,
} from './carteraUnificada'
import type { EstadoCartera } from './carteraUnificada'
import {
  crearColaAsincrona,
  crearContadorSesion,
  ejecutarLiquidacionCatchUpRemota,
  ejecutarLiquidacionRemota,
  ejecutarOperacionRemota,
  limpiarAlmacenLocalSesion,
  resolverPrimerInicio,
  tieneDatosCartera,
} from './sincronizacionCartera'

function crearRepositorioEnMemoria(opciones?: {
  fallarGuardar?: () => CodigoErrorRemoto | null
  fallarCargar?: () => CodigoErrorRemoto | null
}) {
  const filas = new Map<string, RegistroCarteraRemota>()
  let llamadasGuardar = 0
  let marca = 1

  const clonarEstado = (estado: EstadoCartera): EstadoCartera =>
    structuredClone(estado)

  const clonarRegistro = (
    registro: RegistroCarteraRemota,
  ): RegistroCarteraRemota => ({
    ...registro,
    estado: clonarEstado(registro.estado),
  })

  const repositorio: RepositorioCarteraRemota = {
    async cargar(userId) {
      const error = opciones?.fallarCargar?.() ?? null
      if (error) {
        return { ok: false, error }
      }
      const fila = filas.get(userId)
      return { ok: true, valor: fila ? clonarRegistro(fila) : null }
    },
    async crear(userId, estado) {
      if (filas.has(userId)) {
        return { ok: false, error: 'YA_EXISTE' }
      }
      marca += 1
      const registro: RegistroCarteraRemota = {
        userId,
        estado: clonarEstado(estado),
        version: 1,
        updatedAt: `2026-12-27T08:00:0${marca}.000Z`,
      }
      filas.set(userId, clonarRegistro(registro))
      return { ok: true, valor: clonarRegistro(registro) }
    },
    async guardar(userId, estado, versionEsperada) {
      llamadasGuardar += 1
      const error = opciones?.fallarGuardar?.() ?? null
      if (error) {
        return { ok: false, error }
      }
      const actual = filas.get(userId)
      if (!actual || actual.version !== versionEsperada) {
        return { ok: false, error: 'CONFLICTO_VERSION' }
      }
      marca += 1
      const siguiente: RegistroCarteraRemota = {
        userId,
        estado: clonarEstado(estado),
        version: versionEsperada + 1,
        updatedAt: `2026-12-27T08:00:0${marca}.000Z`,
      }
      filas.set(userId, clonarRegistro(siguiente))
      return { ok: true, valor: clonarRegistro(siguiente) }
    },
  }

  return {
    repositorio,
    filas,
    obtenerLlamadasGuardar: () => llamadasGuardar,
  }
}

function crearAlmacenSimple(inicial: Record<string, string> = {}) {
  const mapa = new Map<string, string>(Object.entries(inicial))
  const almacen: Storage = {
    get length() {
      return mapa.size
    },
    clear() {
      mapa.clear()
    },
    getItem(clave) {
      return mapa.get(clave) ?? null
    },
    key(indice) {
      return [...mapa.keys()][indice] ?? null
    },
    removeItem(clave) {
      mapa.delete(clave)
    },
    setItem(clave, valor) {
      mapa.set(clave, valor)
    },
  }
  return { almacen, mapa }
}

function crearEstadoPruebaRemota(): EstadoCartera {
  const creada = crearEstadoCarteraInicial()
  return { ...creada, cartera: { ...creada.cartera, saldo: 10_000 } }
}

function estadoConCompra(monto = 1000, precio = 50_000): EstadoCartera {
  const creada = crearEstadoCarteraInicial()
  const inicial = { ...creada, cartera: { ...creada.cartera, saldo: 10_000 } }
  const compra = comprarActivo(inicial.cartera, 'BTCUSDT', monto, precio, 100)
  if (!compra.ok) {
    throw new Error('Compra de prueba inválida')
  }
  return aplicarCompraSpot(inicial, compra.valor)
}

function estadoConPosicionLong(): EstadoCartera {
  const creada = crearEstadoCarteraInicial()
  const inicial = { ...creada, cartera: { ...creada.cartera, saldo: 10_000 } }
  const apertura = abrirPosicionEnCartera(inicial, {
    id: 'pos-liq',
    simbolo: 'BTCUSDT',
    lado: 'long',
    margin: 1000,
    leverage: 10,
    precio: 50_000,
    timestamp: 100,
  })
  if (!apertura.ok) {
    throw new Error('Apertura de prueba inválida')
  }
  return apertura.valor.estado
}

describe('sincronizacionCartera', () => {
  it('reintenta una liquidación de catch-up tras conflicto sin perderla ni duplicarla', async () => {
    const { repositorio, filas } = crearRepositorioEnMemoria()
    const creado = await repositorio.crear('u1', estadoConPosicionLong())
    expect(creado.ok).toBe(true)
    if (!creado.ok) return

    const posicion = creado.valor.estado.posiciones[0]
    if (!posicion) throw new Error('Falta posición de prueba')
    const liquidacion = {
      tipo: 'liquidacion' as const,
      timestamp: 200,
      posicion,
      precioMark: 40_000,
      precioLiquidacion: 45_000,
      resultado: {
        posicionId: posicion.id,
        timestamp: 200,
        montoDevuelto: 0,
        pnlNeto: -1025,
      },
      origen: 'automatica' as const,
    }

    let provocarConflicto = true
    const repositorioConConflicto: RepositorioCarteraRemota = {
      ...repositorio,
      async guardar(userId, estado, versionEsperada) {
        if (provocarConflicto) {
          provocarConflicto = false
          const concurrente = await repositorio.guardar(
            userId,
            {
              ...creado.valor.estado,
              cartera: {
                ...creado.valor.estado.cartera,
                saldo: creado.valor.estado.cartera.saldo - 1,
              },
            },
            versionEsperada,
          )
          expect(concurrente.ok).toBe(true)
        }
        return repositorio.guardar(userId, estado, versionEsperada)
      },
    }

    const conflicto = await ejecutarLiquidacionCatchUpRemota(
      repositorioConConflicto,
      creado.valor,
      liquidacion,
    )
    expect(conflicto.conflicto).toBe(true)

    const guardado = await ejecutarLiquidacionCatchUpRemota(
      repositorioConConflicto,
      conflicto.registro,
      liquidacion,
    )
    expect(guardado.guardado).toBe(true)

    const repetido = await ejecutarLiquidacionCatchUpRemota(
      repositorioConConflicto,
      guardado.registro,
      liquidacion,
    )
    expect(repetido.guardado).toBe(true)
    expect(repetido.liquidadas).toHaveLength(0)
    expect(filas.get('u1')?.estado.posiciones).toHaveLength(0)
    expect(
      filas.get('u1')?.estado.operacionesApalancadas.filter(
        (operacion) => operacion.tipo === 'liquidacion',
      ),
    ).toHaveLength(1)
  })

  it('detecta si una cartera tiene datos reales distintos del estado inicial', () => {
    expect(tieneDatosCartera(crearEstadoCarteraInicial())).toBe(false)
    expect(
      tieneDatosCartera({
        ...crearEstadoCarteraInicial(),
        cartera: { saldo: 500, activos: [] },
      }),
    ).toBe(false)
    expect(tieneDatosCartera(estadoConCompra())).toBe(true)
    expect(tieneDatosCartera(estadoConPosicionLong())).toBe(true)
  })

  it('en el primer inicio nunca sobrescribe la nube ni sube la cartera local sin confirmar', () => {
    const registroNube: RegistroCarteraRemota = {
      userId: 'u1',
      estado: estadoConCompra(500),
      version: 2,
      updatedAt: '2026-12-27T08:00:00.000Z',
    }
    const localConDatos = estadoConCompra(2000)

    expect(resolverPrimerInicio(registroNube, localConDatos)).toEqual({
      accion: 'usar-nube',
      registro: registroNube,
    })

    expect(resolverPrimerInicio(null, localConDatos)).toEqual({
      accion: 'confirmar-migracion',
      estadoLocal: localConDatos,
    })

    expect(resolverPrimerInicio(null, crearEstadoCarteraInicial())).toEqual({
      accion: 'crear-inicial',
    })
    expect(
      resolverPrimerInicio(null, {
        ...crearEstadoCarteraInicial(),
        cartera: { saldo: 500, activos: [] },
      }),
    ).toEqual({ accion: 'crear-inicial' })

    expect(resolverPrimerInicio(null, null)).toEqual({
      accion: 'crear-inicial',
    })
  })

  it('incrementa version al guardar y evita que dos dispositivos se pisen o dupliquen operaciones', async () => {
    const { repositorio } = crearRepositorioEnMemoria()
    const creado = await repositorio.crear('u1', crearEstadoPruebaRemota())
    expect(creado.ok).toBe(true)
    if (!creado.ok) return

    const dispositivoA = creado.valor
    const dispositivoB = creado.valor

    const resA = await ejecutarOperacionRemota(repositorio, dispositivoA, (vigente) => {
      const compra = comprarActivo(vigente.cartera, 'BTCUSDT', 1000, 50_000, 100)
      if (!compra.ok) return compra
      return {
        ok: true,
        estado: aplicarCompraSpot(vigente, compra.valor),
        valor: compra.valor,
      }
    })

    expect(resA.ok).toBe(true)
    if (!resA.ok) return
    expect(resA.registro.version).toBe(2)

    const resB = await ejecutarOperacionRemota(repositorio, dispositivoB, (vigente) => {
      const compra = comprarActivo(vigente.cartera, 'ETHUSDT', 500, 2500, 200)
      if (!compra.ok) return compra
      return {
        ok: true,
        estado: aplicarCompraSpot(vigente, compra.valor),
        valor: compra.valor,
      }
    })

    expect(resB.ok).toBe(false)
    if (resB.ok) return
    expect(resB.error.origen).toBe('remoto')
    if (resB.error.origen === 'remoto') {
      expect(resB.error.error).toBe('CONFLICTO_VERSION')
    }
    expect(resB.registroActual?.version).toBe(2)
    expect(resB.registroActual?.estado.operaciones).toHaveLength(1)
    expect(resB.registroActual?.estado.operaciones[0].simbolo).toBe('BTCUSDT')
  })

  it('reconoce un guardado correcto aunque se pierda la respuesta', async () => {
    const { repositorio, filas } = crearRepositorioEnMemoria()
    const creado = await repositorio.crear('u1', crearEstadoPruebaRemota())
    expect(creado.ok).toBe(true)
    if (!creado.ok) return

    const repositorioConRespuestaPerdida: RepositorioCarteraRemota = {
      ...repositorio,
      async guardar(...argumentos) {
        const guardado = await repositorio.guardar(...argumentos)
        return guardado.ok ? { ok: false, error: 'ERROR_RED' } : guardado
      },
    }

    const resultado = await ejecutarOperacionRemota(
      repositorioConRespuestaPerdida,
      creado.valor,
      (vigente) => {
        const compra = comprarActivo(vigente.cartera, 'BTCUSDT', 1000, 50_000, 100)
        if (!compra.ok) return compra
        return {
          ok: true,
          estado: aplicarCompraSpot(vigente, compra.valor),
          valor: compra.valor,
        }
      },
    )

    expect(resultado.ok).toBe(true)
    if (resultado.ok) {
      expect(resultado.registro.version).toBe(2)
      expect(resultado.registro.estado.operaciones).toHaveLength(1)
      expect(resultado.registro.estado.operaciones[0].id).toBeTruthy()
    }
    expect(filas.get('u1')?.estado.operaciones).toHaveLength(1)
  })

  it('marca incierto un guardado si falla la red y no puede verificarse en la nube', async () => {
    let falloRecarga = false
    const { repositorio } = crearRepositorioEnMemoria({
      fallarGuardar: () => 'ERROR_RED',
      fallarCargar: () => (falloRecarga ? 'ERROR_RED' : null),
    })
    const creado = await repositorio.crear('u1', crearEstadoPruebaRemota())
    expect(creado.ok).toBe(true)
    if (!creado.ok) return
    falloRecarga = true

    const resultado = await ejecutarOperacionRemota(
      repositorio,
      creado.valor,
      (vigente) => {
        const compra = comprarActivo(vigente.cartera, 'BTCUSDT', 1000, 50_000, 100)
        if (!compra.ok) return compra
        return {
          ok: true,
          estado: aplicarCompraSpot(vigente, compra.valor),
          valor: compra.valor,
        }
      },
    )

    expect(resultado.ok).toBe(false)
    if (!resultado.ok) {
      expect(resultado.error).toMatchObject({
        origen: 'remoto',
        error: 'RESULTADO_INCIERTO',
      })
      expect(resultado.registroActual).toBeNull()
    }
  })

  it('evita duplicar una liquidación automática cuando dos dispositivos ven el mismo mark price', async () => {
    const { repositorio, filas } = crearRepositorioEnMemoria()
    const creado = await repositorio.crear('u1', estadoConPosicionLong())
    expect(creado.ok).toBe(true)
    if (!creado.ok) return

    const mark = {
      precio: 40_000,
      actualizadoEn: 1000,
      estado: 'conectado' as const,
      intentosReconexion: 0,
    }

    const dispositivoA = creado.valor
    const dispositivoB = creado.valor

    const liqA = await ejecutarLiquidacionRemota(
      repositorio,
      dispositivoA,
      'BTCUSDT',
      mark,
      1500,
    )
    const liqB = await ejecutarLiquidacionRemota(
      repositorio,
      dispositivoB,
      'BTCUSDT',
      mark,
      1500,
    )

    expect(liqA.guardado).toBe(true)
    expect(liqA.liquidadas).toHaveLength(1)
    expect(liqA.liquidadas[0].id).toBeTruthy()
    expect(liqA.registro.version).toBe(2)

    expect(liqB.conflicto).toBe(true)
    expect(liqB.guardado).toBe(false)
    expect(liqB.liquidadas).toHaveLength(0)
    expect(liqB.registro.version).toBe(2)

    const final = filas.get('u1')
    expect(final?.estado.posiciones).toHaveLength(0)
    expect(
      final?.estado.operacionesApalancadas.filter((op) => op.tipo === 'liquidacion'),
    ).toHaveLength(1)
  })

  it('reconoce una liquidación guardada aunque se pierda la respuesta', async () => {
    const { repositorio, filas } = crearRepositorioEnMemoria()
    const creado = await repositorio.crear('u1', estadoConPosicionLong())
    expect(creado.ok).toBe(true)
    if (!creado.ok) return

    const repositorioConRespuestaPerdida: RepositorioCarteraRemota = {
      ...repositorio,
      async guardar(...argumentos) {
        const guardado = await repositorio.guardar(...argumentos)
        return guardado.ok ? { ok: false, error: 'ERROR_RED' } : guardado
      },
    }

    const resultado = await ejecutarLiquidacionRemota(
      repositorioConRespuestaPerdida,
      creado.valor,
      'BTCUSDT',
      {
        precio: 40_000,
        actualizadoEn: 1000,
        estado: 'conectado',
        intentosReconexion: 0,
      },
      1500,
    )

    expect(resultado.guardado).toBe(true)
    expect(resultado.resultadoIncierto).toBe(false)
    expect(resultado.liquidadas).toHaveLength(1)
    expect(resultado.registro.version).toBe(2)
    expect(filas.get('u1')?.estado.posiciones).toHaveLength(0)
  })

  it('marca incierta una liquidación si no puede verificarse el resultado en la nube', async () => {
    let falloRecarga = false
    const { repositorio } = crearRepositorioEnMemoria({
      fallarGuardar: () => 'ERROR_RED',
      fallarCargar: () => (falloRecarga ? 'ERROR_RED' : null),
    })
    const creado = await repositorio.crear('u1', estadoConPosicionLong())
    expect(creado.ok).toBe(true)
    if (!creado.ok) return
    falloRecarga = true

    const resultado = await ejecutarLiquidacionRemota(
      repositorio,
      creado.valor,
      'BTCUSDT',
      {
        precio: 40_000,
        actualizadoEn: 1000,
        estado: 'conectado',
        intentosReconexion: 0,
      },
      1500,
    )

    expect(resultado.guardado).toBe(false)
    expect(resultado.resultadoIncierto).toBe(true)
    expect(resultado.liquidadas).toHaveLength(0)
  })

  it('no da por hecha la operación ni altera el estado si falla el guardado en la nube', async () => {
    const { repositorio, filas } = crearRepositorioEnMemoria({
      fallarGuardar: () => 'ERROR_RED',
    })
    const creado = await repositorio.crear('u1', crearEstadoPruebaRemota())
    expect(creado.ok).toBe(true)
    if (!creado.ok) return

    const resultado = await ejecutarOperacionRemota(
      repositorio,
      creado.valor,
      (vigente) => {
        const compra = comprarActivo(vigente.cartera, 'BTCUSDT', 1000, 50_000, 100)
        if (!compra.ok) return compra
        return {
          ok: true,
          estado: aplicarCompraSpot(vigente, compra.valor),
          valor: compra.valor,
        }
      },
    )

    expect(resultado.ok).toBe(false)
    if (resultado.ok) return
    expect(resultado.error).toEqual({
      origen: 'remoto',
      error: 'ERROR_RED',
      mensaje: undefined,
    })
    expect(filas.get('u1')?.version).toBe(1)
    expect(filas.get('u1')?.estado.operaciones).toHaveLength(0)
  })

  it('no llama al servidor si la validación del motor rechaza la operación', async () => {
    const { repositorio, obtenerLlamadasGuardar } = crearRepositorioEnMemoria()
    const creado = await repositorio.crear('u1', crearEstadoPruebaRemota())
    expect(creado.ok).toBe(true)
    if (!creado.ok) return

    const resultado = await ejecutarOperacionRemota(
      repositorio,
      creado.valor,
      (vigente) => {
        const compra = comprarActivo(vigente.cartera, 'BTCUSDT', 50_000, 50_000, 100)
        if (!compra.ok) return compra
        return {
          ok: true,
          estado: aplicarCompraSpot(vigente, compra.valor),
          valor: compra.valor,
        }
      },
    )

    expect(resultado.ok).toBe(false)
    if (resultado.ok) return
    expect(resultado.error).toEqual({
      origen: 'negocio',
      error: 'SALDO_INSUFICIENTE',
    })
    expect(obtenerLlamadasGuardar()).toBe(0)
  })

  it('no da por liquidada una posición si falla el guardado de la liquidación', async () => {
    const { repositorio, filas } = crearRepositorioEnMemoria({
      fallarGuardar: () => 'ERROR_RED',
    })
    const creado = await repositorio.crear('u1', estadoConPosicionLong())
    expect(creado.ok).toBe(true)
    if (!creado.ok) return

    const liq = await ejecutarLiquidacionRemota(
      repositorio,
      creado.valor,
      'BTCUSDT',
      {
        precio: 40_000,
        actualizadoEn: 1000,
        estado: 'conectado',
        intentosReconexion: 0,
      },
      1500,
    )

    expect(liq.guardado).toBe(false)
    expect(liq.conflicto).toBe(false)
    expect(liq.error).toBe('ERROR_RED')
    expect(liq.liquidadas).toHaveLength(0)
    expect(liq.registro.estado.posiciones).toHaveLength(1)
    expect(filas.get('u1')?.estado.posiciones).toHaveLength(1)
  })

  it('limpia las claves locales al cerrar sesión para proteger datos en equipos compartidos', () => {
    const { almacen, mapa } = crearAlmacenSimple({
      [CLAVE_ALMACEN_CARTERA_UNIFICADA]: '{"version":2}',
      [CLAVE_ALMACEN_CARTERA]: '{"version":1}',
      'otra-clave': 'conservar',
    })

    limpiarAlmacenLocalSesion(almacen)

    expect(mapa.has(CLAVE_ALMACEN_CARTERA_UNIFICADA)).toBe(false)
    expect(mapa.has(CLAVE_ALMACEN_CARTERA)).toBe(false)
    expect(mapa.get('otra-clave')).toBe('conservar')
  })

  it('serializa tareas asíncronas en orden estricto dentro del mismo dispositivo', async () => {
    const encolar = crearColaAsincrona()
    const orden: string[] = []

    const primera = encolar(async () => {
      orden.push('inicio-1')
      await new Promise((resolver) => setTimeout(resolver, 10))
      orden.push('fin-1')
      return 1
    })
    const segunda = encolar(async () => {
      orden.push('inicio-2')
      orden.push('fin-2')
      return 2
    })

    expect(await Promise.all([primera, segunda])).toEqual([1, 2])
    expect(orden).toEqual(['inicio-1', 'fin-1', 'inicio-2', 'fin-2'])
  })

  it('no invalida un guardado por SIGNED_IN repetido del mismo usuario', async () => {
    const contador = crearContadorSesion()
    contador.actualizarUsuario('u1')
    const sesionAnterior = contador.obtener()
    let terminarGuardado: () => void = () => undefined
    let guardadoAplicado = false
    const guardado = new Promise<void>((resolver) => {
      terminarGuardado = resolver
    }).then(() => {
      if (contador.esVigente(sesionAnterior)) {
        guardadoAplicado = true
      }
    })

    expect(contador.actualizarUsuario('u1')).toBe(false)
    expect(contador.obtener()).toBe(sesionAnterior)
    terminarGuardado()
    await guardado

    expect(guardadoAplicado).toBe(true)
    expect(contador.esVigente(sesionAnterior)).toBe(true)
  })

  it('invalida respuestas al salir y volver a entrar con el mismo usuario', () => {
    const contador = crearContadorSesion()
    contador.actualizarUsuario('u1')
    const sesionAnterior = contador.obtener()

    expect(contador.actualizarUsuario(null)).toBe(true)
    expect(contador.actualizarUsuario('u1')).toBe(true)
    expect(contador.esVigente(sesionAnterior)).toBe(false)
    expect(contador.esVigente(contador.obtener())).toBe(true)
  })
})
