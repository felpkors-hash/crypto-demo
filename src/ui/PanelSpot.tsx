import { useEffect, useId, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { SIMBOLO, obtenerActivo } from '../data/activos'
import type { SimboloActivo } from '../data/activos'
import { obtenerBloqueoOperacion } from '../data/precios'
import type { PrecioEnVivo } from '../data/tipos'
import type { Operacion } from '../data/carteraSpot'
import type { EstadoCartera } from '../data/carteraUnificada'
import {
  convertirImporte,
  obtenerValorMaximoCompra,
  previsualizarCompra,
  previsualizarVenta,
  previsualizarVentaTodo,
} from '../data/operacionesCartera'
import type { UnidadImporte } from '../data/operacionesCartera'
import type {
  CodigoErrorAccion,
  UseCarteraResultado,
} from '../data/useCartera'
import type { CodigoErrorCartera } from '../engine'
import {
  formatearCantidadActivo,
  formatearFechaHora,
  formatearGanancia,
  formatearUsdt,
  formatearUsdtEntrada,
} from './formato'
import {
  mensajeErrorEntrada,
  parsearNumeroDecimal,
} from './entradaNumerica'
import {
  claseValor,
  esErrorPersistencia,
  mensajeErrorPersistencia,
  textoBloqueo,
} from './mensajes'
import { useIdioma } from './contextoIdioma'
import { traducir, traducirMensaje } from '../i18n'
import { ErrorCampo } from './ErrorFormulario'

type Props = {
  simbolo?: SimboloActivo
  accionInicial?: 'comprar' | 'vender'
  mostrarHistorial?: boolean
  guardando?: boolean
  cargandoCartera?: boolean
  estado: EstadoCartera
  spot: PrecioEnVivo
  ahora: number
  comprar: UseCarteraResultado['comprar']
  vender: UseCarteraResultado['vender']
}

type AnalisisEntrada = {
  vacio: boolean
  valor: number | null
  error: string | null
}

function analizarEntrada(texto: string): AnalisisEntrada {
  const resultado = parsearNumeroDecimal(texto)

  if (resultado.ok) {
    return { vacio: false, valor: resultado.valor, error: null }
  }

  if (resultado.error === 'VACIO') {
    return { vacio: true, valor: null, error: null }
  }

  return {
    vacio: false,
    valor: null,
    error: mensajeErrorEntrada(resultado.error),
  }
}

function mensajeErrorCartera(
  codigo: CodigoErrorAccion<CodigoErrorCartera>,
  unidad: UnidadImporte,
  activo: string,
): string {
  if (esErrorPersistencia(codigo)) {
    return mensajeErrorPersistencia(codigo)
  }

  switch (codigo) {
    case 'SALDO_INSUFICIENTE':
      return traducir('Saldo insuficiente para pagar el importe y la comisión.')
    case 'MONTO_INVALIDO':
      return unidad !== 'USDT'
        ? traducir('La cantidad en {activo} debe ser mayor que 0.', 'es', {
            activo,
          })
        : traducir('El monto en USDT debe ser mayor que 0.')
    case 'PRECIO_INVALIDO':
      return traducir('El precio spot no es válido.')
    case 'CANTIDAD_INVALIDA':
      return unidad === 'USDT'
        ? traducir('El importe en USDT debe ser mayor que 0.')
        : traducir('La cantidad en {activo} debe ser mayor que 0.', 'es', {
            activo,
          })
    case 'ACTIVO_INSUFICIENTE':
      return unidad === 'USDT'
        ? traducir(
            'El importe supera el valor de {activo} disponible.',
            'es',
            { activo },
          )
        : traducir(
            'No tienes suficiente {activo} para vender esa cantidad.',
            'es',
            { activo },
          )
  }
}

function formatearValorEntrada(
  valor: number,
  unidad: UnidadImporte,
  decimales: number,
): string {
  return unidad === 'USDT'
    ? formatearUsdtEntrada(valor)
    : formatearCantidadActivo(valor, decimales)
}

function SelectorUnidad({
  etiqueta,
  unidad,
  onCambiar,
  opciones,
}: {
  etiqueta: string
  unidad: UnidadImporte
  onCambiar: (unidad: UnidadImporte) => void
  opciones: readonly UnidadImporte[]
}) {
  return (
    <div className="selector-unidad" role="group" aria-label={etiqueta}>
      {opciones.map((opcion) => (
        <button
          key={opcion}
          type="button"
          className={`selector-unidad__boton${
            unidad === opcion ? ' selector-unidad__boton--activo' : ''
          }`}
          aria-pressed={unidad === opcion}
          onClick={() => onCambiar(opcion)}
        >
          {opcion}
        </button>
      ))}
    </div>
  )
}

function DetalleOperacion({ operacion }: { operacion: Operacion }) {
  const { t } = useIdioma()
  const esCompra = operacion.tipo === 'compra'
  const importe = esCompra ? operacion.totalPagado : operacion.importeNeto
  const activo = obtenerActivo(operacion.simbolo)
  const codigo = activo?.codigo ?? operacion.simbolo
  const decimales = activo?.decimalesCantidad ?? 8

  return (
    <li className="historial__item">
      <div className="historial__cabecera">
        <span className={`historial__tipo historial__tipo--${operacion.tipo}`}>
          {t(esCompra ? 'Compra' : 'Venta')}
        </span>
        <time
          className="historial__fecha"
          dateTime={new Date(operacion.timestamp).toISOString()}
        >
          {formatearFechaHora(operacion.timestamp)}
        </time>
      </div>

      <dl className="historial__detalles">
        <div>
          <dt>{t('Cantidad')}</dt>
          <dd>{formatearCantidadActivo(operacion.cantidad, decimales)} {codigo}</dd>
        </div>
        <div>
          <dt>{t('Precio')}</dt>
          <dd>{formatearUsdt(operacion.precio)} USDT</dd>
        </div>
        <div>
          <dt>{t('Comisión')}</dt>
          <dd>{formatearUsdt(operacion.comision)} USDT</dd>
        </div>
        <div>
          <dt>{t(esCompra ? 'Total pagado' : 'Recibido')}</dt>
          <dd>{formatearUsdt(importe)} USDT</dd>
        </div>
        {operacion.tipo === 'venta' && (
          <div>
            <dt>{t('Ganancia / pérdida realizada')}</dt>
            <dd className={claseValor(operacion.gananciaRealizada)}>
              {formatearGanancia(operacion.gananciaRealizada)} USDT
            </dd>
          </div>
        )}
      </dl>
    </li>
  )
}

export function PanelSpot({
  simbolo = SIMBOLO,
  accionInicial,
  mostrarHistorial = true,
  guardando = false,
  cargandoCartera = false,
  estado,
  spot,
  ahora,
  comprar,
  vender,
}: Props) {
  const idBase = useId()
  const compraRef = useRef<HTMLElement>(null)
  const ventaRef = useRef<HTMLElement>(null)
  const { idioma, t } = useIdioma()
  const { cartera, operaciones } = estado
  const catalogo = obtenerActivo(simbolo)
  const codigo = catalogo?.codigo ?? 'BTC'
  const decimales = catalogo?.decimalesCantidad ?? 8
  const unidades: readonly UnidadImporte[] = ['USDT', codigo]
  const [unidadCompra, setUnidadCompra] = useState<UnidadImporte>('USDT')
  const [montoCompra, setMontoCompra] = useState('')
  const [compraMaxima, setCompraMaxima] = useState(false)
  const [unidadVenta, setUnidadVenta] = useState<UnidadImporte>(codigo)
  const [cantidadVenta, setCantidadVenta] = useState('')
  const [venderTodo, setVenderTodo] = useState(false)
  const [errorCompra, setErrorCompra] = useState<string | null>(null)
  const [errorVenta, setErrorVenta] = useState<string | null>(null)

  useEffect(() => {
    if (!accionInicial) return
    const destino = accionInicial === 'vender' ? ventaRef.current : compraRef.current
    destino?.scrollIntoView?.({ block: 'center', behavior: 'smooth' })
    destino?.focus()
  }, [accionInicial])

  const activoBtc = cartera.activos.find(
    (activo) => activo.simbolo === simbolo,
  )

  const bloqueo = obtenerBloqueoOperacion(spot, ahora)

  const analisisCompra = analizarEntrada(montoCompra)
  const valorMaximoCompra = obtenerValorMaximoCompra(
    cartera.saldo,
    spot.precio,
    unidadCompra,
    simbolo,
  )
  const puedeUsarMaximoCompra = valorMaximoCompra > 0
  const valorCompra = compraMaxima
    ? valorMaximoCompra > 0
      ? valorMaximoCompra
      : null
    : analisisCompra.valor
  const errorEntradaCompra = compraMaxima ? null : analisisCompra.error
  const previewCompra =
    valorCompra !== null && spot.precio !== null
      ? previsualizarCompra(
          cartera,
          unidadCompra,
          valorCompra,
          spot.precio,
          ahora,
          simbolo,
        )
      : null
  const mensajeErrorCompra =
    errorEntradaCompra ??
    (previewCompra !== null && !previewCompra.ok
      ? mensajeErrorCartera(previewCompra.error, unidadCompra, codigo)
      : errorCompra)
  const ocupado = guardando || cargandoCartera
  const textoCompraMostrado = compraMaxima
    ? valorCompra !== null
      ? formatearValorEntrada(valorCompra, unidadCompra, decimales)
      : ''
    : montoCompra

  const analisisVenta = analizarEntrada(cantidadVenta)
  const previewVenta =
    spot.precio !== null
      ? venderTodo && activoBtc
        ? previsualizarVentaTodo(cartera, spot.precio, ahora, simbolo)
        : analisisVenta.valor !== null
          ? previsualizarVenta(
              cartera,
              unidadVenta,
              analisisVenta.valor,
              spot.precio,
              ahora,
              simbolo,
            )
          : null
      : null
  const errorEntradaVenta =
    venderTodo && activoBtc ? null : analisisVenta.error
  const mensajeErrorVenta =
    errorEntradaVenta ??
    (previewVenta !== null && !previewVenta.ok
      ? mensajeErrorCartera(previewVenta.error, unidadVenta, codigo)
      : errorVenta)
  const textoVentaMostrado =
    venderTodo && activoBtc
      ? unidadVenta !== 'USDT'
        ? formatearCantidadActivo(activoBtc.cantidad, decimales)
        : previewVenta?.ok === true
          ? formatearUsdtEntrada(previewVenta.valor.importeBruto)
          : ''
      : cantidadVenta

  const textoVacioCompra = compraMaxima
    ? spot.precio === null
      ? t('Esperando el precio spot para calcular la vista previa.')
      : valorCompra === null
        ? t('No hay saldo disponible para comprar.')
        : t('Revisa el importe para ver la vista previa.')
    : analisisCompra.vacio
      ? unidadCompra === 'USDT'
        ? t('Introduce un monto en USDT para ver la vista previa.')
        : t('Introduce una cantidad en {activo} para ver la vista previa.', {
            activo: codigo,
          })
      : spot.precio === null
        ? t('Esperando el precio spot para calcular la vista previa.')
        : t('Revisa el importe para ver la vista previa.')

  const textoVacioVenta =
    !venderTodo && analisisVenta.vacio
      ? activoBtc
        ? unidadVenta === 'USDT'
          ? t('Introduce un importe en USDT para ver la vista previa.')
          : t('Introduce una cantidad en {activo} para ver la vista previa.', {
              activo: codigo,
            })
        : t('No tienes {activo} para vender.', { activo: codigo })
      : spot.precio === null
        ? t('Esperando el precio spot para calcular la vista previa.')
        : venderTodo && activoBtc
          ? t('Revisa la vista previa para vender todo tu {activo}.', {
              activo: codigo,
            })
          : t('Revisa el importe para ver la vista previa.')

  const operacionesRecientes = [...operaciones].reverse()

  function cambiarUnidadCompra(nuevaUnidad: UnidadImporte): void {
    if (nuevaUnidad === unidadCompra) {
      return
    }

    setUnidadCompra(nuevaUnidad)
    setErrorCompra(null)

    if (compraMaxima) {
      return
    }

    if (analisisCompra.valor !== null && spot.precio !== null) {
      const convertido = convertirImporte(
        analisisCompra.valor,
        unidadCompra,
        nuevaUnidad,
        spot.precio,
      )
      setMontoCompra(
        convertido !== null
          ? formatearValorEntrada(convertido, nuevaUnidad, decimales)
          : '',
      )
    } else {
      setMontoCompra('')
    }
  }

  function cambiarUnidadVenta(nuevaUnidad: UnidadImporte): void {
    if (nuevaUnidad === unidadVenta) {
      return
    }

    setUnidadVenta(nuevaUnidad)
    setErrorVenta(null)

    if (venderTodo && activoBtc) {
      return
    }

    if (analisisVenta.valor !== null && spot.precio !== null) {
      const convertido = convertirImporte(
        analisisVenta.valor,
        unidadVenta,
        nuevaUnidad,
        spot.precio,
      )
      setCantidadVenta(
        convertido !== null
          ? formatearValorEntrada(convertido, nuevaUnidad, decimales)
          : '',
      )
    } else {
      setCantidadVenta('')
    }
  }

  async function confirmarCompra(evento: FormEvent<HTMLFormElement>): Promise<void> {
    evento.preventDefault()

    if (ocupado) {
      return
    }

    const timestamp = Date.now()
    const bloqueoActual = obtenerBloqueoOperacion(spot, timestamp)

    if (bloqueoActual !== null) {
      setErrorCompra(textoBloqueo(bloqueoActual, 'spot'))
      return
    }

    const precio = spot.precio

    if (precio === null) {
      setErrorCompra(textoBloqueo('sin-precio', 'spot'))
      return
    }

    const valor = compraMaxima
      ? obtenerValorMaximoCompra(cartera.saldo, precio, unidadCompra, simbolo)
      : analizarEntrada(montoCompra).valor

    if (valor === null || valor <= 0) {
      setErrorCompra(
        cartera.saldo <= 0 || (compraMaxima && valorMaximoCompra <= 0)
          ? t('No hay saldo disponible para comprar.')
          : mensajeErrorCompra ??
              t('Introduce un monto en USDT para ver la vista previa.'),
      )
      return
    }

    const previewActual = previsualizarCompra(
      cartera,
      unidadCompra,
      valor,
      precio,
      timestamp,
      simbolo,
    )

    if (!previewActual.ok) {
      setErrorCompra(
        mensajeErrorCartera(previewActual.error, unidadCompra, codigo),
      )
      return
    }

    try {
      const resultado = await comprar(
        previewActual.valor.monto,
        precio,
        timestamp,
        simbolo,
      )

      if (!resultado.ok) {
        setErrorCompra(
          mensajeErrorCartera(resultado.error, unidadCompra, codigo),
        )
        return
      }
    } catch {
      setErrorCompra(t('No se pudo completar la operación. Inténtalo de nuevo.'))
      return
    }

    setMontoCompra('')
    setCompraMaxima(false)
    setErrorCompra(null)
  }

  async function confirmarVenta(evento: FormEvent<HTMLFormElement>): Promise<void> {
    evento.preventDefault()

    if (ocupado) {
      return
    }

    const timestamp = Date.now()
    const bloqueoActual = obtenerBloqueoOperacion(spot, timestamp)

    if (bloqueoActual !== null) {
      setErrorVenta(textoBloqueo(bloqueoActual, 'spot'))
      return
    }

    const precio = spot.precio

    if (precio === null) {
      setErrorVenta(textoBloqueo('sin-precio', 'spot'))
      return
    }

    const valor =
      venderTodo && activoBtc
        ? null
        : analizarEntrada(cantidadVenta).valor
    const previewActual =
      venderTodo && activoBtc
        ? previsualizarVentaTodo(cartera, precio, timestamp, simbolo)
        : valor !== null
          ? previsualizarVenta(
              cartera,
              unidadVenta,
              valor,
              precio,
              timestamp,
              simbolo,
            )
          : null

    if (previewActual === null) {
      setErrorVenta(
        !activoBtc
          ? t('No tienes {activo} para vender.', { activo: codigo })
          : mensajeErrorVenta ??
              t('Introduce una cantidad en {activo} para ver la vista previa.', {
                activo: codigo,
              }),
      )
      return
    }

    if (!previewActual.ok) {
      setErrorVenta(
        mensajeErrorCartera(previewActual.error, unidadVenta, codigo),
      )
      return
    }

    try {
      const resultado = await vender(
        previewActual.valor.cantidad,
        precio,
        timestamp,
        simbolo,
      )

      if (!resultado.ok) {
        setErrorVenta(
          mensajeErrorCartera(resultado.error, unidadVenta, codigo),
        )
        return
      }
    } catch {
      setErrorVenta(t('No se pudo completar la operación. Inténtalo de nuevo.'))
      return
    }

    setCantidadVenta('')
    setVenderTodo(false)
    setErrorVenta(null)
  }

  return (
    <div className="panel-pestana">
      {bloqueo !== null && (
        <p className="cartera__aviso" role="status">
          {traducirMensaje(textoBloqueo(bloqueo, 'spot'), idioma)}
        </p>
      )}

      <div className="cartera__formularios">
        <section
          ref={compraRef}
          tabIndex={-1}
          className="operacion"
          aria-labelledby={`${idBase}-compra-titulo`}
        >
          <header className="operacion__cabecera">
            <h3 id={`${idBase}-compra-titulo`}>
              {t('Comprar {activo}', { activo: codigo })}
            </h3>
            <p>
              {t('Escribe en USDT o {activo} y revisa la conversión al precio spot.', {
                activo: codigo,
              })}
            </p>
          </header>

          <form className="operacion__formulario" noValidate onSubmit={(evento) => void confirmarCompra(evento)}>
            <div className="operacion__campo">
              <div className="operacion__campo-cabecera">
                <label htmlFor={`${idBase}-monto`}>
                  {unidadCompra === 'USDT'
                    ? t('Monto en USDT')
                    : t('Cantidad en {activo}', { activo: codigo })}
                  {!compraMaxima && <span className="campo-obligatorio" aria-hidden="true"> *</span>}
                </label>
                <SelectorUnidad
                  etiqueta={t('Unidad para comprar')}
                  unidad={unidadCompra}
                  onCambiar={cambiarUnidadCompra}
                  opciones={unidades}
                />
              </div>
              <div className="operacion__fila">
                <div
                  className="operacion__control"
                  data-invalido={
                    mensajeErrorCompra !== null ? 'true' : undefined
                  }
                >
                  <input
                    id={`${idBase}-monto`}
                    type="text"
                    inputMode="decimal"
                    autoComplete="off"
                    spellCheck={false}
                    required={!compraMaxima}
                    aria-required={!compraMaxima}
                    placeholder={
                      unidadCompra === 'USDT' ? '0,00' : `0,${'0'.repeat(decimales)}`
                    }
                    value={textoCompraMostrado}
                    aria-invalid={mensajeErrorCompra !== null}
                    aria-describedby={`${idBase}-monto-ayuda ${idBase}-monto-error`}
                    onChange={(evento) => {
                      setMontoCompra(evento.target.value)
                      setCompraMaxima(false)
                      setErrorCompra(null)
                    }}
                  />
                  <span className="operacion__sufijo">{unidadCompra}</span>
                </div>
                <button
                  type="button"
                  className="boton boton--secundario operacion__atajo"
                  aria-pressed={compraMaxima}
                  disabled={!puedeUsarMaximoCompra}
                  onClick={() => {
                    setCompraMaxima(true)
                    setMontoCompra('')
                    setErrorCompra(null)
                  }}
                >
                  {t('Máximo')}
                </button>
              </div>
              <p
                className="operacion__ayuda"
                id={`${idBase}-monto-ayuda`}
              >
                {t(
                  'Acepta coma o punto decimal: 0,01 o 0.01. Sin separadores de miles.',
                )}
              </p>
              <ErrorCampo
                id={`${idBase}-monto-error`}
                mensaje={mensajeErrorCompra === null
                  ? null
                  : traducirMensaje(mensajeErrorCompra, idioma)}
              />
            </div>

            <div className="vista-previa" aria-live="polite">
              {previewCompra?.ok === true ? (
                <dl className="vista-previa__lista">
                  <div>
                    <dt>{t('Precio spot')}</dt>
                    <dd>{formatearUsdt(previewCompra.valor.precio)} USDT</dd>
                  </div>
                  <div>
                    <dt>{t('Valor de compra')}</dt>
                    <dd>{formatearUsdt(previewCompra.valor.monto)} USDT</dd>
                  </div>
                  <div>
                    <dt>{t('Recibes')}</dt>
                    <dd>
                      {formatearCantidadActivo(previewCompra.valor.cantidad, decimales)} {codigo}
                    </dd>
                  </div>
                  <div>
                    <dt>{t('Comisión')}</dt>
                    <dd>{formatearUsdt(previewCompra.valor.comision)} USDT</dd>
                  </div>
                  <div className="vista-previa__destacado">
                    <dt>{t('Total a pagar')}</dt>
                    <dd>
                      {formatearUsdt(previewCompra.valor.totalPagado)} USDT
                    </dd>
                  </div>
                </dl>
              ) : (
                <p className="vista-previa__vacia">{textoVacioCompra}</p>
              )}
            </div>

            <button
              type="submit"
              className="boton boton--compra"
              disabled={ocupado}
            >
              {guardando ? t('Guardando…') : t('Confirmar compra')}
            </button>
            {errorCompra !== null && (
              <p className="formulario-error-general" role="alert" aria-live="assertive">
                {traducirMensaje(errorCompra, idioma)}
              </p>
            )}
          </form>
        </section>

        <section
          ref={ventaRef}
          tabIndex={-1}
          className="operacion"
          aria-labelledby={`${idBase}-venta-titulo`}
        >
          <header className="operacion__cabecera">
            <h3 id={`${idBase}-venta-titulo`}>
              {t('Vender {activo}', { activo: codigo })}
            </h3>
            <p>
              {t('Escribe en {activo} o USDT y revisa la conversión al precio spot.', {
                activo: codigo,
              })}
            </p>
          </header>

          <form className="operacion__formulario" noValidate onSubmit={(evento) => void confirmarVenta(evento)}>
            <div className="operacion__campo">
              <div className="operacion__campo-cabecera">
                <label htmlFor={`${idBase}-cantidad`}>
                  {unidadVenta !== 'USDT'
                    ? t('Cantidad en {activo}', { activo: codigo })
                    : t('Importe en USDT')}
                  {!venderTodo && <span className="campo-obligatorio" aria-hidden="true"> *</span>}
                </label>
                <SelectorUnidad
                  etiqueta={t('Unidad para vender')}
                  unidad={unidadVenta}
                  onCambiar={cambiarUnidadVenta}
                  opciones={unidades}
                />
              </div>
              <div className="operacion__fila">
                <div
                  className="operacion__control"
                  data-invalido={
                    mensajeErrorVenta !== null ? 'true' : undefined
                  }
                >
                  <input
                    id={`${idBase}-cantidad`}
                    type="text"
                    inputMode="decimal"
                    autoComplete="off"
                    spellCheck={false}
                    required={!venderTodo}
                    aria-required={!venderTodo}
                    placeholder={
                      unidadVenta !== 'USDT' ? `0,${'0'.repeat(decimales)}` : '0,00'
                    }
                    value={textoVentaMostrado}
                    aria-invalid={mensajeErrorVenta !== null}
                    aria-describedby={`${idBase}-cantidad-ayuda ${idBase}-cantidad-error`}
                    onChange={(evento) => {
                      setCantidadVenta(evento.target.value)
                      setVenderTodo(false)
                      setErrorVenta(null)
                    }}
                  />
                  <span className="operacion__sufijo">{unidadVenta}</span>
                </div>
                <button
                  type="button"
                  className="boton boton--secundario operacion__atajo"
                  aria-pressed={venderTodo}
                  disabled={!activoBtc}
                  onClick={() => {
                    setVenderTodo(true)
                    setCantidadVenta('')
                    setErrorVenta(null)
                  }}
                >
                  {t('Vender todo')}
                </button>
              </div>
              <p
                className="operacion__ayuda"
                id={`${idBase}-cantidad-ayuda`}
              >
                {t(
                  'Acepta coma o punto decimal: 0,01 o 0.01. Sin separadores de miles.',
                )}
              </p>
              <ErrorCampo
                id={`${idBase}-cantidad-error`}
                mensaje={mensajeErrorVenta === null
                  ? null
                  : traducirMensaje(mensajeErrorVenta, idioma)}
              />
            </div>

            <div className="vista-previa" aria-live="polite">
              {previewVenta?.ok === true ? (
                <dl className="vista-previa__lista">
                  <div>
                    <dt>{t('Precio spot')}</dt>
                    <dd>{formatearUsdt(previewVenta.valor.precio)} USDT</dd>
                  </div>
                  <div>
                    <dt>{t('{activo} vendidos', { activo: codigo })}</dt>
                    <dd>
                      {formatearCantidadActivo(previewVenta.valor.cantidad, decimales)} {codigo}
                    </dd>
                  </div>
                  <div>
                    <dt>{t('Valor de venta')}</dt>
                    <dd>
                      {formatearUsdt(previewVenta.valor.importeBruto)} USDT
                    </dd>
                  </div>
                  <div>
                    <dt>{t('Comisión')}</dt>
                    <dd>{formatearUsdt(previewVenta.valor.comision)} USDT</dd>
                  </div>
                  <div className="vista-previa__destacado">
                    <dt>{t('Recibes')}</dt>
                    <dd>
                      {formatearUsdt(previewVenta.valor.importeNeto)} USDT
                    </dd>
                  </div>
                  <div>
                    <dt>{t('Ganancia / pérdida realizada')}</dt>
                    <dd
                      className={claseValor(
                        previewVenta.valor.gananciaRealizada,
                      )}
                    >
                      {formatearGanancia(
                        previewVenta.valor.gananciaRealizada,
                      )}{' '}
                      USDT
                    </dd>
                  </div>
                </dl>
              ) : (
                <p className="vista-previa__vacia">{textoVacioVenta}</p>
              )}
            </div>

            <button
              type="submit"
              className="boton boton--venta"
              disabled={ocupado}
            >
              {guardando ? t('Guardando…') : t('Confirmar venta')}
            </button>
            {errorVenta !== null && (
              <p className="formulario-error-general" role="alert" aria-live="assertive">
                {traducirMensaje(errorVenta, idioma)}
              </p>
            )}
          </form>
        </section>
      </div>

      {mostrarHistorial && <section
        className="historial"
        aria-labelledby={`${idBase}-historial-titulo`}
      >
        <header className="historial__cabecera-seccion">
          <h3 id={`${idBase}-historial-titulo`}>
            {t('Historial de operaciones Spot')}
          </h3>
          <span className="historial__contador">
            {operaciones.length}{' '}
            {t(operaciones.length === 1 ? 'operación' : 'operaciones')}
          </span>
        </header>

        {operacionesRecientes.length === 0 ? (
          <p className="historial__vacio">{t('Aún no hay operaciones spot.')}</p>
        ) : (
          <ol className="historial__lista">
            {operacionesRecientes.map((operacion, indice) => (
              <DetalleOperacion
                key={`${operacion.timestamp}-${operacion.tipo}-${indice}`}
                operacion={operacion}
              />
            ))}
          </ol>
        )}
      </section>}
    </div>
  )
}
