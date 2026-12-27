import { useId, useState } from 'react'
import type { FormEvent } from 'react'
import {
  CONFIG_POR_DEFECTO,
  calcularPnL,
  precioLiquidacion,
} from '../engine'
import type { Lado, Posicion } from '../engine'
import { SIMBOLO, obtenerActivo } from '../data/activos'
import type { SimboloActivo } from '../data/activos'
import { obtenerBloqueoOperacion } from '../data/precios'
import type { PrecioEnVivo } from '../data/tipos'
import { previsualizarApertura } from '../data/carteraUnificada'
import type {
  EstadoCartera,
  OperacionApalancada,
} from '../data/carteraUnificada'
import type { UseCarteraResultado } from '../data/useCartera'
import {
  formatearCantidadActivo,
  formatearFechaHora,
  formatearGanancia,
  formatearUsdt,
} from './formato'
import {
  mensajeErrorEntrada,
  parsearNumeroDecimal,
} from './entradaNumerica'
import {
  claseValor,
  etiquetaLado,
  explicarLiquidacion,
  mensajeErrorApalancado,
  textoBloqueo,
} from './mensajes'

type Props = {
  simbolo?: SimboloActivo
  mostrarHistorial?: boolean
  guardando?: boolean
  cargandoCartera?: boolean
  estado: EstadoCartera
  mark: PrecioEnVivo
  ahora: number
  abrir: UseCarteraResultado['abrir']
  cerrar: UseCarteraResultado['cerrar']
  cerrarParcial: UseCarteraResultado['cerrarParcial']
  inicial?: {
    lado?: Lado
    margen?: string
    apalancamiento?: string
  }
}

const LADOS: readonly Lado[] = ['long', 'short']
const FRACCIONES: readonly { valor: number; etiqueta: string }[] = [
  { valor: 0.25, etiqueta: 'Cerrar 25 %' },
  { valor: 0.5, etiqueta: 'Cerrar 50 %' },
  { valor: 0.75, etiqueta: 'Cerrar 75 %' },
]

type Aviso = {
  tono: 'info' | 'error' | 'liquidacion'
  texto: string
}

function etiquetaPosicion(posicion: Posicion): string {
  return `${etiquetaLado(posicion.lado)} ${posicion.leverage}x`
}

function formatearPorcentaje(fraccion: number): string {
  const porcentaje = fraccion * 100
  return `${Number.isInteger(porcentaje) ? porcentaje : porcentaje.toFixed(2)} %`
}

function DetalleOperacionApalancada({
  operacion,
}: {
  operacion: OperacionApalancada
}) {
  const { posicion } = operacion
  const activo = obtenerActivo(posicion.simbolo)
  const codigo = activo?.codigo ?? posicion.simbolo
  const decimales = activo?.decimalesCantidad ?? 8
  const fecha = (
    <time
      className="historial__fecha"
      dateTime={new Date(operacion.timestamp).toISOString()}
    >
      {formatearFechaHora(operacion.timestamp)}
    </time>
  )

  if (operacion.tipo === 'apertura') {
    const notional = posicion.margin * posicion.leverage
    const liquidacion = precioLiquidacion(posicion, CONFIG_POR_DEFECTO)

    return (
      <li className="historial__item">
        <div className="historial__cabecera">
          <span className="historial__tipo historial__tipo--apertura">
            Apertura
          </span>
          {fecha}
        </div>
        <p className="historial__explicacion">
          Se abrió una posición {etiquetaPosicion(posicion)} con margen
          aislado de {formatearUsdt(posicion.margin)} USDT.
        </p>
        <dl className="historial__detalles">
          <div>
            <dt>Precio de entrada</dt>
            <dd>{formatearUsdt(posicion.entryPrice)} USDT</dd>
          </div>
          <div>
            <dt>Tamaño de la posición</dt>
            <dd>{formatearUsdt(notional)} USDT</dd>
          </div>
          <div>
            <dt>Cantidad</dt>
            <dd>{formatearCantidadActivo(posicion.quantity, decimales)} {codigo}</dd>
          </div>
          <div>
            <dt>Margen</dt>
            <dd>{formatearUsdt(posicion.margin)} USDT</dd>
          </div>
          <div>
            <dt>Comisión de apertura</dt>
            <dd>{formatearUsdt(posicion.openFee)} USDT</dd>
          </div>
          <div>
            <dt>Precio de liquidación</dt>
            <dd>{formatearUsdt(liquidacion)} USDT</dd>
          </div>
        </dl>
      </li>
    )
  }

  if (operacion.tipo === 'cierre') {
    const { resultado } = operacion

    return (
      <li className="historial__item">
        <div className="historial__cabecera">
          <span className="historial__tipo historial__tipo--cierre">
            Cierre total
          </span>
          {fecha}
        </div>
        <p className="historial__explicacion">
          Se cerró la posición {etiquetaPosicion(posicion)} a{' '}
          {formatearUsdt(resultado.precio)} USDT.
        </p>
        <dl className="historial__detalles">
          <div>
            <dt>Precio de entrada</dt>
            <dd>{formatearUsdt(posicion.entryPrice)} USDT</dd>
          </div>
          <div>
            <dt>Precio de cierre</dt>
            <dd>{formatearUsdt(resultado.precio)} USDT</dd>
          </div>
          <div>
            <dt>PnL bruto</dt>
            <dd className={claseValor(resultado.pnlBruto)}>
              {formatearGanancia(resultado.pnlBruto)} USDT
            </dd>
          </div>
          <div>
            <dt>Comisión de cierre</dt>
            <dd>{formatearUsdt(resultado.closeFee)} USDT</dd>
          </div>
          <div>
            <dt>Monto devuelto al saldo</dt>
            <dd>{formatearUsdt(resultado.montoDevuelto)} USDT</dd>
          </div>
          <div>
            <dt>Resultado neto</dt>
            <dd className={claseValor(resultado.pnlNeto)}>
              {formatearGanancia(resultado.pnlNeto)} USDT
            </dd>
          </div>
        </dl>
      </li>
    )
  }

  if (operacion.tipo === 'cierre-parcial') {
    const { resultado, posicionRestante } = operacion

    return (
      <li className="historial__item">
        <div className="historial__cabecera">
          <span className="historial__tipo historial__tipo--parcial">
            Cierre parcial
          </span>
          {fecha}
        </div>
        <p className="historial__explicacion">
          Se cerró el {formatearPorcentaje(operacion.fraccion)} de la posición{' '}
          {etiquetaPosicion(posicion)} a {formatearUsdt(resultado.precio)}{' '}
          USDT.
        </p>
        <dl className="historial__detalles">
          <div>
            <dt>Fracción cerrada</dt>
            <dd>{formatearPorcentaje(operacion.fraccion)}</dd>
          </div>
          <div>
            <dt>Precio de cierre</dt>
            <dd>{formatearUsdt(resultado.precio)} USDT</dd>
          </div>
          <div>
            <dt>PnL bruto</dt>
            <dd className={claseValor(resultado.pnlBruto)}>
              {formatearGanancia(resultado.pnlBruto)} USDT
            </dd>
          </div>
          <div>
            <dt>Comisión de cierre</dt>
            <dd>{formatearUsdt(resultado.closeFee)} USDT</dd>
          </div>
          <div>
            <dt>Monto devuelto al saldo</dt>
            <dd>{formatearUsdt(resultado.montoDevuelto)} USDT</dd>
          </div>
          <div>
            <dt>Resultado neto</dt>
            <dd className={claseValor(resultado.pnlNeto)}>
              {formatearGanancia(resultado.pnlNeto)} USDT
            </dd>
          </div>
          <div>
            <dt>Margen restante</dt>
            <dd>{formatearUsdt(posicionRestante.margin)} USDT</dd>
          </div>
          <div>
            <dt>Cantidad restante</dt>
            <dd>{formatearCantidadActivo(posicionRestante.quantity, decimales)} {codigo}</dd>
          </div>
        </dl>
      </li>
    )
  }

  const esAutomatica = operacion.origen === 'automatica'

  return (
    <li className="historial__item historial__item--liquidacion">
      <div className="historial__cabecera">
        <span className="historial__tipo historial__tipo--liquidacion">
          {esAutomatica
            ? 'Liquidación automática'
            : 'Liquidación al intentar cerrar'}
        </span>
        {fecha}
      </div>
      <p className="historial__explicacion">
        {explicarLiquidacion(operacion)}
      </p>
      <dl className="historial__detalles">
        <div>
          <dt>Posición</dt>
          <dd>{etiquetaPosicion(posicion)}</dd>
        </div>
        <div>
          <dt>Precio de entrada</dt>
          <dd>{formatearUsdt(posicion.entryPrice)} USDT</dd>
        </div>
        <div>
          <dt>Mark price</dt>
          <dd>{formatearUsdt(operacion.precioMark)} USDT</dd>
        </div>
        <div>
          <dt>Precio de liquidación</dt>
          <dd>{formatearUsdt(operacion.precioLiquidacion)} USDT</dd>
        </div>
        <div>
          <dt>Margen perdido</dt>
          <dd>{formatearUsdt(posicion.margin)} USDT</dd>
        </div>
        <div>
          <dt>Comisión de apertura perdida</dt>
          <dd>{formatearUsdt(posicion.openFee)} USDT</dd>
        </div>
        <div>
          <dt>Resultado neto</dt>
          <dd className={claseValor(operacion.resultado.pnlNeto)}>
            {formatearGanancia(operacion.resultado.pnlNeto)} USDT
          </dd>
        </div>
        <div>
          <dt>Origen</dt>
          <dd>{esAutomatica ? 'Automática' : 'Intento de cierre'}</dd>
        </div>
      </dl>
    </li>
  )
}

export function PanelApalancamiento({
  simbolo = SIMBOLO,
  mostrarHistorial = true,
  guardando = false,
  cargandoCartera = false,
  estado,
  mark,
  ahora,
  abrir,
  cerrar,
  cerrarParcial,
  inicial,
}: Props) {
  const idBase = useId()
  const { cartera, operacionesApalancadas } = estado
  const activo = obtenerActivo(simbolo)
  const codigo = activo?.codigo ?? simbolo
  const decimales = activo?.decimalesCantidad ?? 8
  const posiciones = estado.posiciones.filter(
    (posicion) => posicion.simbolo === simbolo,
  )
  const [lado, setLado] = useState<Lado>(inicial?.lado ?? 'long')
  const [margenTexto, setMargenTexto] = useState(inicial?.margen ?? '')
  const [apalancamientoTexto, setApalancamientoTexto] = useState(
    inicial?.apalancamiento ?? '10',
  )
  const [errorApertura, setErrorApertura] = useState<string | null>(null)
  const [aviso, setAviso] = useState<Aviso | null>(null)

  const bloqueo = obtenerBloqueoOperacion(mark, ahora)
  const ocupado = guardando || cargandoCartera
  const markDisponible = bloqueo === null && mark.precio !== null
  const puedeOperarMark = !ocupado && markDisponible

  const analisisMargen = parsearNumeroDecimal(margenTexto)
  const analisisApalancamiento = parsearNumeroDecimal(apalancamientoTexto)

  const errorFormatoMargen =
    margenTexto.trim() !== '' && !analisisMargen.ok
      ? mensajeErrorEntrada(analisisMargen.error)
      : null
  const errorFormatoApalancamiento =
    apalancamientoTexto.trim() !== '' && !analisisApalancamiento.ok
      ? mensajeErrorEntrada(analisisApalancamiento.error)
      : null

  const margen =
    analisisMargen.ok && margenTexto.trim() !== ''
      ? analisisMargen.valor
      : null
  const apalancamiento = analisisApalancamiento.ok
    ? analisisApalancamiento.valor
    : null

  const preview =
    margen !== null && apalancamiento !== null && mark.precio !== null
      ? previsualizarApertura(estado, {
          lado,
          simbolo,
          margin: margen,
          leverage: apalancamiento,
          precio: mark.precio,
        })
      : null

  const errorPreview =
    preview !== null && !preview.ok
      ? mensajeErrorApalancado(preview.error)
      : null

  const mensajeError =
    errorFormatoMargen ??
    errorFormatoApalancamiento ??
    errorPreview ??
    errorApertura

  const puedeConfirmar =
    puedeOperarMark &&
    preview !== null &&
    preview.ok &&
    errorFormatoMargen === null &&
    errorFormatoApalancamiento === null

  const textoVacioPreview =
    mark.precio === null
      ? 'Esperando el mark price para calcular la vista previa.'
      : margenTexto.trim() === '' || apalancamientoTexto.trim() === ''
        ? 'Introduce margen en USDT y apalancamiento para ver la vista previa.'
        : 'Revisa el margen y el apalancamiento para ver la vista previa.'

  const operacionesRecientes = [...operacionesApalancadas].reverse()

  async function confirmarApertura(
    evento: FormEvent<HTMLFormElement>,
  ): Promise<void> {
    evento.preventDefault()

    if (!puedeConfirmar) {
      return
    }

    const timestamp = Date.now()
    const bloqueoActual = obtenerBloqueoOperacion(mark, timestamp)

    if (bloqueoActual !== null) {
      setErrorApertura(textoBloqueo(bloqueoActual, 'mark'))
      return
    }

    const precio = mark.precio

    if (precio === null) {
      setErrorApertura(textoBloqueo('sin-precio', 'mark'))
      return
    }

    const margenActual = parsearNumeroDecimal(margenTexto)
    const apalancamientoActual = parsearNumeroDecimal(apalancamientoTexto)

    if (!margenActual.ok || !apalancamientoActual.ok) {
      setErrorApertura('Revisa el margen y el apalancamiento.')
      return
    }

    const previewActual = previsualizarApertura(estado, {
      lado,
      simbolo,
      margin: margenActual.valor,
      leverage: apalancamientoActual.valor,
      precio,
    })

    if (!previewActual.ok) {
      setErrorApertura(mensajeErrorApalancado(previewActual.error))
      return
    }

    const resultado = await abrir({
      lado,
      simbolo,
      margin: margenActual.valor,
      leverage: apalancamientoActual.valor,
      precio,
      timestamp,
    })

    if (!resultado.ok) {
      setErrorApertura(mensajeErrorApalancado(resultado.error))
      return
    }

    setMargenTexto('')
    setErrorApertura(null)
    setAviso(null)
  }

  function cerrarTotal(posicion: Posicion): void {
    void ejecutarCierre(posicion.id, null)
  }

  function cerrarFraccion(posicion: Posicion, fraccion: number): void {
    void ejecutarCierre(posicion.id, fraccion)
  }

  async function ejecutarCierre(
    posicionId: string,
    fraccion: number | null,
  ): Promise<void> {
    const timestamp = Date.now()
    const bloqueoActual = obtenerBloqueoOperacion(mark, timestamp)

    if (bloqueoActual !== null) {
      setAviso({
        tono: 'error',
        texto: textoBloqueo(bloqueoActual, 'mark'),
      })
      return
    }

    const precio = mark.precio

    if (precio === null) {
      setAviso({
        tono: 'error',
        texto: textoBloqueo('sin-precio', 'mark'),
      })
      return
    }

    const resultado =
      fraccion === null
        ? await cerrar(posicionId, precio, timestamp)
        : await cerrarParcial(posicionId, fraccion, precio, timestamp)

    if (!resultado.ok) {
      setAviso({
        tono: 'error',
        texto: mensajeErrorApalancado(resultado.error),
      })
      return
    }

    const evento = resultado.valor

    if (evento.tipo === 'liquidacion') {
      setAviso({
        tono: 'liquidacion',
        texto: explicarLiquidacion(evento.liquidacion),
      })
      return
    }

    if (evento.tipo === 'cierre') {
      setAviso({
        tono: 'info',
        texto: `Posición cerrada. Resultado neto: ${formatearGanancia(evento.resultado.pnlNeto)} USDT.`,
      })
      return
    }

    setAviso({
      tono: 'info',
      texto: `Cierre parcial del ${formatearPorcentaje(evento.fraccion)} realizado. Resultado neto: ${formatearGanancia(evento.resultado.pnlNeto)} USDT.`,
    })
  }

  return (
    <div className="panel-pestana">
      <div className="apalancamiento__estado">
        <span>
          Mark price actual:{' '}
          <strong>
            {mark.precio !== null
              ? `${formatearUsdt(mark.precio)} USDT`
              : '—'}
          </strong>
        </span>
        <span className="apalancamiento__saldo">
          Saldo disponible: <strong>{formatearUsdt(cartera.saldo)} USDT</strong>
        </span>
      </div>

      {bloqueo !== null && (
        <p className="cartera__aviso" role="status">
          {textoBloqueo(bloqueo, 'mark')}
        </p>
      )}

      {aviso !== null && (
        <div
          className={`apalancamiento__aviso apalancamiento__aviso--${aviso.tono}`}
          role={aviso.tono === 'error' ? 'alert' : 'status'}
        >
          <p>{aviso.texto}</p>
          <button
            type="button"
            className="boton boton--secundario apalancamiento__aviso-cerrar"
            onClick={() => setAviso(null)}
          >
            Entendido
          </button>
        </div>
      )}

      <section
        className="operacion apalancamiento__formulario"
        aria-labelledby={`${idBase}-apertura-titulo`}
      >
        <header className="operacion__cabecera">
          <h3 id={`${idBase}-apertura-titulo`}>Abrir posición apalancada</h3>
          <p>
            Opera {simbolo} con margen aislado. La posición se abre con orden
            de mercado y comisión taker.
          </p>
        </header>

        <form className="operacion__formulario" onSubmit={(evento) => void confirmarApertura(evento)}>
          <div className="operacion__campo">
            <span className="operacion__etiqueta">Lado de la posición</span>
            <div
              className="selector-unidad selector-lado"
              role="group"
              aria-label="Lado de la posición"
            >
              {LADOS.map((opcion) => (
                <button
                  key={opcion}
                  type="button"
                  className={`selector-unidad__boton${
                    lado === opcion ? ' selector-unidad__boton--activo' : ''
                  }`}
                  aria-pressed={lado === opcion}
                  onClick={() => {
                    setLado(opcion)
                    setErrorApertura(null)
                  }}
                >
                  {etiquetaLado(opcion)}
                </button>
              ))}
            </div>
          </div>

          <div className="apalancamiento__campos">
            <div className="operacion__campo">
              <label htmlFor={`${idBase}-margen`}>Margen en USDT</label>
              <div
                className="operacion__control"
                data-invalido={
                  errorFormatoMargen !== null || errorPreview !== null
                    ? 'true'
                    : undefined
                }
              >
                <input
                  id={`${idBase}-margen`}
                  type="text"
                  inputMode="decimal"
                  autoComplete="off"
                  spellCheck={false}
                  placeholder="0,00"
                  value={margenTexto}
                  aria-invalid={
                    errorFormatoMargen !== null || errorPreview !== null
                  }
                  onChange={(evento) => {
                    setMargenTexto(evento.target.value)
                    setErrorApertura(null)
                  }}
                />
                <span className="operacion__sufijo">USDT</span>
              </div>
              <p className="operacion__ayuda">
                Margen aislado que se descuenta del saldo junto con la comisión
                de apertura. Acepta coma o punto decimal.
              </p>
            </div>

            <div className="operacion__campo">
              <label htmlFor={`${idBase}-apalancamiento`}>
                Apalancamiento (1x a 100x)
              </label>
              <div
                className="operacion__control"
                data-invalido={
                  errorFormatoApalancamiento !== null || errorPreview !== null
                    ? 'true'
                    : undefined
                }
              >
                <input
                  id={`${idBase}-apalancamiento`}
                  type="text"
                  inputMode="decimal"
                  autoComplete="off"
                  spellCheck={false}
                  placeholder="10"
                  value={apalancamientoTexto}
                  aria-invalid={
                    errorFormatoApalancamiento !== null ||
                    errorPreview !== null
                  }
                  onChange={(evento) => {
                    setApalancamientoTexto(evento.target.value)
                    setErrorApertura(null)
                  }}
                />
                <span className="operacion__sufijo">x</span>
              </div>
              <p className="operacion__ayuda">
                Multiplica el tamaño de la posición y el riesgo del margen.
              </p>
            </div>
          </div>

          <p className="apalancamiento__riesgo" role="note">
            <strong>Aviso de riesgo:</strong> con apalancamiento puedes perder
            todo el margen aislado y la comisión de apertura si el mark price
            alcanza el precio de liquidación. La liquidación es automática y
            nunca perderás más que ese margen y esa comisión.
          </p>

          {mensajeError !== null && (
            <p className="operacion__error" role="alert">
              {mensajeError}
            </p>
          )}

          <div className="vista-previa" aria-live="polite">
            {preview?.ok === true ? (
              <>
                <dl className="vista-previa__lista">
                  <div>
                    <dt>Lado</dt>
                    <dd>
                      {etiquetaLado(lado)} · {preview.valor.posicion.leverage}x
                    </dd>
                  </div>
                  <div>
                    <dt>Precio mark</dt>
                    <dd>{formatearUsdt(mark.precio ?? 0)} USDT</dd>
                  </div>
                  <div>
                    <dt>Tamaño de la posición</dt>
                    <dd>{formatearUsdt(preview.valor.notional)} USDT</dd>
                  </div>
                  <div>
                    <dt>Cantidad</dt>
                    <dd>
                      {formatearCantidadActivo(preview.valor.posicion.quantity, decimales)}{' '}
                      {codigo}
                    </dd>
                  </div>
                  <div>
                    <dt>Comisión de apertura</dt>
                    <dd>{formatearUsdt(preview.valor.comision)} USDT</dd>
                  </div>
                  <div>
                    <dt>Saldo restante</dt>
                    <dd>{formatearUsdt(preview.valor.saldoRestante)} USDT</dd>
                  </div>
                  <div className="vista-previa__destacado">
                    <dt>Precio de liquidación</dt>
                    <dd className="valor--negativa">
                      {formatearUsdt(preview.valor.precioLiquidacion)} USDT
                    </dd>
                  </div>
                </dl>
                <p className="vista-previa__riesgo">
                  {lado === 'long'
                    ? `Se liquidará automáticamente si el mark price baja hasta ${formatearUsdt(preview.valor.precioLiquidacion)} USDT o menos.`
                    : `Se liquidará automáticamente si el mark price sube hasta ${formatearUsdt(preview.valor.precioLiquidacion)} USDT o más.`}
                </p>
              </>
            ) : (
              <p className="vista-previa__vacia">{textoVacioPreview}</p>
            )}
          </div>

          <button
            type="submit"
            className="boton boton--primario"
            disabled={!puedeConfirmar}
          >
            {guardando ? 'Guardando…' : 'Confirmar apertura'}
          </button>
        </form>
      </section>

      <section
        className="apalancamiento__posiciones"
        aria-labelledby={`${idBase}-posiciones-titulo`}
      >
        <header className="historial__cabecera-seccion">
          <h3 id={`${idBase}-posiciones-titulo`}>Posiciones abiertas</h3>
          <span className="historial__contador">
            {posiciones.length}{' '}
            {posiciones.length === 1 ? 'posición' : 'posiciones'}
          </span>
        </header>

        {posiciones.length === 0 ? (
          <p className="historial__vacio">No hay posiciones abiertas.</p>
        ) : (
          <ul className="posiciones__lista">
            {posiciones.map((posicion) => {
              const pnl =
                mark.precio !== null
                  ? calcularPnL(posicion, mark.precio)
                  : null
              const liquidacion = precioLiquidacion(
                posicion,
                CONFIG_POR_DEFECTO,
              )
              const notional = posicion.margin * posicion.leverage

              return (
                <li key={posicion.id} className="posicion">
                  <div className="posicion__cabecera">
                    <div className="posicion__titulo">
                      <span
                        className={`posicion__lado posicion__lado--${posicion.lado}`}
                      >
                        {etiquetaLado(posicion.lado)}
                      </span>
                      <strong>{posicion.leverage}x</strong>
                      <span className="posicion__simbolo">
                        {posicion.simbolo}
                      </span>
                    </div>
                    <time
                      className="historial__fecha"
                      dateTime={new Date(posicion.timestamp).toISOString()}
                    >
                      {formatearFechaHora(posicion.timestamp)}
                    </time>
                  </div>

                  <dl className="historial__detalles">
                    <div>
                      <dt>Precio de entrada</dt>
                      <dd>{formatearUsdt(posicion.entryPrice)} USDT</dd>
                    </div>
                    <div>
                      <dt>Mark price</dt>
                      <dd>
                        {mark.precio !== null
                          ? `${formatearUsdt(mark.precio)} USDT`
                          : '—'}
                      </dd>
                    </div>
                    <div>
                      <dt>Margen aislado</dt>
                      <dd>{formatearUsdt(posicion.margin)} USDT</dd>
                    </div>
                    <div>
                      <dt>Tamaño de la posición</dt>
                      <dd>{formatearUsdt(notional)} USDT</dd>
                    </div>
                    <div>
                      <dt>Cantidad</dt>
                      <dd>{formatearCantidadActivo(posicion.quantity, decimales)} {codigo}</dd>
                    </div>
                    <div>
                      <dt>PnL no realizado</dt>
                      <dd
                        className={pnl !== null ? claseValor(pnl) : undefined}
                      >
                        {pnl !== null
                          ? `${formatearGanancia(pnl)} USDT`
                          : '—'}
                      </dd>
                    </div>
                    <div>
                      <dt>Precio de liquidación</dt>
                      <dd className="valor--negativa">
                        {formatearUsdt(liquidacion)} USDT
                      </dd>
                    </div>
                  </dl>

                  <p className="posicion__riesgo">
                    {posicion.lado === 'long'
                      ? `Se liquidará si el mark price alcanza ${formatearUsdt(liquidacion)} USDT o menos.`
                      : `Se liquidará si el mark price alcanza ${formatearUsdt(liquidacion)} USDT o más.`}
                  </p>

                  <div
                    className="posicion__acciones"
                    role="group"
                    aria-label={`Cerrar posición ${etiquetaPosicion(posicion)}`}
                  >
                    <button
                      type="button"
                      className="boton boton--peligro"
                      disabled={!puedeOperarMark}
                      onClick={() => cerrarTotal(posicion)}
                    >
                      Cerrar total
                    </button>
                    {FRACCIONES.map((fraccion) => (
                      <button
                        key={fraccion.valor}
                        type="button"
                        className="boton boton--secundario"
                        disabled={!puedeOperarMark}
                        onClick={() =>
                          cerrarFraccion(posicion, fraccion.valor)
                        }
                      >
                        {fraccion.etiqueta}
                      </button>
                    ))}
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </section>

      {mostrarHistorial && <section
        className="historial"
        aria-labelledby={`${idBase}-historial-titulo`}
      >
        <header className="historial__cabecera-seccion">
          <h3 id={`${idBase}-historial-titulo`}>
            Historial de operaciones apalancadas
          </h3>
          <span className="historial__contador">
            {operacionesApalancadas.length}{' '}
            {operacionesApalancadas.length === 1
              ? 'operación'
              : 'operaciones'}
          </span>
        </header>

        {operacionesRecientes.length === 0 ? (
          <p className="historial__vacio">
            Aún no hay operaciones apalancadas.
          </p>
        ) : (
          <ol className="historial__lista">
            {operacionesRecientes.map((operacion, indice) => (
              <DetalleOperacionApalancada
                key={`${operacion.timestamp}-${operacion.tipo}-${operacion.posicion.id}-${indice}`}
                operacion={operacion}
              />
            ))}
          </ol>
        )}
      </section>}
    </div>
  )
}
