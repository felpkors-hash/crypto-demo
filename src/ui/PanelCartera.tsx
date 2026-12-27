import { useId, useState } from 'react'
import type { FormEvent } from 'react'
import { SIMBOLO } from '../data/binance'
import { obtenerBloqueoOperacion } from '../data/precios'
import type { BloqueoOperacion } from '../data/precios'
import type { PrecioEnVivo } from '../data/tipos'
import { useCarteraSpot } from '../data/useCarteraSpot'
import type { Operacion } from '../data/carteraSpot'
import { comprarActivo, valorCartera, venderActivo } from '../engine'
import type { CodigoErrorCartera } from '../engine'
import {
  formatearCantidadBtc,
  formatearFechaHora,
  formatearGanancia,
  formatearUsdt,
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

const MENSAJES_ERROR_CARTERA: Record<CodigoErrorCartera, string> = {
  SALDO_INSUFICIENTE:
    'Saldo insuficiente para pagar el monto y la comisión.',
  MONTO_INVALIDO: 'El monto debe ser mayor que 0.',
  PRECIO_INVALIDO: 'El precio spot no es válido.',
  CANTIDAD_INVALIDA: 'La cantidad de BTC debe ser mayor que 0.',
  ACTIVO_INSUFICIENTE: 'No tienes suficiente BTC para vender esa cantidad.',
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

function mensajeErrorCartera(codigo: CodigoErrorCartera): string {
  return MENSAJES_ERROR_CARTERA[codigo]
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
  const [montoCompra, setMontoCompra] = useState('')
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
  const valorBtc = valoracion !== null ? (activoValorado?.valorMercado ?? 0) : null
  const gananciaNoRealizada =
    valoracion !== null ? valoracion.gananciaNoRealizadaTotal : null

  const analisisCompra = analizarEntrada(montoCompra)
  const previewCompra =
    analisisCompra.valor !== null && spot.precio !== null
      ? comprarActivo(
          cartera,
          SIMBOLO,
          analisisCompra.valor,
          spot.precio,
          ahora,
        )
      : null
  const mensajeErrorCompra =
    analisisCompra.error ??
    (previewCompra !== null && !previewCompra.ok
      ? mensajeErrorCartera(previewCompra.error)
      : errorCompra)
  const puedeConfirmarCompra =
    bloqueo === null && previewCompra !== null && previewCompra.ok

  const textoVentaMostrado =
    venderTodo && activoBtc
      ? formatearCantidadBtc(activoBtc.cantidad)
      : cantidadVenta
  const analisisVenta =
    venderTodo && activoBtc
      ? { vacio: false, valor: activoBtc.cantidad, error: null }
      : analizarEntrada(cantidadVenta)
  const previewVenta =
    analisisVenta.valor !== null && spot.precio !== null
      ? venderActivo(
          cartera,
          SIMBOLO,
          analisisVenta.valor,
          spot.precio,
          ahora,
        )
      : null
  const mensajeErrorVenta =
    analisisVenta.error ??
    (previewVenta !== null && !previewVenta.ok
      ? mensajeErrorCartera(previewVenta.error)
      : errorVenta)
  const puedeConfirmarVenta =
    bloqueo === null && previewVenta !== null && previewVenta.ok

  const textoVacioCompra = analisisCompra.vacio
    ? 'Introduce un monto en USDT para ver la vista previa.'
    : spot.precio === null
      ? 'Esperando el precio spot para calcular la vista previa.'
      : 'Revisa el monto para ver la vista previa.'

  const textoVacioVenta = analisisVenta.vacio
    ? activoBtc
      ? 'Introduce una cantidad de BTC para ver la vista previa.'
      : 'No tienes BTC para vender.'
    : spot.precio === null
      ? 'Esperando el precio spot para calcular la vista previa.'
      : 'Revisa la cantidad para ver la vista previa.'

  const operacionesRecientes = [...operaciones].reverse()

  function confirmarCompra(evento: FormEvent<HTMLFormElement>): void {
    evento.preventDefault()

    if (!puedeConfirmarCompra) {
      return
    }

    const timestamp = Date.now()
    const bloqueoActual = obtenerBloqueoOperacion(spot, timestamp)
    const monto = analisisCompra.valor

    if (bloqueoActual !== null || spot.precio === null || monto === null) {
      return
    }

    const resultado = comprar(monto, spot.precio, timestamp)

    if (!resultado.ok) {
      setErrorCompra(mensajeErrorCartera(resultado.error))
      return
    }

    setMontoCompra('')
    setErrorCompra(null)
  }

  function confirmarVenta(evento: FormEvent<HTMLFormElement>): void {
    evento.preventDefault()

    if (!puedeConfirmarVenta) {
      return
    }

    const timestamp = Date.now()
    const bloqueoActual = obtenerBloqueoOperacion(spot, timestamp)
    const cantidad =
      venderTodo && activoBtc ? activoBtc.cantidad : analisisVenta.valor

    if (
      bloqueoActual !== null ||
      spot.precio === null ||
      cantidad === null
    ) {
      return
    }

    const resultado = vender(cantidad, spot.precio, timestamp)

    if (!resultado.ok) {
      setErrorVenta(mensajeErrorCartera(resultado.error))
      return
    }

    setCantidadVenta('')
    setVenderTodo(false)
    setErrorVenta(null)
  }

  function confirmarReinicio(): void {
    reiniciar()
    setMontoCompra('')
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
          <p className="cartera__etiqueta">Compra y mantén sin apalancamiento</p>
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
            <p>Introduce el monto en USDT que quieres invertir.</p>
          </header>

          <form className="operacion__formulario" onSubmit={confirmarCompra}>
            <div className="operacion__campo">
              <label htmlFor={`${idBase}-monto`}>Monto en USDT</label>
              <div
                className="operacion__control"
                data-invalido={mensajeErrorCompra !== null ? 'true' : undefined}
              >
                <input
                  id={`${idBase}-monto`}
                  type="text"
                  inputMode="decimal"
                  autoComplete="off"
                  spellCheck={false}
                  placeholder="0,00"
                  value={montoCompra}
                  aria-invalid={mensajeErrorCompra !== null}
                  aria-describedby={`${idBase}-monto-ayuda`}
                  onChange={(evento) => {
                    setMontoCompra(evento.target.value)
                    setErrorCompra(null)
                  }}
                />
                <span className="operacion__sufijo">USDT</span>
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
                    <dt>Comisión</dt>
                    <dd>{formatearUsdt(previewCompra.valor.comision)} USDT</dd>
                  </div>
                  <div>
                    <dt>Total a pagar</dt>
                    <dd>
                      {formatearUsdt(previewCompra.valor.totalPagado)} USDT
                    </dd>
                  </div>
                  <div className="vista-previa__destacado">
                    <dt>Recibes</dt>
                    <dd>
                      {formatearCantidadBtc(previewCompra.valor.cantidad)} BTC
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
            <p>Introduce la cantidad de BTC o vende toda tu posición.</p>
          </header>

          <form className="operacion__formulario" onSubmit={confirmarVenta}>
            <div className="operacion__campo">
              <label htmlFor={`${idBase}-cantidad`}>Cantidad de BTC</label>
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
                    placeholder="0,00000000"
                    value={textoVentaMostrado}
                    aria-invalid={mensajeErrorVenta !== null}
                    aria-describedby={`${idBase}-cantidad-ayuda`}
                    onChange={(evento) => {
                      setCantidadVenta(evento.target.value)
                      setVenderTodo(false)
                      setErrorVenta(null)
                    }}
                  />
                  <span className="operacion__sufijo">BTC</span>
                </div>
                <button
                  type="button"
                  className="boton boton--secundario operacion__todo"
                  aria-pressed={venderTodo}
                  disabled={!activoBtc}
                  onClick={() => {
                    setVenderTodo(true)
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
                    <dt>Comisión</dt>
                    <dd>{formatearUsdt(previewVenta.valor.comision)} USDT</dd>
                  </div>
                  <div>
                    <dt>Importe bruto</dt>
                    <dd>
                      {formatearUsdt(previewVenta.valor.importeBruto)} USDT
                    </dd>
                  </div>
                  <div className="vista-previa__destacado">
                    <dt>Recibes</dt>
                    <dd>
                      {formatearUsdt(previewVenta.valor.importeNeto)} USDT
                    </dd>
                  </div>
                  <div>
                    <dt>Ganancia / pérdida realizada</dt>
                    <dd className={claseValor(previewVenta.valor.gananciaRealizada)}>
                      {formatearGanancia(previewVenta.valor.gananciaRealizada)}{' '}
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
