import { useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import { ACTIVOS } from '../data/activos'
import type { EstadoAuth } from '../data/useAuth'
import type { PreciosPorActivo } from '../data/tipos'
import { valorarPortafolioSeguimiento } from '../data/portafolioSeguimiento'
import type { EstadoPortafolioSeguimiento } from '../data/usePortafolioSeguimiento'
import {
  formatearNumeroEditable,
  parsearNumeroDecimal,
} from './entradaNumerica'
import {
  formatearFechaHora,
  formatearGanancia,
  formatearHora,
  formatearNumero,
  formatearUsdt,
} from './formato'
import { claseValor, claveErrorSeguimiento } from './mensajes'
import { useIdioma } from './contextoIdioma'
import './CarteraSeguimiento.css'

type Props = {
  auth: EstadoAuth
  spot: PreciosPorActivo
  ahora: number
  seguimiento: EstadoPortafolioSeguimiento
}

export function PanelCarteraSeguimiento({
  auth,
  spot,
  ahora,
  seguimiento,
}: Props) {
  const { t } = useIdioma()
  const [nombreCartera, setNombreCartera] = useState('')
  const [carteraSeleccionada, setCarteraSeleccionada] = useState('')
  const [simbolo, setSimbolo] = useState(ACTIVOS[0].simbolo)
  const [cantidad, setCantidad] = useState('')
  const [costoPromedio, setCostoPromedio] = useState('')
  const [activoEditando, setActivoEditando] = useState<string | null>(null)
  const [errorFormulario, setErrorFormulario] = useState<'cantidad' | 'costo' | null>(null)
  const portafolio =
    seguimiento.datos.portafolios.find(
      (item) => item.id === carteraSeleccionada,
    ) ?? seguimiento.datos.portafolios[0]
  const activoConMismoSimbolo = portafolio?.activos.find(
    (activo) => activo.simbolo === simbolo,
  )
  const valoracion = useMemo(
    () =>
      portafolio === undefined
        ? null
        : valorarPortafolioSeguimiento(portafolio, spot, ahora),
    [ahora, portafolio, spot],
  )

  const errorClave = claveErrorSeguimiento(seguimiento.error)
  const errorTexto = errorClave === null ? null : t(errorClave)

  async function crearPortafolio(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    const resultado = await seguimiento.crearPortafolio(nombreCartera)
    if (resultado.ok) {
      setCarteraSeleccionada(resultado.valor.id)
      setNombreCartera('')
    }
  }

  async function guardarActivo(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    if (!portafolio) return
    const cantidadParseada = parsearNumeroDecimal(cantidad)
    const costoParseado =
      costoPromedio.trim() === '' ? null : parsearNumeroDecimal(costoPromedio)
    if (
      !cantidadParseada.ok ||
      cantidadParseada.valor <= 0 ||
      (costoParseado !== null && !costoParseado.ok)
    ) {
      setErrorFormulario(
        !cantidadParseada.ok || cantidadParseada.valor <= 0
          ? 'cantidad'
          : 'costo',
      )
      return
    }

    setErrorFormulario(null)
    const resultado = await seguimiento.guardarActivo({
      portafolioId: portafolio.id,
      simbolo,
      cantidadDeclarada: cantidadParseada.valor,
      costoPromedioDeclarado:
        costoParseado === null ? null : costoParseado.valor,
      monedaCosto: costoParseado === null ? null : portafolio.monedaBase,
    })
    if (resultado.ok) {
      setCantidad('')
      setCostoPromedio('')
      setActivoEditando(null)
    }
  }

  function editarActivo(activo: NonNullable<typeof portafolio>['activos'][number]) {
    setActivoEditando(activo.id)
    setSimbolo(activo.simbolo as typeof simbolo)
    setCantidad(formatearNumeroEditable(activo.cantidadDeclarada))
    setCostoPromedio(
      activo.costoPromedioDeclarado === null
        ? ''
        : formatearNumeroEditable(activo.costoPromedioDeclarado),
    )
    setErrorFormulario(null)
  }

  return (
    <section className="seguimiento-card" aria-labelledby="seguimiento-titulo">
      <header className="seguimiento-card__header">
        <div>
          <p className="screen-kicker">{t('Cartera declarada')}</p>
          <h2 id="seguimiento-titulo">{t('Cartera de seguimiento')}</h2>
          <p className="seguimiento-card__description">
            {t('Cantidades y costos declarados por ti; esta vista no acredita titularidad ni custodia.')}
          </p>
        </div>
        <span className="seguimiento-badge">{t('Datos declarados')}</span>
      </header>

      {auth.cargando || seguimiento.cargando ? (
        <p className="seguimiento-status" role="status">{t('Cargando datos de seguimiento…')}</p>
      ) : auth.usuario === null ? (
        <p className="seguimiento-status" role="status">
          {auth.configurado
            ? t('Inicia sesión para guardar y cargar tu cartera de seguimiento.')
            : t('Configura Supabase e inicia sesión para sincronizar datos de seguimiento.')}
        </p>
      ) : errorTexto !== null ? (
        <div className="seguimiento-error" role="alert">
          <p>{errorTexto}</p>
          <button
            type="button"
            className="boton boton--secundario"
            disabled={seguimiento.cargando}
            onClick={() => void seguimiento.recargar()}
          >
            {t('Reintentar')}
          </button>
        </div>
      ) : portafolio === undefined ? (
        <form className="seguimiento-form seguimiento-form--crear" onSubmit={(evento) => void crearPortafolio(evento)}>
          <label>
            {t('Nombre de la cartera')}
            <input
              value={nombreCartera}
              maxLength={80}
              onChange={(evento) => setNombreCartera(evento.currentTarget.value)}
              placeholder={t('Ejemplo: cartera de seguimiento')}
            />
          </label>
          <button className="boton boton--primario" disabled={seguimiento.guardando || nombreCartera.trim() === ''}>
            {seguimiento.guardando ? t('Guardando…') : t('Crear cartera de seguimiento')}
          </button>
        </form>
      ) : (
        <>
          <div className="seguimiento-summary">
            <div>
              <span>{t('Cartera')}</span>
              <strong>{portafolio.nombre}</strong>
            </div>
            {seguimiento.datos.portafolios.length > 1 && (
              <label>
                {t('Seleccionar cartera')}
                <select
                  value={carteraSeleccionada || portafolio.id}
                  onChange={(evento) => setCarteraSeleccionada(evento.currentTarget.value)}
                >
                  {seguimiento.datos.portafolios.map((item) => (
                    <option key={item.id} value={item.id}>{item.nombre}</option>
                  ))}
                </select>
              </label>
            )}
            <div>
              <span>{t('Valor estimado')}</span>
              <strong>
                {valoracion?.valorTotal === null || valoracion === null
                  ? '—'
                  : `${formatearUsdt(valoracion.valorTotal)} ${portafolio.monedaBase}`}
              </strong>
            </div>
            {valoracion !== null && valoracion.cantidadSinCotizacion > 0 && (
              <p className="seguimiento-warning" role="status">
                {t('Faltan precios vigentes para {cantidad} activos; el total completo no se calcula.', {
                  cantidad: valoracion.cantidadSinCotizacion,
                })}
              </p>
            )}
          </div>

          <form className="seguimiento-form" onSubmit={(evento) => void guardarActivo(evento)}>
            <div className="seguimiento-form__heading">
              <h3>{t(activoEditando === null ? 'Añadir activo declarado' : 'Editar activo declarado')}</h3>
              <p>{t('Los cambios se guardan como información declarada por el usuario.')}</p>
            </div>
            <label>
              {t('Activo')}
              <select
                value={simbolo}
                onChange={(evento) => setSimbolo(evento.currentTarget.value as typeof simbolo)}
                disabled={activoEditando !== null}
              >
                {ACTIVOS.map((activo) => (
                  <option key={activo.simbolo} value={activo.simbolo}>{activo.codigo} · {activo.par}</option>
                ))}
              </select>
            </label>
            {activoEditando === null && activoConMismoSimbolo !== undefined && (
              <p className="seguimiento-warning seguimiento-form__heading" role="note">
                {t('Este activo ya está en la cartera; al guardar se actualizarán sus datos declarados.')}
              </p>
            )}
            <label>
              {t('Cantidad declarada')}
              <input
                inputMode="decimal"
                value={cantidad}
                onChange={(evento) => {
                  setCantidad(evento.currentTarget.value)
                  setErrorFormulario(null)
                }}
                placeholder="0,00"
              />
            </label>
            <label>
              {t('Costo promedio declarado (opcional)')}
              <input
                inputMode="decimal"
                value={costoPromedio}
                onChange={(evento) => {
                  setCostoPromedio(evento.currentTarget.value)
                  setErrorFormulario(null)
                }}
                placeholder={`0,00 ${portafolio.monedaBase}`}
              />
            </label>
            <div className="seguimiento-form__actions">
              <button className="boton boton--primario" disabled={seguimiento.guardando}>
                {seguimiento.guardando ? t('Guardando…') : t('Guardar activo declarado')}
              </button>
              {activoEditando !== null && (
                <button
                  type="button"
                  className="boton boton--secundario"
                  onClick={() => {
                    setActivoEditando(null)
                    setCantidad('')
                    setCostoPromedio('')
                  }}
                >
                  {t('Cancelar edición')}
                </button>
              )}
            </div>
            {errorFormulario !== null && (
              <p className="seguimiento-error seguimiento-form__heading" role="alert">
                {errorFormulario === 'cantidad'
                  ? t('La cantidad debe ser mayor que cero y tener hasta 12 decimales.')
                  : t('El costo declarado debe ser cero o mayor y tener hasta 12 decimales.')}
              </p>
            )}
          </form>

          {portafolio.activos.length === 0 ? (
            <p className="seguimiento-status">{t('Aún no declaraste activos en esta cartera.')}</p>
          ) : (
            <div className="seguimiento-assets" role="list" aria-label={t('Activos declarados')}>
              {valoracion?.filas.map((fila) => {
                const precioHora =
                  fila.actualizadoEn === null
                    ? null
                    : formatearHora(fila.actualizadoEn)
                const antiguedad =
                  fila.antiguedadMs === null
                    ? null
                    : Math.floor(fila.antiguedadMs / 1000)
                return (
                  <article className="seguimiento-asset" key={fila.activo.id} role="listitem">
                    <div className="seguimiento-asset__top">
                      <div>
                        <h3>{fila.activo.simbolo}</h3>
                        <p>{t('Declarado por el usuario')} · {fila.activo.fechaReferencia === null
                          ? t('Fecha de referencia no indicada')
                          : formatearFechaHora(Date.parse(fila.activo.fechaReferencia))}</p>
                      </div>
                      <div className="seguimiento-asset__actions">
                        <button type="button" className="boton boton--secundario" disabled={seguimiento.guardando} onClick={() => editarActivo(fila.activo)}>
                          {t('Editar')}
                        </button>
                        <button type="button" className="boton boton--secundario" disabled={seguimiento.guardando} onClick={() => void seguimiento.eliminarActivo(fila.activo.id)}>
                          {t('Eliminar')}
                        </button>
                      </div>
                    </div>
                    <dl>
                      <div><dt>{t('Cantidad declarada')}</dt><dd>{formatearNumero(fila.activo.cantidadDeclarada, 8)}</dd></div>
                      <div><dt>{t('Precio spot de referencia')}</dt><dd>{fila.precioVigente === null ? '—' : `${formatearUsdt(fila.precioVigente)} ${portafolio.monedaBase}`}</dd></div>
                      <div><dt>{t('Valor de mercado estimado')}</dt><dd>{fila.valorMercado === null ? '—' : `${formatearUsdt(fila.valorMercado)} ${portafolio.monedaBase}`}</dd></div>
                      <div><dt>{t('Costo promedio declarado')}</dt><dd>{fila.activo.costoPromedioDeclarado === null ? '—' : `${formatearUsdt(fila.activo.costoPromedioDeclarado)} ${fila.activo.monedaCosto}`}</dd></div>
                      <div><dt>{t('Variación hipotética no realizada')}</dt><dd className={fila.gananciaNoRealizada === null ? 'muted' : claseValor(fila.gananciaNoRealizada)}>{fila.gananciaNoRealizada === null ? '—' : `${formatearGanancia(fila.gananciaNoRealizada)} ${portafolio.monedaBase}`}</dd></div>
                    </dl>
                    <p className="seguimiento-quote">
                      {fila.fuenteCotizacion === null
                        ? t('Fuente: Binance Spot · sin cotización disponible')
                        : t('Fuente: Binance Spot · actualización {hora} · hace {segundos} s', {
                            hora: precioHora ?? '—',
                            segundos: antiguedad ?? 0,
                          })}
                    </p>
                  </article>
                )
              })}
            </div>
          )}
        </>
      )}
    </section>
  )
}
