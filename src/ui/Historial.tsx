import { useMemo, useState } from 'react'
import { ACTIVOS, obtenerActivo } from '../data/activos'
import { useCarteraApp } from '../data/contextoCartera'
import {
  formatearCantidadActivo,
  formatearFechaHora,
  formatearGanancia,
  formatearNumero,
  formatearUsdt,
} from './formato'
import { claseValor } from './mensajes'
import { useIdioma } from './contextoIdioma'

type FiltroTipo = 'todos' | 'spot' | 'apalancamiento'
type TonoMovimiento = 'compra' | 'venta' | 'apertura' | 'cierre' | 'liquidacion'
type Movimiento = {
  timestamp: number
  simbolo: string
  tipo: FiltroTipo
  tono: TonoMovimiento
  etiqueta: string
  detalle: string
  valor?: number
  resultado?: number
  clave: string
}

export function Historial() {
  const { estado } = useCarteraApp()
  const { t } = useIdioma()
  const [tipo, setTipo] = useState<FiltroTipo>('todos')
  const [simbolo, setSimbolo] = useState('todos')
  const movimientos = useMemo(() => {
    const spot: Movimiento[] = estado.operaciones.map((op, indice) => {
      const activo = obtenerActivo(op.simbolo)
      const cantidad = formatearCantidadActivo(
        op.cantidad,
        activo?.decimalesCantidad ?? 8,
      )
      return {
        timestamp: op.timestamp,
        simbolo: op.simbolo,
        tipo: 'spot',
        tono: op.tipo,
        etiqueta: t(op.tipo === 'compra' ? 'Compra Spot' : 'Venta Spot'),
        detalle: `${cantidad} ${activo?.codigo ?? op.simbolo} · ${formatearUsdt(op.precio)} USDT`,
        valor: op.tipo === 'compra' ? -op.totalPagado : op.importeNeto,
        resultado: op.tipo === 'venta' ? op.gananciaRealizada : undefined,
        clave: `spot-${op.timestamp}-${indice}`,
      }
    })
    const apalancadas: Movimiento[] = estado.operacionesApalancadas.map(
      (op, indice) => {
        const resultado =
          op.tipo === 'apertura' ? undefined : op.resultado.pnlNeto
        const tono: TonoMovimiento =
          op.tipo === 'liquidacion'
            ? 'liquidacion'
            : op.tipo === 'apertura'
              ? 'apertura'
              : 'cierre'
        const etiqueta =
          op.tipo === 'apertura'
            ? t('Apertura apalancada')
            : op.tipo === 'cierre'
              ? t('Cierre total')
              : op.tipo === 'cierre-parcial'
                ? t('Cierre parcial')
                : t('Liquidación')
        const lado = op.posicion.lado === 'long' ? 'Long' : 'Short'
        const detalle =
          op.tipo === 'apertura'
            ? t(
                lado === 'Long'
                  ? 'Long {leverage}x · margen {margin} USDT'
                  : 'Short {leverage}x · margen {margin} USDT',
                {
                leverage: op.posicion.leverage,
                margin: formatearUsdt(op.posicion.margin),
                },
              )
            : t(
                lado === 'Long'
                  ? 'Long {leverage}x · {price} USDT'
                  : 'Short {leverage}x · {price} USDT',
                {
                leverage: op.posicion.leverage,
                price: formatearUsdt(
                  op.tipo === 'liquidacion'
                    ? op.precioMark
                    : op.resultado.precio,
                ),
                },
              )
        return {
          timestamp: op.timestamp,
          simbolo: op.posicion.simbolo,
          tipo: 'apalancamiento',
          tono,
          etiqueta,
          detalle,
          resultado,
          clave: `lev-${op.timestamp}-${indice}`,
        }
      },
    )
    return [...spot, ...apalancadas].sort((a, b) => b.timestamp - a.timestamp)
  }, [estado.operaciones, estado.operacionesApalancadas, t])
  const filtrados = movimientos.filter(
    (m) =>
      (tipo === 'todos' || m.tipo === tipo) &&
      (simbolo === 'todos' || m.simbolo === simbolo),
  )

  return (
    <main className="app-content">
      <header className="screen-heading">
        <p className="screen-kicker">{t('Actividad de cartera')}</p>
        <h1>{t('Historial')}</h1>
      </header>
      <section className="screen-card">
        <div className="history-filters">
          <label>
            {t('Tipo')}
            <select
              value={tipo}
              onChange={(event) => setTipo(event.target.value as FiltroTipo)}
            >
              <option value="todos">{t('Todos los movimientos')}</option>
              <option value="spot">Spot</option>
              <option value="apalancamiento">{t('Apalancamiento')}</option>
            </select>
          </label>
          <label>
            {t('Activo')}
            <select
              value={simbolo}
              onChange={(event) => setSimbolo(event.target.value)}
            >
              <option value="todos">{t('Todos los activos')}</option>
              {ACTIVOS.map((activo) => (
                <option key={activo.simbolo} value={activo.simbolo}>
                  {activo.codigo}
                </option>
              ))}
            </select>
          </label>
          <span className="muted">
            {formatearNumero(filtrados.length)}{' '}
            {t(filtrados.length === 1 ? 'movimiento' : 'movimientos')}
          </span>
        </div>
        {filtrados.length === 0 ? (
          <p className="empty-state">
            {t('No hay movimientos que coincidan con estos filtros.')}
          </p>
        ) : (
          <ol className="all-history">
            {filtrados.map((movimiento) => {
              const activo = obtenerActivo(movimiento.simbolo)
              return (
                <li key={movimiento.clave}>
                  <span
                    className={`history-dot history-dot--${movimiento.tono}`}
                    aria-hidden="true"
                  />
                  <div className="all-history__body">
                    <div className="all-history__heading">
                      <strong>{movimiento.etiqueta}</strong>
                      <span>{activo?.codigo ?? movimiento.simbolo}</span>
                    </div>
                    <p>{movimiento.detalle}</p>
                    {movimiento.resultado !== undefined && (
                      <small className={claseValor(movimiento.resultado)}>
                        {t('Resultado:')} {formatearGanancia(movimiento.resultado)} USDT
                      </small>
                    )}
                  </div>
                  <time dateTime={new Date(movimiento.timestamp).toISOString()}>
                    {formatearFechaHora(movimiento.timestamp)}
                  </time>
                </li>
              )
            })}
          </ol>
        )}
      </section>
    </main>
  )
}
