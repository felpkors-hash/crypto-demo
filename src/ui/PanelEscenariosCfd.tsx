import { useState } from 'react'
import type { FormEvent } from 'react'
import { ACTIVOS } from '../data/activos'
import type { EstadoAuth } from '../data/useAuth'
import type { PreciosPorActivo } from '../data/tipos'
import { obtenerPrecioVigente } from '../data/precios'
import type { EntradaProyeccionCfd } from '../engine/proyeccionCfd-tipos'
import { proyectarEscenarioCfd } from '../engine/proyeccionCfd'
import {
  VERSION_MODELO_PROYECCION_CFD,
} from '../data/portafolioSeguimiento'
import type { EstadoPortafolioSeguimiento } from '../data/usePortafolioSeguimiento'
import { parsearNumeroDecimal, porcentajeATasaDecimal } from './entradaNumerica'
import { formatearFechaHora, formatearGanancia, formatearUsdt } from './formato'
import { claseValor, claveErrorSeguimiento } from './mensajes'
import { useIdioma } from './contextoIdioma'
import { ErrorCampo } from './ErrorFormulario'
import './CarteraSeguimiento.css'

type Props = {
  auth: EstadoAuth
  spot: PreciosPorActivo
  ahora: number
  seguimiento: EstadoPortafolioSeguimiento
}

function leerNumero(texto: string): number | null {
  const resultado = parsearNumeroDecimal(texto)
  return resultado.ok ? resultado.valor : null
}

function calcularBorrador(
  simbolo: string,
  direccion: 'long' | 'short',
  precioReferencia: number | null,
  precioSalidaHipotetico: number | null,
  margenSimulado: number | null,
  apalancamiento: number | null,
  horizonteHoras: number | null,
  tasaComisionApertura: number | null,
  tasaComisionCierre: number | null,
  tasaFinanciacionDiaria: number | null,
) {
  if (
    precioReferencia === null ||
    precioSalidaHipotetico === null ||
    margenSimulado === null ||
    apalancamiento === null ||
    horizonteHoras === null ||
    tasaComisionApertura === null ||
    tasaComisionCierre === null ||
    tasaFinanciacionDiaria === null
  ) {
    return null
  }
  const entrada: EntradaProyeccionCfd = {
    simbolo,
    moneda: 'USDT',
    direccion,
    precioEntradaReferencia: precioReferencia,
    precioSalidaHipotetico,
    margenSimulado,
    apalancamiento,
    horizonteHoras,
    costos: {
      tasaComisionApertura,
      tasaComisionCierre,
      tasaFinanciacionDiaria,
    },
    versionModelo: VERSION_MODELO_PROYECCION_CFD,
  }
  const resultado = proyectarEscenarioCfd(entrada)
  return resultado.ok ? { entrada, proyeccion: resultado.valor } : null
}

export function PanelEscenariosCfd({ auth, spot, ahora, seguimiento }: Props) {
  const { t } = useIdioma()
  const [nombre, setNombre] = useState('')
  const [simbolo, setSimbolo] = useState(ACTIVOS[0].simbolo)
  const [direccion, setDireccion] = useState<'long' | 'short'>('long')
  const [precioSalida, setPrecioSalida] = useState('')
  const [margen, setMargen] = useState('')
  const [apalancamiento, setApalancamiento] = useState('2')
  const [horizonte, setHorizonte] = useState('24')
  const [comisionAperturaPct, setComisionAperturaPct] = useState('0')
  const [comisionCierrePct, setComisionCierrePct] = useState('0')
  const [financiacionDiariaPct, setFinanciacionDiariaPct] = useState('0')
  const [erroresCampos, setErroresCampos] = useState<Record<string, string>>({})
  const [errorEnvio, setErrorEnvio] = useState<string | null>(null)
  const precioReferencia = obtenerPrecioVigente(spot[simbolo], ahora)
  const fechaPrecioReferencia = spot[simbolo].actualizadoEn
  const calculo = calcularBorrador(
    simbolo,
    direccion,
    precioReferencia,
    leerNumero(precioSalida),
    leerNumero(margen),
    leerNumero(apalancamiento),
    leerNumero(horizonte),
    porcentajeATasaDecimal(comisionAperturaPct),
    porcentajeATasaDecimal(comisionCierrePct),
    porcentajeATasaDecimal(financiacionDiariaPct),
  )
  const error = claveErrorSeguimiento(seguimiento.error)

  async function guardar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    const errores: Record<string, string> = {}
    const salida = leerNumero(precioSalida)
    const margenNumero = leerNumero(margen)
    const apalancamientoNumero = leerNumero(apalancamiento)
    const horizonteNumero = leerNumero(horizonte)
    const comisionApertura = porcentajeATasaDecimal(comisionAperturaPct)
    const comisionCierre = porcentajeATasaDecimal(comisionCierrePct)
    const financiacion = porcentajeATasaDecimal(financiacionDiariaPct)
    if (!nombre.trim()) errores.nombre = t('Este campo es obligatorio.')
    if (salida === null || salida <= 0) {
      errores.precioSalida = precioSalida.trim() === ''
        ? t('Este campo es obligatorio.')
        : t('Introduce un valor válido.')
    }
    if (margenNumero === null || margenNumero <= 0) {
      errores.margen = margen.trim() === ''
        ? t('Este campo es obligatorio.')
        : t('Introduce un valor válido.')
    }
    if (
      apalancamientoNumero === null ||
      apalancamientoNumero < 1 ||
      apalancamientoNumero > 100
    ) {
      errores.apalancamiento = t('Introduce un valor válido.')
    }
    if (horizonteNumero === null || horizonteNumero <= 0) {
      errores.horizonte = t('Introduce un valor válido.')
    }
    if (comisionApertura === null || comisionApertura < 0) {
      errores.comisionApertura = t('Introduce un valor válido.')
    }
    if (comisionCierre === null || comisionCierre < 0) {
      errores.comisionCierre = t('Introduce un valor válido.')
    }
    if (financiacion === null || financiacion < 0) {
      errores.financiacion = t('Introduce un valor válido.')
    }
    setErroresCampos(errores)
    if (Object.keys(errores).length > 0) {
      setErrorEnvio(t('Revisa los campos marcados e inténtalo de nuevo.'))
      return
    }
    if (precioReferencia === null || fechaPrecioReferencia === null) {
      setErrorEnvio(t('El precio de referencia no está disponible o está desactualizado.'))
      return
    }
    if (auth.usuario === null) {
      setErrorEnvio(t('Inicia sesión para guardar escenarios hipotéticos.'))
      return
    }
    if (calculo === null) {
      setErrorEnvio(t('Revisa los campos marcados e inténtalo de nuevo.'))
      return
    }
    setErrorEnvio(null)
    try {
      const resultado = await seguimiento.guardarEscenario(
        nombre,
        calculo.entrada,
        {
          fuente: 'binance_spot',
          actualizadoEn: new Date(fechaPrecioReferencia).toISOString(),
        },
      )
      if (resultado.ok) {
        setNombre('')
        setErrorEnvio(null)
      } else {
        const clave = claveErrorSeguimiento(resultado.error)
        setErrorEnvio(
          clave === null
            ? t('No se pudieron sincronizar los datos de seguimiento.')
            : t(clave),
        )
      }
    } catch {
      setErrorEnvio(t('No se pudieron sincronizar los datos de seguimiento.'))
    }
  }

  return (
    <section className="seguimiento-card escenario-card" aria-labelledby="escenarios-cfd-titulo">
      <header className="seguimiento-card__header">
        <div>
          <h2 id="escenarios-cfd-titulo">{t('Escenarios hipotéticos CFD')}</h2>
          <p className="seguimiento-card__description">
            {t('Explora un resultado condicional con precios y costos que declaras; no es una predicción.')}
          </p>
        </div>
      </header>

      {auth.cargando || seguimiento.cargando ? (
        <p className="seguimiento-status" role="status">{t('Cargando escenarios…')}</p>
      ) : auth.usuario === null ? (
        <p className="seguimiento-status" role="status">
          {auth.configurado
            ? t('Puedes preparar una proyección aquí; inicia sesión para guardar y cargar escenarios.')
            : t('Configura Supabase e inicia sesión para guardar escenarios hipotéticos.')}
        </p>
      ) : error !== null ? (
        <div className="seguimiento-error" role="alert">
          <p>{t(error)}</p>
          <button
            type="button"
            className="boton boton--secundario"
            disabled={seguimiento.cargando}
            onClick={() => void seguimiento.recargar()}
          >
            {t('Reintentar')}
          </button>
        </div>
      ) : null}

      <form className="seguimiento-form escenario-form" noValidate onSubmit={(evento) => void guardar(evento)}>
        <label>
          {t('Nombre del escenario')} <span className="campo-obligatorio" aria-hidden="true">*</span>
          <input value={nombre} maxLength={80} required aria-required="true" aria-invalid={Boolean(erroresCampos.nombre)} aria-describedby="escenario-nombre-error" onChange={(evento) => {
            setNombre(evento.currentTarget.value)
            setErroresCampos((actuales) => ({ ...actuales, nombre: '' }))
            setErrorEnvio(null)
          }} placeholder={t('Ejemplo: BTC a precio hipotético')} />
          <ErrorCampo id="escenario-nombre-error" mensaje={erroresCampos.nombre || null} />
        </label>
        <label>
          {t('Activo de referencia')} <span className="campo-obligatorio" aria-hidden="true">*</span>
          <select required aria-required="true" value={simbolo} onChange={(evento) => setSimbolo(evento.currentTarget.value as typeof simbolo)}>
            {ACTIVOS.map((activo) => <option key={activo.simbolo} value={activo.simbolo}>{activo.codigo} · {activo.par}</option>)}
          </select>
        </label>
        <div className="escenario-side" role="group" aria-label={t('Dirección hipotética')} aria-required="true">
          <span>{t('Dirección')} <span className="campo-obligatorio" aria-hidden="true">*</span></span>
          <button type="button" className={direccion === 'long' ? 'is-active' : ''} aria-pressed={direccion === 'long'} onClick={() => setDireccion('long')}>Long</button>
          <button type="button" className={direccion === 'short' ? 'is-active' : ''} aria-pressed={direccion === 'short'} onClick={() => setDireccion('short')}>Short</button>
        </div>
        <p className="escenario-reference">
          {precioReferencia === null
            ? t('Precio de referencia de Binance Spot no disponible o desactualizado.')
            : t('Referencia Binance Spot: {precio} USDT · actualizada {hora}', {
                precio: formatearUsdt(precioReferencia),
                hora: fechaPrecioReferencia === null ? '—' : formatearFechaHora(fechaPrecioReferencia),
              })}
        </p>
        {errorEnvio !== null && precioReferencia === null && (
          <ErrorCampo id="escenario-precio-error" mensaje={t('El precio de referencia no está disponible o está desactualizado.')} />
        )}
        <label>
          {t('Precio de salida hipotético (USDT)')} <span className="campo-obligatorio" aria-hidden="true">*</span>
          <input inputMode="decimal" required aria-required="true" aria-invalid={Boolean(erroresCampos.precioSalida)} aria-describedby="escenario-salida-error" value={precioSalida} onChange={(evento) => {
            setPrecioSalida(evento.currentTarget.value)
            setErroresCampos((actuales) => ({ ...actuales, precioSalida: '' }))
            setErrorEnvio(null)
          }} placeholder="0,00" />
          <ErrorCampo id="escenario-salida-error" mensaje={erroresCampos.precioSalida || null} />
        </label>
        <label>
          {t('Margen simulado (USDT)')} <span className="campo-obligatorio" aria-hidden="true">*</span>
          <input inputMode="decimal" required aria-required="true" aria-invalid={Boolean(erroresCampos.margen)} aria-describedby="escenario-margen-error" value={margen} onChange={(evento) => {
            setMargen(evento.currentTarget.value)
            setErroresCampos((actuales) => ({ ...actuales, margen: '' }))
            setErrorEnvio(null)
          }} placeholder="0,00" />
          <ErrorCampo id="escenario-margen-error" mensaje={erroresCampos.margen || null} />
        </label>
        <label>
          {t('Apalancamiento hipotético (1x a 100x)')} <span className="campo-obligatorio" aria-hidden="true">*</span>
          <input inputMode="decimal" required aria-required="true" aria-invalid={Boolean(erroresCampos.apalancamiento)} aria-describedby="escenario-apalancamiento-error" value={apalancamiento} onChange={(evento) => {
            setApalancamiento(evento.currentTarget.value)
            setErroresCampos((actuales) => ({ ...actuales, apalancamiento: '' }))
            setErrorEnvio(null)
          }} />
          <ErrorCampo id="escenario-apalancamiento-error" mensaje={erroresCampos.apalancamiento || null} />
        </label>
        <label>
          {t('Horizonte hipotético (horas)')} <span className="campo-obligatorio" aria-hidden="true">*</span>
          <input inputMode="numeric" required aria-required="true" aria-invalid={Boolean(erroresCampos.horizonte)} aria-describedby="escenario-horizonte-error" value={horizonte} onChange={(evento) => {
            setHorizonte(evento.currentTarget.value)
            setErroresCampos((actuales) => ({ ...actuales, horizonte: '' }))
            setErrorEnvio(null)
          }} />
          <ErrorCampo id="escenario-horizonte-error" mensaje={erroresCampos.horizonte || null} />
        </label>
        <fieldset className="escenario-costos">
          <legend>{t('Costos declarados del modelo (%)')} <span className="campo-obligatorio" aria-hidden="true">*</span></legend>
          <label>
            {t('Comisión de apertura (%)')} <span className="campo-obligatorio" aria-hidden="true">*</span>
            <input inputMode="decimal" required aria-required="true" aria-invalid={Boolean(erroresCampos.comisionApertura)} aria-describedby="escenario-comision-apertura-error" value={comisionAperturaPct} onChange={(evento) => {
              setComisionAperturaPct(evento.currentTarget.value)
              setErroresCampos((actuales) => ({ ...actuales, comisionApertura: '' }))
              setErrorEnvio(null)
            }} />
            <ErrorCampo id="escenario-comision-apertura-error" mensaje={erroresCampos.comisionApertura || null} />
          </label>
          <label>
            {t('Comisión de cierre (%)')} <span className="campo-obligatorio" aria-hidden="true">*</span>
            <input inputMode="decimal" required aria-required="true" aria-invalid={Boolean(erroresCampos.comisionCierre)} aria-describedby="escenario-comision-cierre-error" value={comisionCierrePct} onChange={(evento) => {
              setComisionCierrePct(evento.currentTarget.value)
              setErroresCampos((actuales) => ({ ...actuales, comisionCierre: '' }))
              setErrorEnvio(null)
            }} />
            <ErrorCampo id="escenario-comision-cierre-error" mensaje={erroresCampos.comisionCierre || null} />
          </label>
          <label>
            {t('Financiación diaria (%)')} <span className="campo-obligatorio" aria-hidden="true">*</span>
            <input inputMode="decimal" required aria-required="true" aria-invalid={Boolean(erroresCampos.financiacion)} aria-describedby="escenario-financiacion-error" value={financiacionDiariaPct} onChange={(evento) => {
              setFinanciacionDiariaPct(evento.currentTarget.value)
              setErroresCampos((actuales) => ({ ...actuales, financiacion: '' }))
              setErrorEnvio(null)
            }} />
            <ErrorCampo id="escenario-financiacion-error" mensaje={erroresCampos.financiacion || null} />
          </label>
          <p>{t('Estos porcentajes son supuestos de esta simulación, no tarifas de un proveedor.')}</p>
        </fieldset>

        {calculo === null ? (
          <p className="seguimiento-status" role="status">{t('Completa valores válidos y espera una cotización vigente para ver el escenario.')}</p>
        ) : (
          <div className="escenario-result" aria-live="polite">
            <div className="escenario-result__header">
              <h3>{t('Resultado hipotético')}</h3>
              <span className="seguimiento-badge seguimiento-badge--hipotetico">{t('No es una predicción')}</span>
            </div>
            <dl>
              <div><dt>{t('Exposición teórica')}</dt><dd>{formatearUsdt(calculo.proyeccion.exposicion.notionalApertura)} USDT</dd></div>
              <div><dt>{t('PnL bruto condicional')}</dt><dd>{formatearGanancia(calculo.proyeccion.pnlBruto)} USDT</dd></div>
              <div><dt>{t('Costos declarados')}</dt><dd>{formatearUsdt(calculo.proyeccion.costos.total)} USDT</dd></div>
              <div><dt>{t('PnL neto hipotético')}</dt><dd className={claseValor(calculo.proyeccion.pnlNeto)}>{formatearGanancia(calculo.proyeccion.pnlNeto)} USDT</dd></div>
              <div><dt>{t('Capital final hipotético')}</dt><dd>{formatearUsdt(calculo.proyeccion.capitalFinalHipotetico)} USDT</dd></div>
              <div><dt>{t('Retorno hipotético sobre margen')}</dt><dd>{formatearGanancia(calculo.proyeccion.retornoSobreMargen * 100)} %</dd></div>
            </dl>
            <p>{t('Cálculo lineal con tus entradas; no incorpora liquidación ni costos distintos de los mostrados.')}</p>
          </div>
        )}

        <button className="boton boton--primario" disabled={seguimiento.guardando}>
          {t('Guardar')}
        </button>
        {errorEnvio !== null && (
          <p className="formulario-error-general" role="alert" aria-live="assertive">
            {errorEnvio}
          </p>
        )}
      </form>

      <section className="escenarios-guardados" aria-labelledby="escenarios-guardados-titulo">
        <header>
          <h3 id="escenarios-guardados-titulo">{t('Escenarios guardados')}</h3>
          <span className="seguimiento-badge seguimiento-badge--hipotetico">{t('Entradas guardadas; resultados recalculados')}</span>
        </header>
        {seguimiento.datos.escenarios.length === 0 ? (
          <p className="seguimiento-status">{t('Todavía no guardaste escenarios.')}</p>
        ) : (
          <ul>
            {seguimiento.datos.escenarios.map((escenario) => (
              <li key={escenario.id}>
                <div className="escenarios-guardados__heading">
                  <div>
                    <strong>{escenario.nombre}</strong>
                    <span>{escenario.entrada.simbolo} · {escenario.entrada.direccion === 'long' ? 'Long' : 'Short'} · {escenario.entrada.versionModelo}</span>
                  </div>
                  <button type="button" className="boton boton--secundario" disabled={seguimiento.guardando} onClick={() => void seguimiento.eliminarEscenario(escenario.id)}>{t('Eliminar')}</button>
                </div>
                <p>{t('Referencia guardada: {precio} {moneda} · fuente {fuente} · hora {hora}', {
                  precio: formatearUsdt(escenario.entrada.precioEntradaReferencia),
                  moneda: escenario.entrada.moneda,
                  fuente:
                    escenario.fuentePrecioReferencia === 'binance_spot'
                      ? t('Binance Spot')
                      : escenario.fuentePrecioReferencia,
                  hora: escenario.precioReferenciaActualizadoEn === null
                    ? '—'
                    : formatearFechaHora(Date.parse(escenario.precioReferenciaActualizadoEn)),
                })}</p>
                {escenario.proyeccion === null ? (
                  <p className="seguimiento-warning">{t('No hay una versión compatible del modelo para recalcular este escenario.')}</p>
                ) : (
                  <p className={claseValor(escenario.proyeccion.pnlNeto)}>
                    {t('PnL neto hipotético')}: {formatearGanancia(escenario.proyeccion.pnlNeto)} {escenario.entrada.moneda}
                  </p>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
    </section>
  )
}
