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
    if (calculo === null || fechaPrecioReferencia === null) return
    const resultado = await seguimiento.guardarEscenario(
      nombre,
      calculo.entrada,
      {
        fuente: 'binance_spot',
        actualizadoEn: new Date(fechaPrecioReferencia).toISOString(),
      },
    )
    if (resultado.ok) setNombre('')
  }

  return (
    <section className="seguimiento-card escenario-card" aria-labelledby="escenarios-cfd-titulo">
      <header className="seguimiento-card__header">
        <div>
          <p className="screen-kicker">{t('Simulación educativa')}</p>
          <h2 id="escenarios-cfd-titulo">{t('Escenarios hipotéticos CFD')}</h2>
          <p className="seguimiento-card__description">
            {t('Explora un resultado condicional con precios y costos que declaras; no es una predicción.')}
          </p>
        </div>
        <span className="seguimiento-badge seguimiento-badge--hipotetico">{t('Hipotético')}</span>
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

      <form className="seguimiento-form escenario-form" onSubmit={(evento) => void guardar(evento)}>
        <label>
          {t('Nombre del escenario')}
          <input value={nombre} maxLength={80} onChange={(evento) => setNombre(evento.currentTarget.value)} placeholder={t('Ejemplo: BTC a precio hipotético')} />
        </label>
        <label>
          {t('Activo de referencia')}
          <select value={simbolo} onChange={(evento) => setSimbolo(evento.currentTarget.value as typeof simbolo)}>
            {ACTIVOS.map((activo) => <option key={activo.simbolo} value={activo.simbolo}>{activo.codigo} · {activo.par}</option>)}
          </select>
        </label>
        <div className="escenario-side" role="group" aria-label={t('Dirección hipotética')}>
          <span>{t('Dirección')}</span>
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
        <label>
          {t('Precio de salida hipotético (USDT)')}
          <input inputMode="decimal" value={precioSalida} onChange={(evento) => setPrecioSalida(evento.currentTarget.value)} placeholder="0,00" />
        </label>
        <label>
          {t('Margen simulado (USDT)')}
          <input inputMode="decimal" value={margen} onChange={(evento) => setMargen(evento.currentTarget.value)} placeholder="0,00" />
        </label>
        <label>
          {t('Apalancamiento hipotético (1x a 100x)')}
          <input inputMode="decimal" value={apalancamiento} onChange={(evento) => setApalancamiento(evento.currentTarget.value)} />
        </label>
        <label>
          {t('Horizonte hipotético (horas)')}
          <input inputMode="numeric" value={horizonte} onChange={(evento) => setHorizonte(evento.currentTarget.value)} />
        </label>
        <fieldset className="escenario-costos">
          <legend>{t('Costos declarados del modelo (%)')}</legend>
          <label>
            {t('Comisión de apertura (%)')}
            <input inputMode="decimal" value={comisionAperturaPct} onChange={(evento) => setComisionAperturaPct(evento.currentTarget.value)} />
          </label>
          <label>
            {t('Comisión de cierre (%)')}
            <input inputMode="decimal" value={comisionCierrePct} onChange={(evento) => setComisionCierrePct(evento.currentTarget.value)} />
          </label>
          <label>
            {t('Financiación diaria (%)')}
            <input inputMode="decimal" value={financiacionDiariaPct} onChange={(evento) => setFinanciacionDiariaPct(evento.currentTarget.value)} />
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

        <button className="boton boton--primario" disabled={
          seguimiento.guardando ||
          auth.usuario === null ||
          seguimiento.error === 'ESQUEMA_NO_DISPONIBLE' ||
          calculo === null ||
          fechaPrecioReferencia === null ||
          nombre.trim() === ''
        }>
          {seguimiento.guardando ? t('Guardando…') : t('Guardar escenario hipotético')}
        </button>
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
