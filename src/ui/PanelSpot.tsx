import { useId, useState } from 'react'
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

type Props = {
  simbolo?: SimboloActivo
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
      return 'Saldo insuficiente para pagar el importe y la comisión.'
    case 'MONTO_INVALIDO':
      return unidad !== 'USDT'
        ? `La cantidad en ${activo} debe ser mayor que 0.`
        : 'El monto en USDT debe ser mayor que 0.'
    case 'PRECIO_INVALIDO':
      return 'El precio spot no es válido.'
    case 'CANTIDAD_INVALIDA':
      return unidad === 'USDT'
        ? 'El importe en USDT debe ser mayor que 0.'
        : `La cantidad en ${activo} debe ser mayor que 0.`
    case 'ACTIVO_INSUFICIENTE':
      return unidad === 'USDT'
        ? `El importe supera el valor de ${activo} disponible.`
        : `No tienes suficiente ${activo} para vender esa cantidad.`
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
  const esCompra = operacion.tipo === 'compra'
  const importe = esCompra ? operacion.totalPagado : operacion.importeNeto
  const activo = obtenerActivo(operacion.simbolo)
  const codigo = activo?.codigo ?? operacion.simbolo
  const decimales = activo?.decimalesCantidad ?? 8

  return (
    <li className="historial__item">
      <div className="historial__cabecera">
        <span className={`historial__tipo historial__tipo--${operacion.tipo}`}>
          {esCompra ? 'Compra' : 'Venta'}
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
          <dt>Cantidad</dt>
          <dd>{formatearCantidadActivo(operacion.cantidad, decimales)} {codigo}</dd>
        </div>
        <div>
          <dt>Precio</dt>
          <dd>{formatearUsdt(operacion.precio)} USDT</dd>
        </div>
        <div>
          <dt>Comisión</dt>
          <dd>{formatearUsdt(operacion.comision)} USDT</dd>
        </div>
        <div>
          <dt>{esCompra ? 'Total pagado' : 'Recibido'}</dt>
          <dd>{formatearUsdt(importe)} USDT</dd>
        </div>
        {operacion.tipo === 'venta' && (
          <div>
            <dt>Ganancia / pérdida realizada</dt>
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
  const puedeConfirmarCompra =
    !ocupado && bloqueo === null && previewCompra !== null && previewCompra.ok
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
  const puedeConfirmarVenta =
    !ocupado && bloqueo === null && previewVenta !== null && previewVenta.ok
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
      ? 'Esperando el precio spot para calcular la vista previa.'
      : valorCompra === null
        ? 'No hay saldo disponible para comprar.'
        : 'Revisa el importe para ver la vista previa.'
    : analisisCompra.vacio
      ? unidadCompra === 'USDT'
        ? 'Introduce un monto en USDT para ver la vista previa.'
        : `Introduce una cantidad en ${codigo} para ver la vista previa.`
      : spot.precio === null
        ? 'Esperando el precio spot para calcular la vista previa.'
        : 'Revisa el importe para ver la vista previa.'

  const textoVacioVenta =
    !venderTodo && analisisVenta.vacio
      ? activoBtc
        ? unidadVenta === 'USDT'
          ? 'Introduce un importe en USDT para ver la vista previa.'
          : `Introduce una cantidad en ${codigo} para ver la vista previa.`
        : `No tienes ${codigo} para vender.`
      : spot.precio === null
        ? 'Esperando el precio spot para calcular la vista previa.'
        : venderTodo && activoBtc
          ? `Revisa la vista previa para vender todo tu ${codigo}.`
          : 'Revisa el importe para ver la vista previa.'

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

    if (!puedeConfirmarCompra) {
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
      return
    }

    const valor = compraMaxima
      ? obtenerValorMaximoCompra(cartera.saldo, precio, unidadCompra, simbolo)
      : analizarEntrada(montoCompra).valor

    if (valor === null || valor <= 0) {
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
      setErrorCompra(mensajeErrorCartera(previewActual.error, unidadCompra, codigo))
      return
    }

    const resultado = await comprar(
      previewActual.valor.monto,
      precio,
      timestamp,
      simbolo,
    )

    if (!resultado.ok) {
      setErrorCompra(mensajeErrorCartera(resultado.error, unidadCompra, codigo))
      return
    }

    setMontoCompra('')
    setCompraMaxima(false)
    setErrorCompra(null)
  }

  async function confirmarVenta(evento: FormEvent<HTMLFormElement>): Promise<void> {
    evento.preventDefault()

    if (!puedeConfirmarVenta) {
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
      return
    }

    const valor =
      venderTodo && activoBtc ? null : analizarEntrada(cantidadVenta).valor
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
      return
    }

    if (!previewActual.ok) {
      setErrorVenta(mensajeErrorCartera(previewActual.error, unidadVenta, codigo))
      return
    }

    const resultado = await vender(
      previewActual.valor.cantidad,
      precio,
      timestamp,
      simbolo,
    )

    if (!resultado.ok) {
      setErrorVenta(mensajeErrorCartera(resultado.error, unidadVenta, codigo))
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
          {textoBloqueo(bloqueo, 'spot')}
        </p>
      )}

      <div className="cartera__formularios">
        <section
          className="operacion"
          aria-labelledby={`${idBase}-compra-titulo`}
        >
          <header className="operacion__cabecera">
            <h3 id={`${idBase}-compra-titulo`}>Comprar {codigo}</h3>
            <p>
              Escribe en USDT o {codigo} y revisa la conversión al precio spot.
            </p>
          </header>

          <form className="operacion__formulario" onSubmit={(evento) => void confirmarCompra(evento)}>
            <div className="operacion__campo">
              <div className="operacion__campo-cabecera">
                <label htmlFor={`${idBase}-monto`}>
                  {unidadCompra === 'USDT'
                    ? 'Monto en USDT'
                    : `Cantidad en ${codigo}`}
                </label>
                <SelectorUnidad
                  etiqueta="Unidad para comprar"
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
                    placeholder={
                      unidadCompra === 'USDT' ? '0,00' : `0,${'0'.repeat(decimales)}`
                    }
                    value={textoCompraMostrado}
                    aria-invalid={mensajeErrorCompra !== null}
                    aria-describedby={`${idBase}-monto-ayuda`}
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
                  Máximo
                </button>
              </div>
              <p
                className="operacion__ayuda"
                id={`${idBase}-monto-ayuda`}
              >
                Acepta coma o punto decimal: 0,01 o 0.01. Sin separadores de
                miles.
              </p>
            </div>

            {mensajeErrorCompra !== null && (
              <p className="operacion__error" role="alert">
                {mensajeErrorCompra}
              </p>
            )}

            <div className="vista-previa" aria-live="polite">
              {previewCompra?.ok === true ? (
                <dl className="vista-previa__lista">
                  <div>
                    <dt>Precio spot</dt>
                    <dd>{formatearUsdt(previewCompra.valor.precio)} USDT</dd>
                  </div>
                  <div>
                    <dt>Valor de compra</dt>
                    <dd>{formatearUsdt(previewCompra.valor.monto)} USDT</dd>
                  </div>
                  <div>
                    <dt>Recibes</dt>
                    <dd>
                      {formatearCantidadActivo(previewCompra.valor.cantidad, decimales)} {codigo}
                    </dd>
                  </div>
                  <div>
                    <dt>Comisión</dt>
                    <dd>{formatearUsdt(previewCompra.valor.comision)} USDT</dd>
                  </div>
                  <div className="vista-previa__destacado">
                    <dt>Total a pagar</dt>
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
              className="boton boton--primario"
              disabled={!puedeConfirmarCompra}
            >
              {guardando ? 'Guardando…' : 'Confirmar compra'}
            </button>
          </form>
        </section>

        <section
          className="operacion"
          aria-labelledby={`${idBase}-venta-titulo`}
        >
          <header className="operacion__cabecera">
            <h3 id={`${idBase}-venta-titulo`}>Vender {codigo}</h3>
            <p>
              Escribe en {codigo} o USDT y revisa la conversión al precio spot.
            </p>
          </header>

          <form className="operacion__formulario" onSubmit={(evento) => void confirmarVenta(evento)}>
            <div className="operacion__campo">
              <div className="operacion__campo-cabecera">
                <label htmlFor={`${idBase}-cantidad`}>
                  {unidadVenta !== 'USDT'
                    ? `Cantidad en ${codigo}`
                    : 'Importe en USDT'}
                </label>
                <SelectorUnidad
                  etiqueta="Unidad para vender"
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
                    placeholder={
                      unidadVenta !== 'USDT' ? `0,${'0'.repeat(decimales)}` : '0,00'
                    }
                    value={textoVentaMostrado}
                    aria-invalid={mensajeErrorVenta !== null}
                    aria-describedby={`${idBase}-cantidad-ayuda`}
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
                  Vender todo
                </button>
              </div>
              <p
                className="operacion__ayuda"
                id={`${idBase}-cantidad-ayuda`}
              >
                Acepta coma o punto decimal: 0,01 o 0.01. Sin separadores de
                miles.
              </p>
            </div>

            {mensajeErrorVenta !== null && (
              <p className="operacion__error" role="alert">
                {mensajeErrorVenta}
              </p>
            )}

            <div className="vista-previa" aria-live="polite">
              {previewVenta?.ok === true ? (
                <dl className="vista-previa__lista">
                  <div>
                    <dt>Precio spot</dt>
                    <dd>{formatearUsdt(previewVenta.valor.precio)} USDT</dd>
                  </div>
                  <div>
                    <dt>{codigo} vendidos</dt>
                    <dd>
                      {formatearCantidadActivo(previewVenta.valor.cantidad, decimales)} {codigo}
                    </dd>
                  </div>
                  <div>
                    <dt>Valor de venta</dt>
                    <dd>
                      {formatearUsdt(previewVenta.valor.importeBruto)} USDT
                    </dd>
                  </div>
                  <div>
                    <dt>Comisión</dt>
                    <dd>{formatearUsdt(previewVenta.valor.comision)} USDT</dd>
                  </div>
                  <div className="vista-previa__destacado">
                    <dt>Recibes</dt>
                    <dd>
                      {formatearUsdt(previewVenta.valor.importeNeto)} USDT
                    </dd>
                  </div>
                  <div>
                    <dt>Ganancia / pérdida realizada</dt>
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
              className="boton boton--primario"
              disabled={!puedeConfirmarVenta}
            >
              {guardando ? 'Guardando…' : 'Confirmar venta'}
            </button>
          </form>
        </section>
      </div>

      {mostrarHistorial && <section
        className="historial"
        aria-labelledby={`${idBase}-historial-titulo`}
      >
        <header className="historial__cabecera-seccion">
          <h3 id={`${idBase}-historial-titulo`}>
            Historial de operaciones Spot
          </h3>
          <span className="historial__contador">
            {operaciones.length}{' '}
            {operaciones.length === 1 ? 'operación' : 'operaciones'}
          </span>
        </header>

        {operacionesRecientes.length === 0 ? (
          <p className="historial__vacio">Aún no hay operaciones spot.</p>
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
