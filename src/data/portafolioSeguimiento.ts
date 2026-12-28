import type { SupabaseClient } from '@supabase/supabase-js'
import { esSimboloActivo } from './activos'
import { obtenerPrecioVigente } from './precios'
import type { PreciosPorActivo } from './tipos'
import { proyectarEscenarioCfd } from '../engine/proyeccionCfd'
import type {
  CostosProyeccionCfd,
  EntradaProyeccionCfd,
  ProyeccionCfd,
} from '../engine/proyeccionCfd-tipos'

export const VERSION_MODELO_PROYECCION_CFD = 'cfd-educativo-v1'

export type ActivoSeguimiento = {
  id: string
  portafolioId: string
  simbolo: string
  cantidadDeclarada: number
  costoPromedioDeclarado: number | null
  monedaCosto: string | null
  fuenteReferencia: string
  fechaReferencia: string | null
}

export type PortafolioSeguimiento = {
  id: string
  nombre: string
  monedaBase: string
  version: number
  actualizadoEn: string
  activos: ActivoSeguimiento[]
}

export type EscenarioCfdGuardado = {
  id: string
  nombre: string
  entrada: EntradaProyeccionCfd
  fuentePrecioReferencia: string
  precioReferenciaActualizadoEn: string | null
  creadoEn: string
  proyeccion: ProyeccionCfd | null
}

export type DatosPortafolioSeguimiento = {
  portafolios: PortafolioSeguimiento[]
  escenarios: EscenarioCfdGuardado[]
}

export type ErrorDatosSeguimiento =
  | 'NO_AUTENTICADO'
  | 'NO_AUTORIZADO'
  | 'ESQUEMA_NO_DISPONIBLE'
  | 'DATOS_INVALIDOS'
  | 'ERROR_RED'
  | 'ERROR_DESCONOCIDO'

export type ResultadoDatosSeguimiento<T> =
  | { ok: true; valor: T }
  | { ok: false; error: ErrorDatosSeguimiento }

export type EntradaActivoSeguimiento = {
  portafolioId: string
  simbolo: string
  cantidadDeclarada: number
  costoPromedioDeclarado: number | null
  monedaCosto: string | null
}

export type ReferenciaPrecioEscenario = {
  fuente: string
  actualizadoEn: string
}

export type RepositorioPortafolioSeguimiento = {
  cargar: (userId: string) => Promise<ResultadoDatosSeguimiento<DatosPortafolioSeguimiento>>
  crearPortafolio: (
    userId: string,
    nombre: string,
    monedaBase?: string,
  ) => Promise<ResultadoDatosSeguimiento<PortafolioSeguimiento>>
  guardarActivo: (
    userId: string,
    entrada: EntradaActivoSeguimiento,
  ) => Promise<ResultadoDatosSeguimiento<ActivoSeguimiento>>
  eliminarActivo: (
    userId: string,
    activoId: string,
  ) => Promise<ResultadoDatosSeguimiento<void>>
  guardarEscenario: (
    userId: string,
    nombre: string,
    entrada: EntradaProyeccionCfd,
    referencia: ReferenciaPrecioEscenario,
  ) => Promise<ResultadoDatosSeguimiento<EscenarioCfdGuardado>>
  eliminarEscenario: (
    userId: string,
    escenarioId: string,
  ) => Promise<ResultadoDatosSeguimiento<void>>
}

type ErrorPostgrestMinimo = {
  code?: string
  message?: string
  status?: number
}

type Objeto = Record<string, unknown>

function esObjeto(valor: unknown): valor is Objeto {
  return typeof valor === 'object' && valor !== null && !Array.isArray(valor)
}

function texto(valor: unknown): string | null {
  return typeof valor === 'string' && valor.trim() !== '' ? valor : null
}

function numero(valor: unknown): number | null {
  if (
    typeof valor !== 'number' &&
    (typeof valor !== 'string' || valor.trim() === '')
  ) {
    return null
  }
  const resultado = typeof valor === 'number' ? valor : Number(valor)
  return Number.isFinite(resultado) ? resultado : null
}

function tienePrecisionDeBasePermitida(valor: number): boolean {
  const [mantisa, exponenteTexto] = valor.toString().toLowerCase().split('e')
  const decimalesMantisa = mantisa.includes('.')
    ? mantisa.length - mantisa.indexOf('.') - 1
    : 0
  const exponente = exponenteTexto === undefined ? 0 : Number(exponenteTexto)
  return Math.max(0, decimalesMantisa - exponente) <= 12
}

function esFechaIso(valor: unknown): valor is string {
  return typeof valor === 'string' && Number.isFinite(Date.parse(valor))
}

function errorDesdeSupabase(error: ErrorPostgrestMinimo): ErrorDatosSeguimiento {
  const codigo = error.code ?? ''
  const mensaje = (error.message ?? '').toLowerCase()

  if (
    codigo === '42501' ||
    codigo === 'PGRST301' ||
    error.status === 401 ||
    error.status === 403 ||
    mensaje.includes('permission denied') ||
    mensaje.includes('not authenticated')
  ) {
    return 'NO_AUTORIZADO'
  }

  if (
    codigo === '42P01' ||
    codigo === 'PGRST205' ||
    mensaje.includes('schema cache') ||
    mensaje.includes('does not exist')
  ) {
    return 'ESQUEMA_NO_DISPONIBLE'
  }

  if (
    error.status === 0 ||
    mensaje.includes('fetch') ||
    mensaje.includes('network') ||
    mensaje.includes('timeout')
  ) {
    return 'ERROR_RED'
  }

  return 'ERROR_DESCONOCIDO'
}

function filaPortafolio(valor: unknown): PortafolioSeguimiento | null {
  if (!esObjeto(valor)) return null
  const id = texto(valor.id)
  const nombre = texto(valor.nombre)
  const monedaBase = texto(valor.moneda_base)
  const actualizadoEn = texto(valor.actualizado_en)
  const version = numero(valor.version)

  if (
    id === null ||
    nombre === null ||
    monedaBase === null ||
    actualizadoEn === null ||
    version === null ||
    !Number.isInteger(version) ||
    version < 1
  ) {
    return null
  }

  return { id, nombre, monedaBase, actualizadoEn, version, activos: [] }
}

function filaActivo(valor: unknown): ActivoSeguimiento | null {
  if (!esObjeto(valor)) return null
  const id = texto(valor.id)
  const portafolioId = texto(valor.portafolio_id)
  const simbolo = texto(valor.simbolo)
  const cantidadDeclarada = numero(valor.cantidad_declarada)
  const costoCrudo = valor.costo_promedio_declarado
  const costoPromedioDeclarado = costoCrudo === null ? null : numero(costoCrudo)
  const monedaCruda = valor.moneda_costo
  const monedaCosto = monedaCruda === null ? null : texto(monedaCruda)
  const fuenteReferencia = texto(valor.fuente_referencia)
  const fechaCruda = valor.fecha_referencia
  const fechaReferencia = fechaCruda === null ? null : texto(fechaCruda)

  if (
    id === null ||
    portafolioId === null ||
    simbolo === null ||
    cantidadDeclarada === null ||
    cantidadDeclarada <= 0 ||
    costoPromedioDeclarado === null && costoCrudo !== null ||
    monedaCosto === null && monedaCruda !== null ||
    fuenteReferencia === null ||
    fechaReferencia !== null && !esFechaIso(fechaReferencia)
  ) {
    return null
  }

  return {
    id,
    portafolioId,
    simbolo,
    cantidadDeclarada,
    costoPromedioDeclarado,
    monedaCosto,
    fuenteReferencia,
    fechaReferencia,
  }
}

function filaEscenario(valor: unknown): EscenarioCfdGuardado | null {
  if (!esObjeto(valor) || !esObjeto(valor.parametros)) return null
  const id = texto(valor.id)
  const nombre = texto(valor.nombre)
  const simbolo = texto(valor.simbolo)
  const direccion = valor.lado
  const precioEntradaReferencia = numero(valor.precio_referencia)
  const margenSimulado = numero(valor.capital_simulado)
  const apalancamiento = numero(valor.apalancamiento)
  const horizonteHoras = numero(valor.horizonte_horas)
  const versionModelo = texto(valor.modelo_version)
  const creadoEn = texto(valor.creado_en)
  const parametros = valor.parametros
  const precioSalidaHipotetico = numero(parametros.precioSalidaHipotetico)
  const moneda = texto(parametros.moneda)
  const fuentePrecioReferencia = texto(parametros.fuentePrecioReferencia)
  const fechaCruda = parametros.precioReferenciaActualizadoEn
  const precioReferenciaActualizadoEn = fechaCruda === null ? null : texto(fechaCruda)

  if (
    id === null ||
    nombre === null ||
    simbolo === null ||
    (direccion !== 'long' && direccion !== 'short') ||
    precioEntradaReferencia === null ||
    margenSimulado === null ||
    apalancamiento === null ||
    horizonteHoras === null ||
    versionModelo === null ||
    creadoEn === null ||
    precioSalidaHipotetico === null ||
    moneda === null ||
    fuentePrecioReferencia === null ||
    precioReferenciaActualizadoEn !== null && !esFechaIso(precioReferenciaActualizadoEn) ||
    !esObjeto(parametros.costos)
  ) {
    return null
  }

  const costosCrudos = parametros.costos
  const tasaComisionApertura = numero(costosCrudos.tasaComisionApertura)
  const tasaComisionCierre = numero(costosCrudos.tasaComisionCierre)
  const tasaFinanciacionDiaria = numero(costosCrudos.tasaFinanciacionDiaria)
  if (
    tasaComisionApertura === null ||
    tasaComisionCierre === null ||
    tasaFinanciacionDiaria === null
  ) {
    return null
  }

  const costos: CostosProyeccionCfd = {
    tasaComisionApertura,
    tasaComisionCierre,
    tasaFinanciacionDiaria,
  }
  const entrada: EntradaProyeccionCfd = {
    simbolo,
    moneda,
    direccion,
    precioEntradaReferencia,
    precioSalidaHipotetico,
    margenSimulado,
    apalancamiento,
    horizonteHoras,
    costos,
    versionModelo,
  }
  if (versionModelo !== VERSION_MODELO_PROYECCION_CFD) {
    return {
      id,
      nombre,
      entrada,
      fuentePrecioReferencia,
      precioReferenciaActualizadoEn,
      creadoEn,
      proyeccion: null,
    }
  }

  const resultado = proyectarEscenarioCfd(entrada)

  if (!resultado.ok) return null

  return {
    id,
    nombre,
    entrada,
    fuentePrecioReferencia,
    precioReferenciaActualizadoEn,
    creadoEn,
    proyeccion: resultado.valor,
  }
}

function esLista(valor: unknown): valor is unknown[] {
  return Array.isArray(valor)
}

function esNombreValido(valor: string): boolean {
  return valor.trim().length >= 1 && valor.trim().length <= 80
}

function resultadoError<T>(error: ErrorDatosSeguimiento): ResultadoDatosSeguimiento<T> {
  return { ok: false, error }
}

export function crearRepositorioPortafolioSeguimiento(
  cliente: SupabaseClient,
  ahoraIso: () => string = () => new Date().toISOString(),
): RepositorioPortafolioSeguimiento {
  return {
    async cargar(userId) {
      if (userId.trim() === '') return resultadoError('NO_AUTENTICADO')

      const [respuestaPortafolios, respuestaActivos, respuestaEscenarios] =
        await Promise.all([
          cliente
            .from('portafolios_seguimiento')
            .select('id, nombre, moneda_base, version, actualizado_en')
            .eq('user_id', userId)
            .order('actualizado_en', { ascending: false }),
          cliente
            .from('activos_seguimiento')
            .select(
              'id, portafolio_id, simbolo, cantidad_declarada, costo_promedio_declarado, moneda_costo, fuente_referencia, fecha_referencia',
            )
            .eq('user_id', userId)
            .order('simbolo', { ascending: true }),
          cliente
            .from('escenarios_cfd')
            .select(
              'id, nombre, simbolo, lado, precio_referencia, capital_simulado, apalancamiento, horizonte_horas, parametros, modelo_version, creado_en',
            )
            .eq('user_id', userId)
            .order('creado_en', { ascending: false }),
        ])

      const errores = [
        respuestaPortafolios.error,
        respuestaActivos.error,
        respuestaEscenarios.error,
      ]
      const error = errores.find((item) => item !== null)
      if (error) return resultadoError(errorDesdeSupabase(error))

      if (
        !esLista(respuestaPortafolios.data) ||
        !esLista(respuestaActivos.data) ||
        !esLista(respuestaEscenarios.data)
      ) {
        return resultadoError('DATOS_INVALIDOS')
      }

      const portafolios = respuestaPortafolios.data.map(filaPortafolio)
      const activos = respuestaActivos.data.map(filaActivo)
      const escenarios = respuestaEscenarios.data.map(filaEscenario)
      if (
        portafolios.some((fila) => fila === null) ||
        activos.some((fila) => fila === null) ||
        escenarios.some((fila) => fila === null)
      ) {
        return resultadoError('DATOS_INVALIDOS')
      }

      const portafoliosValidos = portafolios.filter(
        (fila): fila is PortafolioSeguimiento => fila !== null,
      )
      const activosValidos = activos.filter(
        (fila): fila is ActivoSeguimiento => fila !== null,
      )
      const escenariosValidos = escenarios.filter(
        (fila): fila is EscenarioCfdGuardado => fila !== null,
      )
      const porId = new Map(portafoliosValidos.map((fila) => [fila.id, fila]))

      for (const activo of activosValidos) {
        const portafolio = porId.get(activo.portafolioId)
        if (!portafolio) return resultadoError('DATOS_INVALIDOS')
        portafolio.activos.push(activo)
      }

      return {
        ok: true,
        valor: { portafolios: portafoliosValidos, escenarios: escenariosValidos },
      }
    },

    async crearPortafolio(userId, nombre, monedaBase = 'USDT') {
      if (userId.trim() === '') return resultadoError('NO_AUTENTICADO')
      if (!esNombreValido(nombre)) return resultadoError('DATOS_INVALIDOS')

      const { data, error } = await cliente
        .from('portafolios_seguimiento')
        .insert({ nombre: nombre.trim(), moneda_base: monedaBase })
        .select('id, nombre, moneda_base, version, actualizado_en')
        .single()

      if (error) return resultadoError(errorDesdeSupabase(error))
      const portafolio = filaPortafolio(data)
      return portafolio
        ? { ok: true, valor: portafolio }
        : resultadoError('DATOS_INVALIDOS')
    },

    async guardarActivo(userId, entrada) {
      if (userId.trim() === '') return resultadoError('NO_AUTENTICADO')
      if (
        !entrada.portafolioId ||
        !/^[A-Z0-9][A-Z0-9._/-]{0,31}$/.test(entrada.simbolo) ||
        !Number.isFinite(entrada.cantidadDeclarada) ||
        entrada.cantidadDeclarada <= 0 ||
        entrada.cantidadDeclarada >= 1e18 ||
        !tienePrecisionDeBasePermitida(entrada.cantidadDeclarada) ||
        entrada.costoPromedioDeclarado !== null &&
          (!Number.isFinite(entrada.costoPromedioDeclarado) ||
            entrada.costoPromedioDeclarado < 0 ||
            entrada.costoPromedioDeclarado >= 1e18 ||
            !tienePrecisionDeBasePermitida(entrada.costoPromedioDeclarado)) ||
        (entrada.costoPromedioDeclarado === null) !== (entrada.monedaCosto === null)
      ) {
        return resultadoError('DATOS_INVALIDOS')
      }

      const fechaReferencia = ahoraIso()
      const { data, error } = await cliente
        .from('activos_seguimiento')
        .upsert(
          {
            portafolio_id: entrada.portafolioId,
            simbolo: entrada.simbolo,
            cantidad_declarada: entrada.cantidadDeclarada,
            costo_promedio_declarado: entrada.costoPromedioDeclarado,
            moneda_costo: entrada.monedaCosto,
            fuente_referencia: 'declarado_por_usuario',
            fecha_referencia: fechaReferencia,
            actualizado_en: fechaReferencia,
          },
          { onConflict: 'portafolio_id,simbolo' },
        )
        .select(
          'id, portafolio_id, simbolo, cantidad_declarada, costo_promedio_declarado, moneda_costo, fuente_referencia, fecha_referencia',
        )
        .single()

      if (error) return resultadoError(errorDesdeSupabase(error))
      const activo = filaActivo(data)
      return activo ? { ok: true, valor: activo } : resultadoError('DATOS_INVALIDOS')
    },

    async eliminarActivo(userId, activoId) {
      if (userId.trim() === '') return resultadoError('NO_AUTENTICADO')
      const { error } = await cliente
        .from('activos_seguimiento')
        .delete()
        .eq('id', activoId)
        .eq('user_id', userId)
      return error ? resultadoError(errorDesdeSupabase(error)) : { ok: true, valor: undefined }
    },

    async guardarEscenario(userId, nombre, entrada, referencia) {
      if (userId.trim() === '') return resultadoError('NO_AUTENTICADO')
      if (
        !esNombreValido(nombre) ||
        referencia.fuente.trim() === '' ||
        !esFechaIso(referencia.actualizadoEn)
      ) {
        return resultadoError('DATOS_INVALIDOS')
      }
      const calculo = proyectarEscenarioCfd(entrada)
      if (!calculo.ok) return resultadoError('DATOS_INVALIDOS')

      const { data, error } = await cliente
        .from('escenarios_cfd')
        .insert({
          nombre: nombre.trim(),
          simbolo: entrada.simbolo,
          lado: entrada.direccion,
          precio_referencia: entrada.precioEntradaReferencia,
          capital_simulado: entrada.margenSimulado,
          apalancamiento: entrada.apalancamiento,
          horizonte_horas: entrada.horizonteHoras,
          modelo_version: entrada.versionModelo,
          parametros: {
            moneda: entrada.moneda,
            precioSalidaHipotetico: entrada.precioSalidaHipotetico,
            costos: entrada.costos,
            fuentePrecioReferencia: referencia.fuente,
            precioReferenciaActualizadoEn: referencia.actualizadoEn,
          },
        })
        .select(
          'id, nombre, simbolo, lado, precio_referencia, capital_simulado, apalancamiento, horizonte_horas, parametros, modelo_version, creado_en',
        )
        .single()

      if (error) return resultadoError(errorDesdeSupabase(error))
      const escenario = filaEscenario(data)
      return escenario
        ? { ok: true, valor: escenario }
        : resultadoError('DATOS_INVALIDOS')
    },

    async eliminarEscenario(userId, escenarioId) {
      if (userId.trim() === '') return resultadoError('NO_AUTENTICADO')
      const { error } = await cliente
        .from('escenarios_cfd')
        .delete()
        .eq('id', escenarioId)
        .eq('user_id', userId)
      return error ? resultadoError(errorDesdeSupabase(error)) : { ok: true, valor: undefined }
    },
  }
}

export type FilaValoracionSeguimiento = {
  activo: ActivoSeguimiento
  precioVigente: number | null
  valorMercado: number | null
  gananciaNoRealizada: number | null
  actualizadoEn: number | null
  antiguedadMs: number | null
  fuenteCotizacion: 'binance-spot' | null
}

export type ValoracionPortafolioSeguimiento = {
  filas: FilaValoracionSeguimiento[]
  valorTotal: number | null
  cantidadSinCotizacion: number
}

export function valorarPortafolioSeguimiento(
  portafolio: PortafolioSeguimiento,
  preciosSpot: PreciosPorActivo,
  ahora: number,
): ValoracionPortafolioSeguimiento {
  const filas = portafolio.activos.map((activo): FilaValoracionSeguimiento => {
    const datoPrecio = esSimboloActivo(activo.simbolo)
      ? preciosSpot[activo.simbolo]
      : undefined
    const precioVigente =
      portafolio.monedaBase === 'USDT'
        ? obtenerPrecioVigente(datoPrecio, ahora)
        : null
    const valorCalculado =
      precioVigente === null ? null : precioVigente * activo.cantidadDeclarada
    const valorMercado =
      valorCalculado !== null && Number.isFinite(valorCalculado)
        ? valorCalculado
        : null
    const gananciaNoRealizada =
      valorMercado === null ||
      precioVigente === null ||
      activo.costoPromedioDeclarado === null ||
      activo.monedaCosto !== portafolio.monedaBase
        ? null
        : (precioVigente - activo.costoPromedioDeclarado) * activo.cantidadDeclarada

    return {
      activo,
      precioVigente,
      valorMercado,
      gananciaNoRealizada,
      actualizadoEn: datoPrecio?.actualizadoEn ?? null,
      antiguedadMs:
        datoPrecio?.actualizadoEn === null || datoPrecio?.actualizadoEn === undefined
          ? null
          : Math.max(0, ahora - datoPrecio.actualizadoEn),
      fuenteCotizacion:
        portafolio.monedaBase !== 'USDT' ||
        datoPrecio?.actualizadoEn === null ||
        datoPrecio === undefined
        ? null
        : 'binance-spot',
    }
  })
  const cantidadSinCotizacion = filas.filter(
    (fila) => fila.valorMercado === null,
  ).length

  return {
    filas,
    valorTotal:
      cantidadSinCotizacion > 0
        ? null
        : filas.reduce((total, fila) => total + (fila.valorMercado ?? 0), 0),
    cantidadSinCotizacion,
  }
}
