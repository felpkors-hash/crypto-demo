import { useId, useState } from 'react'
import type { FormEvent } from 'react'
import { SIMBOLO } from '../data/binance'
import { obtenerBloqueoOperacion } from '../data/precios'
import type { BloqueoOperacion } from '../data/precios'
import type { PrecioEnVivo } from '../data/tipos'
import { useCarteraSpot } from '../data/useCarteraSpot'
import type { Operacion } from '../data/carteraSpot'
import {
  convertirImporte,
  obtenerValorMaximoCompra,
  previsualizarCompra,
  previsualizarVenta,
  previsualizarVentaTodo,
} from '../data/operacionesCartera'
import type { UnidadImporte } from '../data/operacionesCartera'
import { valorCartera } from '../engine'
import type { CodigoErrorCartera } from '../engine'
import {
  formatearBtcEntrada,
  formatearCantidadBtc,
  formatearFechaHora,
  formatearGanancia,
  formatearUsdt,
  formatearUsdtEntrada,
} from './formato'
import {
  mensajeErrorEntrada,
  parsearNumeroDecimal,
} from './entradaNumerica'
import './PanelCartera.css'

type Props = {
  spot: PrecioEnVivo
  ahora: number
}

type AnalisisEntrada = {
  vacio: boolean
  valor: number | null
  error: string | null
}

const UNIDADES: readonly UnidadImporte[] = ['USDT', 'BTC']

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
  codigo: CodigoErrorCartera,
  unidad: UnidadImporte,
): string {
  switch (codigo) {
    case 'SALDO_INSUFICIENTE':
      return 'Saldo insuficiente para pagar el importe y la comisión.'
    case 'MONTO_INVALIDO':
      return unidad === 'BTC'
        ? 'La cantidad en BTC debe ser mayor que 0.'
        : 'El monto en USDT debe ser mayor que 0.'
    case 'PRECIO_INVALIDO':
      return 'El precio spot no es válido.'
    case 'CANTIDAD_INVALIDA':
      return unidad === 'USDT'
        ? 'El importe en USDT debe ser mayor que 0.'
        : 'La cantidad de BTC debe ser mayor que 0.'
    case 'ACTIVO_INSUFICIENTE':
      return unidad === 'USDT'
        ? 'El importe supera el valor del BTC disponible.'
        : 'No tienes suficiente BTC para vender esa cantidad.'
  }
}

function textoBloqueo(bloqueo: BloqueoOperacion): string {
  switch (bloqueo) {
    case 'sin-conexion':
      return 'Sin conexión con el precio spot. Las operaciones están desactivadas.'
    case 'sin-precio':
      return 'Esperando el precio spot para permitir operaciones.'
    case 'precio-desactualizado':
      return 'El precio spot lleva más de 10 segundos sin actualizarse. Las operaciones están desactivadas.'
  }
}

function claseValor(valor: number): string {
  if (valor > 0) {
    return 'valor--positiva'
  }

  if (valor < 0) {
    return 'valor--negativa'
  }

  return ''
}

function formatearValorEntrada(
  valor: number,
  unidad: UnidadImporte,
): string {
  return unidad === 'USDT'
    ? formatearUsdtEntrada(valor)
    : formatearBtcEntrada(valor)
}

function SelectorUnidad({
  etiqueta,
  unidad,
  onCambiar,
}: {
  etiqueta: string
  unidad: UnidadImporte
  onCambiar: (unidad: UnidadImporte) => void
}) {
  return (
    <div className="selector-unidad" role="group" aria-label={etiqueta}>
      {UNIDADES.map((opcion) => (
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
          <dd>{formatearCantidadBtc(operacion.cantidad)} BTC</dd>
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

export function PanelCartera({ spot, ahora }: Props) {
  const idBase = useId()
  const { estado, comprar, vender, reiniciar } = useCarteraSpot()
  const [unidadCompra, setUnidadCompra] = useState<UnidadImporte>('USDT')
  const [montoCompra, setMontoCompra] = useState('')
  const [compraMaxima, setCompraMaxima] = useState(false)
  const [unidadVenta, setUnidadVenta] = useState<UnidadImporte>('BTC')
  const [cantidadVenta, setCantidadVenta] = useState('')
  const [venderTodo, setVenderTodo] = useState(false)
  const [errorCompra, setErrorCompra] = useState<string | null>(null)
  const [errorVenta, setErrorVenta] = useState<string | null>(null)
  const [confirmandoReinicio, setConfirmandoReinicio] = useState(false)

  const { cartera, operaciones } = estado
  const activoBtc = cartera.activos.find(
    (activo) => activo.simbolo === SIMBOLO,
  )
  const cantidadBtc = activoBtc?.cantidad ?? 0

  const bloqueo = obtenerBloqueoOperacion(spot, ahora)

  const valoracionResultado =
    spot.precio !== null
      ? valorCartera(cartera, { [SIMBOLO]: spot.precio })
      : null
  const valoracion =
    valoracionResultado?.ok === true ? valoracionResultado.valor : null
  const activoValorado = valoracion?.activos.find(
    (activo) => activo.simbolo === SIMBOLO,
  )
  const valorBtc =
    valoracion !== null ? (activoValorado?.valorMercado ?? 0) : null
  const gananciaNoRealizada =
    valoracion !== null ? valoracion.gananciaNoRealizadaTotal : null

  const analisisCompra = analizarEntrada(montoCompra)
  const valorMaximoCompra = obtenerValorMaximoCompra(
    cartera.saldo,
    spot.precio,
    unidadCompra,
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
        )
      : null
  const mensajeErrorCompra =
    errorEntradaCompra ??
    (previewCompra !== null && !previewCompra.ok
      ? mensajeErrorCartera(previewCompra.error, unidadCompra)
      : errorCompra)
  const puedeConfirmarCompra =
    bloqueo === null && previewCompra !== null && previewCompra.ok
  const textoCompraMostrado = compraMaxima
    ? valorCompra !== null
      ? formatearValorEntrada(valorCompra, unidadCompra)
      : ''
    : montoCompra

  const analisisVenta = analizarEntrada(cantidadVenta)
  const previewVenta =
    spot.precio !== null
      ? venderTodo && activoBtc
        ? previsualizarVentaTodo(cartera, spot.precio, ahora)
        : analisisVenta.valor !== null
          ? previsualizarVenta(
              cartera,
              unidadVenta,
              analisisVenta.valor,
              spot.precio,
              ahora,
            )
          : null
      : null
  const errorEntradaVenta =
    venderTodo && activoBtc ? null : analisisVenta.error
  const mensajeErrorVenta =
    errorEntradaVenta ??
    (previewVenta !== null && !previewVenta.ok
      ? mensajeErrorCartera(previewVenta.error, unidadVenta)
      : errorVenta)
  const puedeConfirmarVenta =
    bloqueo === null && previewVenta !== null && previewVenta.ok
  const textoVentaMostrado =
    venderTodo && activoBtc
      ? unidadVenta === 'BTC'
        ? formatearBtcEntrada(activoBtc.cantidad)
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
        : 'Introduce una cantidad en BTC para ver la vista previa.'
      : spot.precio === null
        ? 'Esperando el precio spot para calcular la vista previa.'
        : 'Revisa el importe para ver la vista previa.'

  const textoVacioVenta =
    !venderTodo && analisisVenta.vacio
      ? activoBtc
        ? unidadVenta === 'USDT'
          ? 'Introduce un importe en USDT para ver la vista previa.'
          : 'Introduce una cantidad en BTC para ver la vista previa.'
        : 'No tienes BTC para vender.'
      : spot.precio === null
        ? 'Esperando el precio spot para calcular la vista previa.'
        : venderTodo && activoBtc
          ? 'Revisa la vista previa para vender todo tu BTC.'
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
          ? formatearValorEntrada(convertido, nuevaUnidad)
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
          ? formatearValorEntrada(convertido, nuevaUnidad)
          : '',
      )
    } else {
      setCantidadVenta('')
    }
  }

  function confirmarCompra(evento: FormEvent<HTMLFormElement>): void {
    evento.preventDefault()

    if (!puedeConfirmarCompra) {
      return
    }

    const timestamp = Date.now()
    const bloqueoActual = obtenerBloqueoOperacion(spot, timestamp)

    if (bloqueoActual !== null) {
      setErrorCompra(textoBloqueo(bloqueoActual))
      return
    }

    const precio = spot.precio

    if (precio === null) {
      return
    }

    const valor = compraMaxima
      ? obtenerValorMaximoCompra(cartera.saldo, precio, unidadCompra)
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
    )

    if (!previewActual.ok) {
      setErrorCompra(mensajeErrorCartera(previewActual.error, unidadCompra))
      return
    }

    const resultado = comprar(previewActual.valor.monto, precio, timestamp)

    if (!resultado.ok) {
      setErrorCompra(mensajeErrorCartera(resultado.error, unidadCompra))
      return
    }

    setMontoCompra('')
    setCompraMaxima(false)
    setErrorCompra(null)
  }

  function confirmarVenta(evento: FormEvent<HTMLFormElement>): void {
    evento.preventDefault()

    if (!puedeConfirmarVenta) {
      return
    }

    const timestamp = Date.now()
    const bloqueoActual = obtenerBloqueoOperacion(spot, timestamp)

    if (bloqueoActual !== null) {
      setErrorVenta(textoBloqueo(bloqueoActual))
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
        ? previsualizarVentaTodo(cartera, precio, timestamp)
        : valor !== null
          ? previsualizarVenta(
              cartera,
              unidadVenta,
              valor,
              precio,
              timestamp,
            )
          : null

    if (previewActual === null) {
      return
    }

    if (!previewActual.ok) {
      setErrorVenta(mensajeErrorCartera(previewActual.error, unidadVenta))
      return
    }

    const resultado = vender(
      previewActual.valor.cantidad,
      precio,
      timestamp,
    )

    if (!resultado.ok) {
      setErrorVenta(mensajeErrorCartera(resultado.error, unidadVenta))
      return
    }

    setCantidadVenta('')
    setVenderTodo(false)
    setErrorVenta(null)
  }

  function confirmarReinicio(): void {
    reiniciar()
    setUnidadCompra('USDT')
    setMontoCompra('')
    setCompraMaxima(false)
    setUnidadVenta('BTC')
    setCantidadVenta('')
    setVenderTodo(false)
    setErrorCompra(null)
    setErrorVenta(null)
    setConfirmandoReinicio(false)
  }

  return (
    <section className="cartera" aria-labelledby={`${idBase}-titulo`}>
      <header className="cartera__cabecera">
        <div className="cartera__titulo">
          <p className="cartera__etiqueta">
            Compra y mantén sin apalancamiento
          </p>
          <h2 id={`${idBase}-titulo`}>Mi cartera BTC</h2>
          <p className="cartera__subtitulo">
            Cartera demostrativa con saldo ficticio en USDT. Las compras y
            ventas se guardan en este navegador.
          </p>
        </div>

        <div className="cartera__reinicio">
          {!confirmandoReinicio ? (
            <button
              type="button"
              className="boton boton--peligro"
              onClick={() => setConfirmandoReinicio(true)}
            >
              Reiniciar cartera
            </button>
          ) : (
            <div className="cartera__confirmacion" role="alert">
              <p>
                ¿Reiniciar la cartera? Se restaurarán 10.000 USDT y se borrará
                el historial de operaciones.
              </p>
              <div className="cartera__confirmacion-acciones">
                <button
                  type="button"
                  className="boton boton--peligro"
                  onClick={confirmarReinicio}
                >
                  Sí, reiniciar
                </button>
                <button
                  type="button"
                  className="boton boton--secundario"
                  onClick={() => setConfirmandoReinicio(false)}
                >
                  Cancelar
                </button>
              </div>
            </div>
          )}
        </div>
      </header>

      <dl className="cartera__resumen" aria-label="Resumen de la cartera">
        <div className="cartera__metrica">
          <dt>Saldo disponible</dt>
          <dd>
            {formatearUsdt(cartera.saldo)}{' '}
            <span className="cartera__unidad">USDT</span>
          </dd>
        </div>
        <div className="cartera__metrica">
          <dt>BTC en cartera</dt>
          <dd>
            {formatearCantidadBtc(cantidadBtc)}{' '}
            <span className="cartera__unidad">BTC</span>
          </dd>
        </div>
        <div className="cartera__metrica">
          <dt>Valor de los BTC</dt>
          <dd>
            {valorBtc !== null ? (
              <>
                {formatearUsdt(valorBtc)}{' '}
                <span className="cartera__unidad">USDT</span>
              </>
            ) : (
              '—'
            )}
          </dd>
        </div>
        <div className="cartera__metrica">
          <dt>Ganancia / pérdida no realizada</dt>
          <dd
            className={
              gananciaNoRealizada !== null
                ? claseValor(gananciaNoRealizada)
                : undefined
            }
          >
            {gananciaNoRealizada !== null
              ? `${formatearGanancia(gananciaNoRealizada)} USDT`
              : '—'}
          </dd>
        </div>
        <div className="cartera__metrica">
          <dt>Valor total</dt>
          <dd>
            {valoracion !== null ? (
              <>
                {formatearUsdt(valoracion.valorTotal)}{' '}
                <span className="cartera__unidad">USDT</span>
              </>
            ) : (
              '—'
            )}
          </dd>
        </div>
      </dl>

      {bloqueo !== null && (
        <p className="cartera__aviso" role="status">
          {textoBloqueo(bloqueo)}
        </p>
      )}

      <div className="cartera__formularios">
        <section
          className="operacion"
          aria-labelledby={`${idBase}-compra-titulo`}
        >
          <header className="operacion__cabecera">
            <h3 id={`${idBase}-compra-titulo`}>Comprar BTC</h3>
            <p>
              Escribe en USDT o BTC y revisa la conversión al precio spot.
            </p>
          </header>

          <form className="operacion__formulario" onSubmit={confirmarCompra}>
            <div className="operacion__campo">
              <div className="operacion__campo-cabecera">
                <label htmlFor={`${idBase}-monto`}>
                  {unidadCompra === 'USDT'
                    ? 'Monto en USDT'
                    : 'Cantidad en BTC'}
                </label>
                <SelectorUnidad
                  etiqueta="Unidad para comprar"
                  unidad={unidadCompra}
                  onCambiar={cambiarUnidadCompra}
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
                      unidadCompra === 'USDT' ? '0,00' : '0,00000000'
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
                      {formatearCantidadBtc(previewCompra.valor.cantidad)} BTC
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
              Confirmar compra
            </button>
          </form>
        </section>

        <section
          className="operacion"
          aria-labelledby={`${idBase}-venta-titulo`}
        >
          <header className="operacion__cabecera">
            <h3 id={`${idBase}-venta-titulo`}>Vender BTC</h3>
            <p>
              Escribe en BTC o USDT y revisa la conversión al precio spot.
            </p>
          </header>

          <form className="operacion__formulario" onSubmit={confirmarVenta}>
            <div className="operacion__campo">
              <div className="operacion__campo-cabecera">
                <label htmlFor={`${idBase}-cantidad`}>
                  {unidadVenta === 'BTC'
                    ? 'Cantidad en BTC'
                    : 'Importe en USDT'}
                </label>
                <SelectorUnidad
                  etiqueta="Unidad para vender"
                  unidad={unidadVenta}
                  onCambiar={cambiarUnidadVenta}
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
                      unidadVenta === 'BTC' ? '0,00000000' : '0,00'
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
                    <dt>BTC vendidos</dt>
                    <dd>
                      {formatearCantidadBtc(previewVenta.valor.cantidad)} BTC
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
              Confirmar venta
            </button>
          </form>
        </section>
      </div>

      <section
        className="historial"
        aria-labelledby={`${idBase}-historial-titulo`}
      >
        <header className="historial__cabecera-seccion">
          <h3 id={`${idBase}-historial-titulo`}>Historial de operaciones</h3>
          <span className="historial__contador">
            {operaciones.length}{' '}
            {operaciones.length === 1 ? 'operación' : 'operaciones'}
          </span>
        </header>

        {operacionesRecientes.length === 0 ? (
          <p className="historial__vacio">Aún no hay operaciones.</p>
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
      </section>
    </section>
  )
}
