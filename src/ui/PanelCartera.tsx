import { useId, useState } from 'react'
import { SIMBOLO } from '../data/activos'
import { useCarteraApp } from '../data/contextoCartera'
import { valorarCarteraUnificada } from '../data/carteraUnificada'
import type { OperacionLiquidacion } from '../data/carteraUnificada'
import {
  formatearCantidadBtc,
  formatearGanancia,
  formatearUsdt,
} from './formato'
import { claseValor, explicarLiquidacion, mensajeErrorApalancado } from './mensajes'
import { PanelApalancamiento } from './PanelApalancamiento'
import { PanelSpot } from './PanelSpot'
import './PanelCartera.css'
import { traducirMensaje } from '../i18n'
import { useIdioma } from './contextoIdioma'

type Pestana = 'spot' | 'apalancamiento'

function claveLiquidacion(operacion: OperacionLiquidacion): string {
  return `${operacion.posicion.id}:${operacion.timestamp}`
}

export function PanelCartera() {
  const idBase = useId()
  const { idioma, t } = useIdioma()
  const {
    estado,
    spot: preciosSpot,
    mark: preciosMark,
    ahora,
    guardando,
    cargandoCartera,
    comprar,
    vender,
    abrir,
    cerrar,
    cerrarParcial,
    reiniciar,
  } = useCarteraApp()
  const spot = preciosSpot[SIMBOLO]
  const markActual = preciosMark[SIMBOLO]
  const [pestana, setPestana] = useState<Pestana>('spot')
  const [confirmandoReinicio, setConfirmandoReinicio] = useState(false)
  const [errorReinicio, setErrorReinicio] = useState<string | null>(null)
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
    { spot: preciosSpot, mark: preciosMark },
    ahora,
  )

  async function confirmarReinicio(): Promise<void> {
    const resultado = await reiniciar()
    if (!resultado.ok) {
      setErrorReinicio(mensajeErrorApalancado(resultado.error))
      return
    }
    setErrorReinicio(null)
    setVersionReinicio((version) => version + 1)
    setLiquidacionesVistas(new Set())
    setConfirmandoReinicio(false)
  }

  return (
    <section className="cartera" aria-labelledby={`${idBase}-titulo`}>
      <header className="cartera__cabecera">
        <div className="cartera__titulo">
          <p className="cartera__etiqueta">
            {t('Spot sin apalancamiento y futuros con margen aislado')}
          </p>
          <h2 id={`${idBase}-titulo`}>{t('Mi cartera BTC')}</h2>
          <p className="cartera__subtitulo">
            {t(
              'Cartera demostrativa con saldo ficticio compartido en USDT. Las operaciones Spot y apalancadas se guardan en este navegador.',
            )}
          </p>
        </div>

        <div className="cartera__reinicio">
          {!confirmandoReinicio ? (
            <button
              type="button"
              className="boton boton--peligro"
              onClick={() => setConfirmandoReinicio(true)}
            >
              {t('Reiniciar cartera')}
            </button>
          ) : (
            <div className="cartera__confirmacion" role="alert">
              <p>
                {t(
                  '¿Reiniciar la cartera? Se restaurarán 10.000 USDT y se borrarán los activos Spot, las posiciones apalancadas y todos los historiales.',
                )}
              </p>
              <div className="cartera__confirmacion-acciones">
                <button
                  type="button"
                  className="boton boton--peligro"
                  disabled={guardando || cargandoCartera}
                  onClick={() => void confirmarReinicio()}
                >
                  {guardando ? t('Guardando…') : t('Sí, reiniciar')}
                </button>
                <button
                  type="button"
                  className="boton boton--secundario"
                  onClick={() => {
                    setConfirmandoReinicio(false)
                    setErrorReinicio(null)
                  }}
                >
                  {t('Cancelar')}
                </button>
              </div>
              {errorReinicio !== null && (
                <p className="operacion__error" role="alert">
                  {traducirMensaje(errorReinicio, idioma)}
                </p>
              )}
            </div>
          )}
        </div>
      </header>

      <dl className="cartera__resumen" aria-label={t('Resumen de la cartera')}>
        <div className="cartera__metrica">
          <dt>{t('Saldo disponible')}</dt>
          <dd>
            {formatearUsdt(cartera.saldo)}{' '}
            <span className="cartera__unidad">USDT</span>
          </dd>
        </div>
        <div className="cartera__metrica">
          <dt>{t('BTC en cartera')}</dt>
          <dd>
            {formatearCantidadBtc(cantidadBtc)}{' '}
            <span className="cartera__unidad">BTC</span>
          </dd>
        </div>
        <div className="cartera__metrica">
          <dt>{t('Valor de los BTC')}</dt>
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
          <dt>{t('PnL Spot')}</dt>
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
          <dt>{t('Valor de las posiciones')}</dt>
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
          <dt>{t('PnL apalancado')}</dt>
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
          <dt>{t('Valor total')}</dt>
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
            <strong>{t('Liquidación automática')}</strong>
            <ul>
              {liquidaciones.map((liquidacion, indice) => (
                <li
                  key={`${liquidacion.posicion.id}-${liquidacion.timestamp}-${indice}`}
                >
                  {traducirMensaje(
                    explicarLiquidacion(liquidacion),
                    idioma,
                  )}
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
            {t('Entendido')}
          </button>
        </div>
      )}

      <div
        className="cartera__pestanas"
        role="tablist"
        aria-label={t('Secciones de la cartera')}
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
          {t('Spot')}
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
          {t('Apalancamiento')}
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
          guardando={guardando}
          cargandoCartera={cargandoCartera}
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
          guardando={guardando}
          cargandoCartera={cargandoCartera}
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
