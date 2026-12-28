import { useState } from 'react'
import { ACTIVOS } from '../data/activos'
import type { SimboloActivo } from '../data/activos'
import { INTERVALOS_VELA } from '../data/binance'
import { useAhora } from '../data/contextoReloj'
import { useMercadoApp } from '../data/contextoMercado'
import { obtenerPrecioVigente } from '../data/precios'
import type { IntervaloVela } from '../data/tipos'
import { useVelas } from '../data/useVelas'
import { GraficoVelas } from './GraficoVelas'
import { formatearPrecio } from './formato'
import { useIdioma } from './contextoIdioma'
import { traducirMensaje } from '../i18n'
import './PantallaMercado.css'

type Props = {
  simbolo: SimboloActivo
  idTitulo?: string
}

export function GraficoActivo({
  simbolo,
  idTitulo = 'grafico-activo-titulo',
}: Props) {
  const { spot, mark } = useMercadoApp()
  const ahora = useAhora()
  const [intervalo, setIntervalo] = useState<IntervaloVela>('1m')
  const { idioma, t } = useIdioma()
  const activo = ACTIVOS.find((item) => item.simbolo === simbolo) ?? ACTIVOS[0]
  const precioSpotVigente = obtenerPrecioVigente(spot[simbolo], ahora)
  const precioMarkVigente = obtenerPrecioVigente(mark[simbolo], ahora)
  const velas = useVelas(intervalo, simbolo)

  return (
    <section className="grafico screen-chart" aria-labelledby={idTitulo}>
      <header className="grafico__cabecera">
        <div>
          <h2 id={idTitulo}>{activo.par}</h2>
          <p className="grafico__subtitulo">
            {t('Precio spot:')}{' '}
            {precioSpotVigente === null
              ? '—'
              : `${formatearPrecio(precioSpotVigente)} USDT`}
            <span className="chart-sub-sep" aria-hidden="true">
              ·
            </span>
            {t('Mark price:')}{' '}
            {precioMarkVigente === null
              ? '—'
              : `${formatearPrecio(precioMarkVigente)} USDT`}
          </p>
        </div>
        <div className="grafico__controles">
          <div
            className="intervalos"
            role="group"
            aria-label={t('Intervalo de velas')}
          >
            {INTERVALOS_VELA.map((valor) => (
              <button
                key={valor}
                type="button"
                className={`intervalos__boton${
                  valor === intervalo ? ' intervalos__boton--activo' : ''
                }`}
                aria-pressed={valor === intervalo}
                onClick={() => setIntervalo(valor)}
              >
                {valor}
              </button>
            ))}
          </div>
        </div>
      </header>
      <div className="grafico__cuerpo">
        <GraficoVelas
          velas={velas.velas}
          intervalo={intervalo}
          simbolo={simbolo}
          locale={idioma === 'pt-BR' ? 'pt-BR' : 'es-ES'}
          idioma={idioma}
        />
        {velas.estadoCarga === 'cargando' && (
          <div className="grafico__overlay" role="status">
            {t('Cargando velas de {codigo}…', { codigo: activo.codigo })}
          </div>
        )}
        {velas.estadoCarga === 'error' && (
          <div className="grafico__overlay" role="alert">
            <p>{traducirMensaje(velas.error ?? '', idioma)}</p>
            <button
              type="button"
              className="grafico__reintentar"
              onClick={velas.reintentar}
            >
              {t('Reintentar')}
            </button>
          </div>
        )}
      </div>
    </section>
  )
}
