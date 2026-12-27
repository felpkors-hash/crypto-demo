import { useEffect, useId, useRef, useState } from 'react'
import { SIMBOLO } from '../data/binance'
import { obtenerBloqueoOperacion } from '../data/precios'
import type { PrecioEnVivo } from '../data/tipos'
import { useCartera } from '../data/useCartera'
import { valorarCarteraUnificada } from '../data/carteraUnificada'
import type { OperacionLiquidacion } from '../data/carteraUnificada'
import {
  formatearCantidadBtc,
  formatearGanancia,
  formatearUsdt,
} from './formato'
import { claseValor, explicarLiquidacion } from './mensajes'
import { PanelApalancamiento } from './PanelApalancamiento'
import { PanelSpot } from './PanelSpot'
import './PanelCartera.css'

type Props = {
  spot: PrecioEnVivo
  mark?: PrecioEnVivo
  ahora: number
}

type Pestana = 'spot' | 'apalancamiento'

const MARK_DESCONECTADO: PrecioEnVivo = {
  precio: null,
  actualizadoEn: null,
  estado: 'desconectado',
  intentosReconexion: 0,
}

function claveLiquidacion(operacion: OperacionLiquidacion): string {
  return `${operacion.posicion.id}:${operacion.timestamp}`
}

export function PanelCartera({ spot, mark, ahora }: Props) {
  const idBase = useId()
  const {
    estado,
    comprar,
    vender,
    abrir,
    cerrar,
    cerrarParcial,
    liquidarPorMark,
    reiniciar,
  } = useCartera()
  const markActual = mark ?? MARK_DESCONECTADO
  const [pestana, setPestana] = useState<Pestana>('spot')
  const [confirmandoReinicio, setConfirmandoReinicio] = useState(false)
  const [versionReinicio, setVersionReinicio] = useState(0)
  const [liquidacionesVistas, setLiquidacionesVistas] = useState<
    Set<string>
  >(
    () =>
      new Set(
        estado.operacionesApalancadas
          .filter(
            (operacion): operacion is OperacionLiquidacion =>
              operacion.tipo === 'liquidacion' &&
              operacion.origen === 'automatica',
          )
          .map(claveLiquidacion),
      ),
  )
  const ultimoMarkEvaluado = useRef<string | null>(null)

  const claveMark =
    markActual.precio !== null && markActual.actualizadoEn !== null
      ? `${markActual.actualizadoEn}:${markActual.precio}`
      : null

  useEffect(() => {
    if (claveMark === null) {
      return
    }

    if (ultimoMarkEvaluado.current === claveMark) {
      return
    }

    if (obtenerBloqueoOperacion(markActual, ahora) !== null) {
      return
    }

    ultimoMarkEvaluado.current = claveMark
    liquidarPorMark(markActual, ahora)
  }, [claveMark, markActual, ahora, liquidarPorMark])

  const { cartera } = estado
  const liquidacionesAutomaticas = estado.operacionesApalancadas.filter(
    (operacion): operacion is OperacionLiquidacion =>
      operacion.tipo === 'liquidacion' && operacion.origen === 'automatica',
  )
  const liquidaciones = liquidacionesAutomaticas.filter(
    (operacion) => !liquidacionesVistas.has(claveLiquidacion(operacion)),
  )
  const activoBtc = cartera.activos.find(
    (activo) => activo.simbolo === SIMBOLO,
  )
  const cantidadBtc = activoBtc?.cantidad ?? 0
  const valoracion = valorarCarteraUnificada(
    estado,
    spot.precio,
    markActual.precio,
  )

  function confirmarReinicio(): void {
    reiniciar()
    setVersionReinicio((version) => version + 1)
    setLiquidacionesVistas(new Set())
    setConfirmandoReinicio(false)
  }

  return (
    <section className="cartera" aria-labelledby={`${idBase}-titulo`}>
      <header className="cartera__cabecera">
        <div className="cartera__titulo">
          <p className="cartera__etiqueta">
            Spot sin apalancamiento y futuros con margen aislado
          </p>
          <h2 id={`${idBase}-titulo`}>Mi cartera BTC</h2>
          <p className="cartera__subtitulo">
            Cartera demostrativa con saldo ficticio compartido en USDT. Las
            operaciones Spot y apalancadas se guardan en este navegador.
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
                ¿Reiniciar la cartera? Se restaurarán 10.000 USDT y se borrarán
                los activos Spot, las posiciones apalancadas y todos los
                historiales.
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
            {valoracion.valorSpot !== null ? (
              <>
                {formatearUsdt(valoracion.valorSpot)}{' '}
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
              valoracion.gananciaSpotNoRealizada !== null
                ? claseValor(valoracion.gananciaSpotNoRealizada)
                : undefined
            }
          >
            {valoracion.gananciaSpotNoRealizada !== null
              ? `${formatearGanancia(valoracion.gananciaSpotNoRealizada)} USDT`
              : '—'}
          </dd>
        </div>
        <div className="cartera__metrica">
          <dt>Valor de las posiciones</dt>
          <dd>
            {valoracion.valorPosiciones !== null ? (
              <>
                {formatearUsdt(valoracion.valorPosiciones)}{' '}
                <span className="cartera__unidad">USDT</span>
              </>
            ) : (
              '—'
            )}
          </dd>
        </div>
        <div className="cartera__metrica">
          <dt>PnL de las posiciones</dt>
          <dd
            className={
              valoracion.pnlPosiciones !== null
                ? claseValor(valoracion.pnlPosiciones)
                : undefined
            }
          >
            {valoracion.pnlPosiciones !== null
              ? `${formatearGanancia(valoracion.pnlPosiciones)} USDT`
              : '—'}
          </dd>
        </div>
        <div className="cartera__metrica">
          <dt>Valor total</dt>
          <dd>
            {valoracion.valorTotal !== null ? (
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

      {liquidaciones.length > 0 && (
        <div className="cartera__liquidaciones" role="alert">
          <div className="cartera__liquidaciones-texto">
            <strong>Liquidación automática</strong>
            <ul>
              {liquidaciones.map((liquidacion, indice) => (
                <li
                  key={`${liquidacion.posicion.id}-${liquidacion.timestamp}-${indice}`}
                >
                  {explicarLiquidacion(liquidacion)}
                </li>
              ))}
            </ul>
          </div>
          <button
            type="button"
            className="boton boton--secundario"
            onClick={() =>
              setLiquidacionesVistas(
                new Set(liquidacionesAutomaticas.map(claveLiquidacion)),
              )
            }
          >
            Entendido
          </button>
        </div>
      )}

      <div
        className="cartera__pestanas"
        role="tablist"
        aria-label="Secciones de la cartera"
      >
        <button
          type="button"
          role="tab"
          id={`${idBase}-tab-spot`}
          className={`cartera__pestana${
            pestana === 'spot' ? ' cartera__pestana--activa' : ''
          }`}
          aria-selected={pestana === 'spot'}
          aria-controls={`${idBase}-panel-spot`}
          onClick={() => setPestana('spot')}
        >
          Spot
        </button>
        <button
          type="button"
          role="tab"
          id={`${idBase}-tab-apalancamiento`}
          className={`cartera__pestana${
            pestana === 'apalancamiento' ? ' cartera__pestana--activa' : ''
          }`}
          aria-selected={pestana === 'apalancamiento'}
          aria-controls={`${idBase}-panel-apalancamiento`}
          onClick={() => setPestana('apalancamiento')}
        >
          Apalancamiento
        </button>
      </div>

      <div
        className="cartera__panel"
        role="tabpanel"
        id={`${idBase}-panel-spot`}
        aria-labelledby={`${idBase}-tab-spot`}
        hidden={pestana !== 'spot'}
      >
        <PanelSpot
          key={`spot-${versionReinicio}`}
          estado={estado}
          spot={spot}
          ahora={ahora}
          comprar={comprar}
          vender={vender}
        />
      </div>

      <div
        className="cartera__panel"
        role="tabpanel"
        id={`${idBase}-panel-apalancamiento`}
        aria-labelledby={`${idBase}-tab-apalancamiento`}
        hidden={pestana !== 'apalancamiento'}
      >
        <PanelApalancamiento
          key={`apalancamiento-${versionReinicio}`}
          estado={estado}
          mark={markActual}
          ahora={ahora}
          abrir={abrir}
          cerrar={cerrar}
          cerrarParcial={cerrarParcial}
        />
      </div>
    </section>
  )
}
