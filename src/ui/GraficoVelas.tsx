import { useEffect, useRef } from 'react'
import {
  CandlestickSeries,
  ColorType,
  CrosshairMode,
  TickMarkType,
  createChart,
} from 'lightweight-charts'
import type {
  IChartApi,
  ISeriesApi,
  Time,
  UTCTimestamp,
} from 'lightweight-charts'
import type { IntervaloVela, Vela } from '../data/tipos'

type Props = {
  velas: Vela[]
  intervalo: IntervaloVela
}

function fechaLocalDeTime(time: Time): Date | null {
  if (typeof time === 'number') {
    return new Date(time * 1000)
  }

  if (typeof time === 'string') {
    const fecha = new Date(`${time}T00:00:00`)
    return Number.isNaN(fecha.getTime()) ? null : fecha
  }

  return new Date(time.year, time.month - 1, time.day)
}

function formatearTickLocal(
  time: Time,
  tipo: TickMarkType,
  locale: string,
): string {
  const fecha = fechaLocalDeTime(time)

  if (!fecha) {
    return ''
  }

  const idioma = locale || 'es-ES'

  switch (tipo) {
    case TickMarkType.Year:
      return new Intl.DateTimeFormat(idioma, { year: 'numeric' }).format(fecha)
    case TickMarkType.Month:
      return new Intl.DateTimeFormat(idioma, { month: 'short' }).format(fecha)
    case TickMarkType.DayOfMonth:
      return new Intl.DateTimeFormat(idioma, { day: 'numeric' }).format(fecha)
    case TickMarkType.Time:
      return new Intl.DateTimeFormat(idioma, {
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
      }).format(fecha)
    case TickMarkType.TimeWithSeconds:
      return new Intl.DateTimeFormat(idioma, {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false,
      }).format(fecha)
    default:
      return new Intl.DateTimeFormat(idioma, {
        day: '2-digit',
        month: '2-digit',
      }).format(fecha)
  }
}

function formatearCruceLocal(time: Time): string {
  const fecha = fechaLocalDeTime(time)

  if (!fecha) {
    return ''
  }

  return new Intl.DateTimeFormat('es-ES', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  }).format(fecha)
}

export function GraficoVelas({ velas, intervalo }: Props) {
  const contenedorRef = useRef<HTMLDivElement | null>(null)
  const chartRef = useRef<IChartApi | null>(null)
  const serieRef = useRef<ISeriesApi<'Candlestick'> | null>(null)
  const velasAnterioresRef = useRef<Vela[]>([])
  const intervaloAnteriorRef = useRef<IntervaloVela | null>(null)

  useEffect(() => {
    const contenedor = contenedorRef.current

    if (!contenedor) {
      return
    }

    const chart = createChart(contenedor, {
      autoSize: true,
      layout: {
        background: { type: ColorType.Solid, color: '#0a1118' },
        textColor: '#8fa6bc',
        attributionLogo: true,
        fontFamily: "'Inter', system-ui, sans-serif",
        fontSize: 12,
      },
      grid: {
        vertLines: { color: 'rgba(125, 153, 179, 0.08)' },
        horzLines: { color: 'rgba(125, 153, 179, 0.08)' },
      },
      rightPriceScale: {
        borderColor: 'rgba(125, 153, 179, 0.22)',
      },
      timeScale: {
        borderColor: 'rgba(125, 153, 179, 0.22)',
        timeVisible: true,
        secondsVisible: false,
        tickMarkFormatter: formatearTickLocal,
      },
      localization: {
        locale: 'es-ES',
        timeFormatter: formatearCruceLocal,
      },
      crosshair: {
        mode: CrosshairMode.Normal,
      },
    })

    const serie = chart.addSeries(CandlestickSeries, {
      upColor: '#22c55e',
      downColor: '#ef4444',
      borderVisible: false,
      wickUpColor: '#22c55e',
      wickDownColor: '#ef4444',
      priceFormat: {
        type: 'price',
        precision: 2,
        minMove: 0.01,
      },
    })

    chartRef.current = chart
    serieRef.current = serie

    return () => {
      chart.remove()
      chartRef.current = null
      serieRef.current = null
      velasAnterioresRef.current = []
      intervaloAnteriorRef.current = null
    }
  }, [])

  useEffect(() => {
    const chart = chartRef.current
    const serie = serieRef.current

    if (!chart || !serie) {
      return
    }

    const datos = velas.map((vela) => ({
      time: vela.time as UTCTimestamp,
      open: vela.open,
      high: vela.high,
      low: vela.low,
      close: vela.close,
    }))

    const anteriores = velasAnterioresRef.current
    const cambioIntervalo = intervaloAnteriorRef.current !== intervalo

    if (datos.length === 0) {
      serie.setData([])
      velasAnterioresRef.current = []
      intervaloAnteriorRef.current = intervalo
      return
    }

    const prefijoIgual =
      anteriores.length > 0 &&
      datos.length >= anteriores.length &&
      anteriores.every((vela, i) => vela.time === velas[i].time)

    if (cambioIntervalo || anteriores.length === 0) {
      serie.setData(datos)
      chart.timeScale().fitContent()
    } else if (prefijoIgual && datos.length - anteriores.length <= 1) {
      serie.update(datos[datos.length - 1])
    } else {
      serie.setData(datos)
    }

    velasAnterioresRef.current = velas
    intervaloAnteriorRef.current = intervalo
  }, [velas, intervalo])

  return (
    <div
      ref={contenedorRef}
      className="grafico__lienzo"
      aria-label="Gráfico de velas de BTCUSDT spot"
    />
  )
}
