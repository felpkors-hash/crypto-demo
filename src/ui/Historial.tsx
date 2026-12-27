import { useMemo, useState } from 'react'
import { ACTIVOS, obtenerActivo } from '../data/activos'
import { useCarteraApp } from '../data/contextoCartera'
import {
  formatearCantidadActivo,
  formatearFechaHora,
  formatearGanancia,
  formatearUsdt,
} from './formato'
import { claseValor } from './mensajes'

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
        etiqueta: op.tipo === 'compra' ? 'Compra Spot' : 'Venta Spot',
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
            ? 'Apertura apalancada'
            : op.tipo === 'cierre'
              ? 'Cierre total'
              : op.tipo === 'cierre-parcial'
                ? 'Cierre parcial'
                : 'Liquidación'
        const detalle =
          op.tipo === 'apertura'
            ? `${op.posicion.lado === 'long' ? 'Long' : 'Short'} ${op.posicion.leverage}x · margen ${formatearUsdt(op.posicion.margin)} USDT`
            : `${op.posicion.lado === 'long' ? 'Long' : 'Short'} ${op.posicion.leverage}x · ${formatearUsdt(op.tipo === 'liquidacion' ? op.precioMark : op.resultado.precio)} USDT`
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
  }, [estado.operaciones, estado.operacionesApalancadas])
  const filtrados = movimientos.filter(
    (m) =>
      (tipo === 'todos' || m.tipo === tipo) &&
      (simbolo === 'todos' || m.simbolo === simbolo),
  )

  return (
    <main className="app-content">
      <header className="screen-heading">
        <p className="screen-kicker">Actividad de cartera</p>
        <h1>Historial</h1>
      </header>
      <section className="screen-card">
        <div className="history-filters">
          <label>
            Tipo
            <select
              value={tipo}
              onChange={(event) => setTipo(event.target.value as FiltroTipo)}
            >
              <option value="todos">Todos los movimientos</option>
              <option value="spot">Spot</option>
              <option value="apalancamiento">Apalancamiento</option>
            </select>
          </label>
          <label>
            Activo
            <select
              value={simbolo}
              onChange={(event) => setSimbolo(event.target.value)}
            >
              <option value="todos">Todos los activos</option>
              {ACTIVOS.map((activo) => (
                <option key={activo.simbolo} value={activo.simbolo}>
                  {activo.codigo}
                </option>
              ))}
            </select>
          </label>
          <span className="muted">
            {filtrados.length}{' '}
            {filtrados.length === 1 ? 'movimiento' : 'movimientos'}
          </span>
        </div>
        {filtrados.length === 0 ? (
          <p className="empty-state">
            No hay movimientos que coincidan con estos filtros.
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
                        Resultado: {formatearGanancia(movimiento.resultado)} USDT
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
