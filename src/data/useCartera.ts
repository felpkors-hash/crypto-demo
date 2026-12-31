import { useCallback, useEffect, useRef, useState } from 'react'
import { comprarActivo, venderActivo } from '../engine'
import type {
  CodigoErrorCartera,
  Lado,
  Posicion,
  ResultadoCompra,
  ResultadoVenta,
} from '../engine'
import { SIMBOLO } from './activos'
import { CLAVE_ALMACEN_CARTERA } from './almacenCartera'
import type {
  CodigoErrorRemoto,
  RegistroCarteraRemota,
  RepositorioCarteraRemota,
} from './almacenCarteraRemota'
import {
  CLAVE_ALMACEN_CARTERA_UNIFICADA,
  cargarCarteraUnificada,
  ejecutarMutacionCartera,
  liquidarAutomaticamentePersistida,
  reiniciarAlmacenCartera,
} from './almacenCarteraUnificada'
import {
  abrirPosicionEnCartera,
  aplicarCompraSpot,
  aplicarVentaSpot,
  cierreParcialEnCartera,
  cerrarPosicionEnCartera,
  crearEstadoCarteraInicial,
} from './carteraUnificada'
import type {
  CodigoErrorUnificada,
  EstadoCartera,
  EventoApalancado,
  OperacionLiquidacion,
} from './carteraUnificada'
import {
  crearColaAsincrona,
  ejecutarLiquidacionCatchUpRemota,
  ejecutarLiquidacionRemota,
  ejecutarOperacionRemota,
  limpiarAlmacenLocalSesion,
  resolverPrimerInicio,
} from './sincronizacionCartera'
import type { ErrorOperacionRemota } from './sincronizacionCartera'
import type { PrecioEnVivo } from './tipos'

export type ErrorPersistenciaCartera =
  | 'ERROR_GUARDADO'
  | 'CONFLICTO_VERSION'
  | 'SIN_SESION'
  | 'CARGANDO_CARTERA'
  | 'RESULTADO_INCIERTO'

export type CodigoErrorAccion<E> = E | ErrorPersistenciaCartera

export type ResultadoAccion<T, E> =
  | { ok: true; valor: T }
  | { ok: false; error: CodigoErrorAccion<E> }

export type ResultadoLiquidacionAccion =
  | { estado: 'procesada'; liquidadas: OperacionLiquidacion[] }
  | { estado: 'pendiente'; motivo: 'sin-sesion' | 'cargando' }
  | { estado: 'conflicto' }
  | {
      estado: 'error'
      error: CodigoErrorRemoto | 'RESULTADO_INCIERTO' | 'ERROR_GUARDADO'
    }

export type SolicitudAperturaHook = {
  simbolo?: string
  lado: Lado
  margin: number
  leverage: number
  precio: number
  timestamp: number
}

export type OpcionesUseCartera = {
  repositorio?: RepositorioCarteraRemota | null
  usuarioId?: string | null
  versionSesion?: number
  obtenerVersionSesion?: () => number
  remotoConfigurado?: boolean
}

export type UseCarteraResultado = {
  estado: EstadoCartera
  modoSincronizacion: 'local' | 'remoto'
  catchUpPendiente?: boolean
  catchUpEjecutando?: boolean
  avisoCatchUp?: boolean
  reintentarCatchUp?: () => void
  cargandoCartera: boolean
  guardando: boolean
  resultadoIncierto: boolean
  avisoSincronizacion: string | null
  migracionPendiente: EstadoCartera | null
  limpiarAvisoSincronizacion: () => void
  confirmarSubirLocal: () => Promise<boolean>
  confirmarEmpezarNueva: () => Promise<boolean>
  recargarCartera: () => Promise<void>
  limpiarSesion: () => void
  comprar: (
    monto: number,
    precio: number,
    timestamp: number,
    simbolo?: string,
  ) => Promise<ResultadoAccion<ResultadoCompra, CodigoErrorCartera>>
  vender: (
    cantidad: number,
    precio: number,
    timestamp: number,
    simbolo?: string,
  ) => Promise<ResultadoAccion<ResultadoVenta, CodigoErrorCartera>>
  abrir: (
    solicitud: SolicitudAperturaHook,
  ) => Promise<
    ResultadoAccion<
      { posicion: Posicion; saldoRestante: number },
      CodigoErrorUnificada
    >
  >
  cerrar: (
    posicionId: string,
    precio: number,
    timestamp: number,
  ) => Promise<ResultadoAccion<EventoApalancado, CodigoErrorUnificada>>
  cerrarParcial: (
    posicionId: string,
    fraccion: number,
    precio: number,
    timestamp: number,
  ) => Promise<ResultadoAccion<EventoApalancado, CodigoErrorUnificada>>
  liquidarPorMark: (
    simbolo: string,
    mark: PrecioEnVivo,
    ahora: number,
  ) => Promise<ResultadoLiquidacionAccion>
  persistirLiquidacionCatchUp?: (
    liquidacion: OperacionLiquidacion,
  ) => Promise<boolean>
  reiniciar: () => Promise<ResultadoAccion<void, CodigoErrorUnificada>>
}

let secuenciaId = 0

function crearIdPosicion(timestamp: number): string {
  secuenciaId += 1
  const aleatorio =
    typeof globalThis.crypto?.randomUUID === 'function'
      ? globalThis.crypto.randomUUID()
      : `${timestamp}-${secuenciaId}`

  return `pos-${aleatorio}`
}

function mapearErrorRemoto<E>(
  error: ErrorOperacionRemota<E>,
): CodigoErrorAccion<E> {
  if (error.origen === 'negocio') {
    return error.error
  }

  return error.error === 'CONFLICTO_VERSION'
    ? 'CONFLICTO_VERSION'
    : error.error === 'RESULTADO_INCIERTO'
      ? 'RESULTADO_INCIERTO'
      : 'ERROR_GUARDADO'
}

function textoErrorRemoto(codigo: CodigoErrorRemoto): string {
  switch (codigo) {
    case 'CONFLICTO_VERSION':
      return 'Tu cartera cambió en otro dispositivo. Ya la actualizamos.'
    case 'NO_AUTORIZADO':
      return 'Tu sesión expiró. Vuelve a iniciar sesión para guardar cambios.'
    case 'DATOS_INVALIDOS':
      return 'No se pudo leer la cartera guardada en la nube.'
    case 'ERROR_RED':
      return 'Sin conexión con la nube. Revisa tu internet e inténtalo de nuevo.'
    default:
      return 'No se pudo sincronizar la cartera con la nube.'
  }
}

const MENSAJE_RESULTADO_INCIERTO =
  'No se pudo confirmar si la operación se guardó. Recarga la cartera antes de volver a operar.'

export function useCartera(
  opciones: OpcionesUseCartera = {},
): UseCarteraResultado {
  const {
    repositorio = null,
    usuarioId = null,
    versionSesion = 0,
    obtenerVersionSesion,
    remotoConfigurado = false,
  } = opciones
  const modoRemoto = repositorio !== null && usuarioId !== null

  const [estado, setEstado] = useState<EstadoCartera>(() =>
    remotoConfigurado ? crearEstadoCarteraInicial() : cargarCarteraUnificada(),
  )
  const [sesionCargada, setSesionCargada] = useState(-1)
  const [recargando, setRecargando] = useState(false)
  const [guardandoEstado, setGuardandoEstado] = useState({
    sesion: -1,
    cantidad: 0,
  })
  const [avisoSincronizacion, setAvisoSincronizacion] = useState<string | null>(
    null,
  )
  const [migracionPendiente, setMigracionPendiente] =
    useState<EstadoCartera | null>(null)
  const [resultadoIncierto, setResultadoIncierto] = useState(false)

  const estadoRef = useRef(estado)
  const registroRef = useRef<RegistroCarteraRemota | null>(null)
  const migracionPendienteRef = useRef<EstadoCartera | null>(null)
  const usuarioAnteriorRef = useRef<string | null>(usuarioId)
  const resultadoInciertoRef = useRef(false)
  const encolarRef = useRef<ReturnType<typeof crearColaAsincrona> | null>(null)

  const sesionActual = obtenerVersionSesion?.() ?? versionSesion
  const guardando =
    guardandoEstado.sesion === sesionActual && guardandoEstado.cantidad > 0
  const cargandoCartera =
    modoRemoto &&
    (sesionCargada !== sesionActual || recargando || resultadoIncierto)

  const sesionVigente = useCallback(
    (sesion: number) =>
      (obtenerVersionSesion?.() ?? versionSesion) === sesion,
    [obtenerVersionSesion, versionSesion],
  )

  const obtenerEncolar = useCallback(() => {
    if (encolarRef.current === null) {
      encolarRef.current = crearColaAsincrona()
    }
    return encolarRef.current
  }, [])

  const actualizarEstado = useCallback((siguiente: EstadoCartera) => {
    estadoRef.current = siguiente
    setEstado(siguiente)
  }, [])

  const actualizarRegistro = useCallback(
    (registro: RegistroCarteraRemota | null) => {
      registroRef.current = registro
      if (registro !== null) {
        actualizarEstado(registro.estado)
      }
    },
    [actualizarEstado],
  )

  const actualizarMigracion = useCallback((pendiente: EstadoCartera | null) => {
    migracionPendienteRef.current = pendiente
    setMigracionPendiente(pendiente)
  }, [])

  const actualizarResultadoIncierto = useCallback((incierto: boolean) => {
    resultadoInciertoRef.current = incierto
    setResultadoIncierto(incierto)
  }, [])

  const marcarResultadoIncierto = useCallback(
    (mensaje: string = MENSAJE_RESULTADO_INCIERTO) => {
      registroRef.current = null
      setSesionCargada(-1)
      actualizarResultadoIncierto(true)
      setAvisoSincronizacion(mensaje)
    },
    [actualizarResultadoIncierto],
  )

  const iniciarGuardado = useCallback((sesion: number) => {
    setGuardandoEstado((actual) => ({
      sesion,
      cantidad: actual.sesion === sesion ? actual.cantidad + 1 : 1,
    }))
  }, [])

  const finalizarGuardado = useCallback((sesion: number) => {
    setGuardandoEstado((actual) =>
      actual.sesion === sesion
        ? { sesion, cantidad: Math.max(0, actual.cantidad - 1) }
        : actual,
    )
  }, [])

  const limpiarSesion = useCallback(() => {
    registroRef.current = null
    actualizarMigracion(null)
    actualizarResultadoIncierto(false)
    setAvisoSincronizacion(null)
    setSesionCargada(-1)
    setRecargando(false)
    setGuardandoEstado({ sesion: sesionActual, cantidad: 0 })
    limpiarAlmacenLocalSesion()
    actualizarEstado(crearEstadoCarteraInicial())
  }, [
    actualizarEstado,
    actualizarMigracion,
    actualizarResultadoIncierto,
    sesionActual,
  ])

  const aplicarCargaDesdeNube = useCallback(
    async (
      repo: RepositorioCarteraRemota,
      uid: string,
      sesion: number,
      esVigente: () => boolean,
    ) => {
      const resultado = await repo.cargar(uid)

      if (!esVigente()) {
        return
      }

      if (!resultado.ok) {
        registroRef.current = null
        actualizarEstado(crearEstadoCarteraInicial())
        setAvisoSincronizacion(
          resultadoInciertoRef.current
            ? `${MENSAJE_RESULTADO_INCIERTO} No se pudo recargar la cartera.`
            : textoErrorRemoto(resultado.error),
        )
        setRecargando(false)
        return
      }

      actualizarResultadoIncierto(false)
      const local = cargarCarteraUnificada()
      const decision = resolverPrimerInicio(resultado.valor, local)

      if (decision.accion === 'usar-nube') {
        actualizarMigracion(null)
        setAvisoSincronizacion(null)
        actualizarRegistro(decision.registro)
        setSesionCargada(sesion)
        setRecargando(false)
        return
      }

      if (decision.accion === 'confirmar-migracion') {
        registroRef.current = null
        setAvisoSincronizacion(null)
        actualizarEstado(crearEstadoCarteraInicial())
        actualizarMigracion(decision.estadoLocal)
        setSesionCargada(sesion)
        setRecargando(false)
        return
      }

      const creado = await repo.crear(uid, crearEstadoCarteraInicial())

      if (!esVigente()) {
        return
      }

      if (creado.ok) {
        actualizarMigracion(null)
        setAvisoSincronizacion(null)
        actualizarRegistro(creado.valor)
        limpiarAlmacenLocalSesion()
        setSesionCargada(sesion)
        setRecargando(false)
        return
      }

      if (creado.error === 'YA_EXISTE') {
        const recarga = await repo.cargar(uid)
        if (!esVigente()) {
          return
        }
        if (recarga.ok && recarga.valor !== null) {
          actualizarMigracion(null)
          setAvisoSincronizacion(null)
          actualizarRegistro(recarga.valor)
          setSesionCargada(sesion)
        } else {
          setAvisoSincronizacion(
            recarga.ok
              ? 'No se encontró la cartera en la nube.'
              : textoErrorRemoto(recarga.error),
          )
        }
        setRecargando(false)
        return
      }

      setAvisoSincronizacion(textoErrorRemoto(creado.error))
      setRecargando(false)
    },
    [
      actualizarEstado,
      actualizarMigracion,
      actualizarRegistro,
      actualizarResultadoIncierto,
    ],
  )

  useEffect(() => {
    const anterior = usuarioAnteriorRef.current
    usuarioAnteriorRef.current = usuarioId

    if (remotoConfigurado && anterior !== null && usuarioId === null) {
      limpiarSesion()
    }
  }, [limpiarSesion, remotoConfigurado, usuarioId])

  useEffect(() => {
    if (!repositorio || !usuarioId) {
      return
    }

    let activo = true
    const sesion = obtenerVersionSesion?.() ?? versionSesion
    const encolar = obtenerEncolar()
    void Promise.resolve().then(() => {
      if (activo) {
        return encolar(() => {
          if (!activo || !sesionVigente(sesion)) {
            return Promise.resolve()
          }
          return aplicarCargaDesdeNube(
            repositorio,
            usuarioId,
            sesion,
            () => activo && sesionVigente(sesion),
          )
        })
      }
      return undefined
    })

    return () => {
      activo = false
    }
  }, [
    aplicarCargaDesdeNube,
    obtenerEncolar,
    obtenerVersionSesion,
    repositorio,
    sesionVigente,
    usuarioId,
    versionSesion,
  ])

  useEffect(() => {
    if (remotoConfigurado) {
      return
    }

    function alCambiarAlmacen(evento: StorageEvent): void {
      if (
        evento.key !== null &&
        evento.key !== CLAVE_ALMACEN_CARTERA_UNIFICADA &&
        evento.key !== CLAVE_ALMACEN_CARTERA
      ) {
        return
      }

      actualizarEstado(cargarCarteraUnificada())
    }

    window.addEventListener('storage', alCambiarAlmacen)

    return () => {
      window.removeEventListener('storage', alCambiarAlmacen)
    }
  }, [actualizarEstado, remotoConfigurado])

  const resolverMigracion = useCallback(
    async (estadoInicial: EstadoCartera): Promise<boolean> => {
      if (!repositorio || !usuarioId) {
        return false
      }

      const sesion = obtenerVersionSesion?.() ?? versionSesion
      if (resultadoInciertoRef.current || cargandoCartera) {
        return false
      }

      return obtenerEncolar()(async () => {
        if (!sesionVigente(sesion)) {
          return false
        }

        iniciarGuardado(sesion)
        try {
          const creado = await repositorio.crear(usuarioId, estadoInicial)

          if (!sesionVigente(sesion)) {
            return false
          }

          if (creado.ok) {
            actualizarRegistro(creado.valor)
            actualizarMigracion(null)
            limpiarAlmacenLocalSesion()
            setAvisoSincronizacion(null)
            return true
          }

          if (creado.error === 'YA_EXISTE') {
            const recarga = await repositorio.cargar(usuarioId)
            if (!sesionVigente(sesion)) {
              return false
            }
            if (recarga.ok && recarga.valor !== null) {
              actualizarRegistro(recarga.valor)
              actualizarMigracion(null)
              setAvisoSincronizacion(
                'Ya existía una cartera en la nube. Cargamos esa versión para no sobrescribirla.',
              )
              return false
            }
          }

          setAvisoSincronizacion(textoErrorRemoto(creado.error))
          return false
        } finally {
          finalizarGuardado(sesion)
        }
      })
    },
    [
      actualizarMigracion,
      actualizarRegistro,
      finalizarGuardado,
      iniciarGuardado,
      cargandoCartera,
      obtenerEncolar,
      obtenerVersionSesion,
      repositorio,
      sesionVigente,
      usuarioId,
      versionSesion,
    ],
  )

  const confirmarSubirLocal = useCallback(async (): Promise<boolean> => {
    const pendiente = migracionPendienteRef.current
    if (!pendiente) {
      return false
    }
    return resolverMigracion(pendiente)
  }, [resolverMigracion])

  const confirmarEmpezarNueva = useCallback(async (): Promise<boolean> => {
    return resolverMigracion(crearEstadoCarteraInicial())
  }, [resolverMigracion])

  const recargarCartera = useCallback(async (): Promise<void> => {
    if (!repositorio || !usuarioId) {
      return
    }
    const sesion = obtenerVersionSesion?.() ?? versionSesion
    setRecargando(true)
    if (!resultadoInciertoRef.current) {
      setAvisoSincronizacion(null)
    }
    actualizarMigracion(null)
    await obtenerEncolar()(() =>
      sesionVigente(sesion)
        ? aplicarCargaDesdeNube(
            repositorio,
            usuarioId,
            sesion,
            () => sesionVigente(sesion),
          )
        : Promise.resolve(),
    )
  }, [
    actualizarMigracion,
    aplicarCargaDesdeNube,
    obtenerEncolar,
    obtenerVersionSesion,
    repositorio,
    sesionVigente,
    usuarioId,
    versionSesion,
  ])

  const ejecutarAccion = useCallback(
    async <T, E>(
      mutar: (
        estadoVigente: EstadoCartera,
      ) =>
        | { ok: true; estado: EstadoCartera; valor: T }
        | { ok: false; error: E },
    ): Promise<ResultadoAccion<T, E>> => {
      if (remotoConfigurado && usuarioId === null) {
        return { ok: false, error: 'SIN_SESION' }
      }

      if (modoRemoto && repositorio && usuarioId) {
        if (resultadoInciertoRef.current) {
          return { ok: false, error: 'RESULTADO_INCIERTO' }
        }
        if (migracionPendienteRef.current !== null || cargandoCartera) {
          return { ok: false, error: 'CARGANDO_CARTERA' }
        }

        const sesion = obtenerVersionSesion?.() ?? versionSesion
        const encolar = obtenerEncolar()

        return encolar(async () => {
          if (!sesionVigente(sesion)) {
            return { ok: false, error: 'CARGANDO_CARTERA' }
          }
          const actual = registroRef.current

          if (!actual || actual.userId !== usuarioId) {
            return { ok: false, error: 'CARGANDO_CARTERA' }
          }

          iniciarGuardado(sesion)
          try {
            const resultado = await ejecutarOperacionRemota(
              repositorio,
              actual,
              mutar,
            )

            if (!sesionVigente(sesion)) {
              return { ok: false, error: 'CARGANDO_CARTERA' }
            }

            if (resultado.ok) {
              actualizarRegistro(resultado.registro)
              setAvisoSincronizacion(null)
              return { ok: true, valor: resultado.valor }
            }

            if (resultado.registroActual !== null) {
              actualizarRegistro(resultado.registroActual)
            } else if (resultado.error.origen === 'remoto') {
              registroRef.current = null
              setSesionCargada(-1)
              if (resultado.error.error === 'RESULTADO_INCIERTO') {
                marcarResultadoIncierto(
                  resultado.error.mensaje ?? MENSAJE_RESULTADO_INCIERTO,
                )
              }
            }

            if (resultado.error.origen === 'remoto') {
              if (resultado.error.error !== 'RESULTADO_INCIERTO') {
                setAvisoSincronizacion(textoErrorRemoto(resultado.error.error))
              }
            }

            return { ok: false, error: mapearErrorRemoto(resultado.error) }
          } finally {
            finalizarGuardado(sesion)
          }
        })
      }

      if (remotoConfigurado) {
        const resultado = mutar(estadoRef.current)
        if (!resultado.ok) {
          return resultado
        }
        actualizarEstado(resultado.estado)
        return { ok: true, valor: resultado.valor }
      }

      const resultado = ejecutarMutacionCartera(estadoRef.current, mutar)

      if (!resultado.ok) {
        return resultado
      }

      if (!resultado.guardado) {
        return { ok: false, error: 'ERROR_GUARDADO' }
      }

      actualizarEstado(resultado.estado)
      return { ok: true, valor: resultado.valor }
    },
    [
      actualizarEstado,
      actualizarRegistro,
      marcarResultadoIncierto,
      cargandoCartera,
      finalizarGuardado,
      iniciarGuardado,
      modoRemoto,
      obtenerVersionSesion,
      obtenerEncolar,
      remotoConfigurado,
      repositorio,
      sesionVigente,
      usuarioId,
      versionSesion,
    ],
  )

  const comprar = useCallback(
    (
      monto: number,
      precio: number,
      timestamp: number,
      simbolo: string = SIMBOLO,
    ): Promise<ResultadoAccion<ResultadoCompra, CodigoErrorCartera>> => {
      return ejecutarAccion((vigente) => {
        const compra = comprarActivo(
          vigente.cartera,
          simbolo,
          monto,
          precio,
          timestamp,
        )

        if (!compra.ok) {
          return compra
        }

        return {
          ok: true,
          estado: aplicarCompraSpot(vigente, compra.valor),
          valor: compra.valor,
        }
      })
    },
    [ejecutarAccion],
  )

  const vender = useCallback(
    (
      cantidad: number,
      precio: number,
      timestamp: number,
      simbolo: string = SIMBOLO,
    ): Promise<ResultadoAccion<ResultadoVenta, CodigoErrorCartera>> => {
      return ejecutarAccion((vigente) => {
        const venta = venderActivo(
          vigente.cartera,
          simbolo,
          cantidad,
          precio,
          timestamp,
        )

        if (!venta.ok) {
          return venta
        }

        return {
          ok: true,
          estado: aplicarVentaSpot(vigente, venta.valor),
          valor: venta.valor,
        }
      })
    },
    [ejecutarAccion],
  )

  const abrir = useCallback(
    (
      solicitud: SolicitudAperturaHook,
    ): Promise<
      ResultadoAccion<
        { posicion: Posicion; saldoRestante: number },
        CodigoErrorUnificada
      >
    > => {
      return ejecutarAccion((vigente) => {
        const apertura = abrirPosicionEnCartera(vigente, {
          ...solicitud,
          id: crearIdPosicion(solicitud.timestamp),
        })

        if (!apertura.ok) {
          return apertura
        }

        return {
          ok: true,
          estado: apertura.valor.estado,
          valor: {
            posicion: apertura.valor.posicion,
            saldoRestante: apertura.valor.saldoRestante,
          },
        }
      })
    },
    [ejecutarAccion],
  )

  const cerrar = useCallback(
    (
      posicionId: string,
      precio: number,
      timestamp: number,
    ): Promise<ResultadoAccion<EventoApalancado, CodigoErrorUnificada>> => {
      return ejecutarAccion((vigente) => {
        const cierre = cerrarPosicionEnCartera(
          vigente,
          posicionId,
          precio,
          timestamp,
        )

        if (!cierre.ok) {
          return cierre
        }

        return {
          ok: true,
          estado: cierre.valor.estado,
          valor: cierre.valor.evento,
        }
      })
    },
    [ejecutarAccion],
  )

  const cerrarParcial = useCallback(
    (
      posicionId: string,
      fraccion: number,
      precio: number,
      timestamp: number,
    ): Promise<ResultadoAccion<EventoApalancado, CodigoErrorUnificada>> => {
      return ejecutarAccion((vigente) => {
        const cierre = cierreParcialEnCartera(
          vigente,
          posicionId,
          fraccion,
          precio,
          timestamp,
        )

        if (!cierre.ok) {
          return cierre
        }

        return {
          ok: true,
          estado: cierre.valor.estado,
          valor: cierre.valor.evento,
        }
      })
    },
    [ejecutarAccion],
  )

  const liquidarPorMark = useCallback(
    async (
      simbolo: string,
      mark: PrecioEnVivo,
      ahora: number,
    ): Promise<ResultadoLiquidacionAccion> => {
      if (remotoConfigurado && usuarioId === null) {
        return { estado: 'pendiente', motivo: 'sin-sesion' }
      }

      if (modoRemoto && repositorio && usuarioId) {
        if (resultadoInciertoRef.current) {
          return { estado: 'error', error: 'RESULTADO_INCIERTO' }
        }
        if (migracionPendienteRef.current !== null || cargandoCartera) {
          return { estado: 'pendiente', motivo: 'cargando' }
        }

        const sesion = obtenerVersionSesion?.() ?? versionSesion
        const encolar = obtenerEncolar()

        return encolar(async () => {
          if (!sesionVigente(sesion)) {
            return { estado: 'pendiente', motivo: 'cargando' }
          }
          const actual = registroRef.current

          if (!actual || actual.userId !== usuarioId) {
            return { estado: 'pendiente', motivo: 'cargando' }
          }

          iniciarGuardado(sesion)
          try {
            const resultado = await ejecutarLiquidacionRemota(
              repositorio,
              actual,
              simbolo,
              mark,
              ahora,
            )

            if (!sesionVigente(sesion)) {
              return { estado: 'pendiente', motivo: 'cargando' }
            }

            if (resultado.resultadoIncierto) {
              marcarResultadoIncierto()
              return { estado: 'error', error: 'RESULTADO_INCIERTO' }
            }

            if (resultado.conflicto) {
              actualizarRegistro(resultado.registro)
              return { estado: 'conflicto' }
            }

            if (resultado.error === 'NO_AUTORIZADO') {
              return { estado: 'pendiente', motivo: 'sin-sesion' }
            }

            if (!resultado.guardado) {
              if (resultado.registro !== actual) {
                actualizarRegistro(resultado.registro)
              }
              return {
                estado: 'error',
                error: resultado.error ?? 'ERROR_GUARDADO',
              }
            }

            if (resultado.liquidadas.length > 0) {
              actualizarRegistro(resultado.registro)
            }

            return {
              estado: 'procesada',
              liquidadas: resultado.liquidadas,
            }
          } finally {
            finalizarGuardado(sesion)
          }
        })
      }

      if (remotoConfigurado) {
        return { estado: 'pendiente', motivo: 'cargando' }
      }

      const resultado = liquidarAutomaticamentePersistida(
        estadoRef.current,
        simbolo,
        mark,
        ahora,
      )

      if (!resultado.guardado) {
        return { estado: 'error', error: 'ERROR_GUARDADO' }
      }

      if (resultado.liquidadas.length > 0) {
        actualizarEstado(resultado.estado)
      }

      return {
        estado: 'procesada',
        liquidadas: resultado.liquidadas,
      }
    },
    [
      actualizarEstado,
      actualizarRegistro,
      cargandoCartera,
      finalizarGuardado,
      iniciarGuardado,
      marcarResultadoIncierto,
      modoRemoto,
      obtenerVersionSesion,
      obtenerEncolar,
      remotoConfigurado,
      repositorio,
      sesionVigente,
      usuarioId,
      versionSesion,
    ],
  )

  const persistirLiquidacionCatchUp = useCallback(
    async (
      liquidacion: OperacionLiquidacion,
    ): Promise<boolean> => {
      if (!modoRemoto || !repositorio || !usuarioId) {
        return false
      }

      const sesion = obtenerVersionSesion?.() ?? versionSesion
      return obtenerEncolar()(async () => {
        if (!sesionVigente(sesion)) {
          return false
        }

        let actual = registroRef.current
        if (!actual || actual.userId !== usuarioId) {
          return false
        }

        iniciarGuardado(sesion)
        try {
          for (let intento = 0; intento < 2; intento += 1) {
            const resultado = await ejecutarLiquidacionCatchUpRemota(
              repositorio,
              actual,
              liquidacion,
            )
            if (!sesionVigente(sesion)) {
              return false
            }
            if (resultado.guardado) {
              actualizarRegistro(resultado.registro)
              setAvisoSincronizacion(null)
              return true
            }
            if (!resultado.conflicto) {
              if (resultado.resultadoIncierto) {
                marcarResultadoIncierto()
              } else {
                actualizarRegistro(resultado.registro)
                setAvisoSincronizacion(textoErrorRemoto(resultado.error ?? 'ERROR_DESCONOCIDO'))
              }
              return false
            }
            actual = resultado.registro
            actualizarRegistro(actual)
          }

          setAvisoSincronizacion(textoErrorRemoto('CONFLICTO_VERSION'))
          return false
        } finally {
          finalizarGuardado(sesion)
        }
      })
    },
    [
      actualizarRegistro,
      finalizarGuardado,
      iniciarGuardado,
      marcarResultadoIncierto,
      modoRemoto,
      obtenerEncolar,
      obtenerVersionSesion,
      repositorio,
      sesionVigente,
      usuarioId,
      versionSesion,
    ],
  )

  const reiniciar = useCallback(async (): Promise<
    ResultadoAccion<void, CodigoErrorUnificada>
  > => {
    if (remotoConfigurado && usuarioId === null) {
      return { ok: false, error: 'SIN_SESION' }
    }

    if (modoRemoto) {
      return ejecutarAccion(() => ({
        ok: true,
        estado: crearEstadoCarteraInicial(),
        valor: undefined,
      }))
    }

    if (remotoConfigurado) {
      actualizarEstado(crearEstadoCarteraInicial())
      return { ok: true, valor: undefined }
    }

    const reiniciado = reiniciarAlmacenCartera()

    if (!reiniciado) {
      return { ok: false, error: 'ERROR_GUARDADO' }
    }

    actualizarEstado(crearEstadoCarteraInicial())
    return { ok: true, valor: undefined }
  }, [
    actualizarEstado,
    ejecutarAccion,
    modoRemoto,
    remotoConfigurado,
    usuarioId,
  ])

  const limpiarAvisoSincronizacion = useCallback(() => {
    if (!resultadoInciertoRef.current) {
      setAvisoSincronizacion(null)
    }
  }, [])

  return {
    estado,
    modoSincronizacion: modoRemoto ? 'remoto' : 'local',
    cargandoCartera,
    guardando,
    resultadoIncierto,
    avisoSincronizacion,
    migracionPendiente,
    limpiarAvisoSincronizacion,
    confirmarSubirLocal,
    confirmarEmpezarNueva,
    recargarCartera,
    limpiarSesion,
    comprar,
    vender,
    abrir,
    cerrar,
    cerrarParcial,
    liquidarPorMark,
    persistirLiquidacionCatchUp,
    reiniciar,
  }
}
