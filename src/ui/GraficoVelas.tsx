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
import type { SimboloActivo } from '../data/activos'
import { traducir } from '../i18n'
import type { Idioma } from '../i18n'

type Props = {
  velas: Vela[]
  intervalo: IntervaloVela
  simbolo?: SimboloActivo
  locale: string
  idioma: Idioma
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

function mismaVela(a: Vela, b: Vela): boolean {
  return (
    a.time === b.time &&
    a.open === b.open &&
    a.high === b.high &&
    a.low === b.low &&
    a.close === b.close
  )
}

function esActualizacionDeLaUltimaVela(
  anteriores: Vela[],
  actuales: Vela[],
): boolean {
  if (anteriores.length === 0) {
    return false
  }

  if (
    actuales.length < anteriores.length ||
    actuales.length > anteriores.length + 1
  ) {
    return false
  }

  const ultimaAnterior = anteriores[anteriores.length - 1]
  const ultimaActual = actuales[actuales.length - 1]

  if (actuales.length === anteriores.length) {
    if (ultimaActual.time !== ultimaAnterior.time) {
      return false
    }
  } else if (ultimaActual.time <= ultimaAnterior.time) {
    return false
  }

  const limite =
    actuales.length === anteriores.length
      ? anteriores.length - 1
      : anteriores.length

  for (let i = 0; i < limite; i += 1) {
    if (!mismaVela(anteriores[i], actuales[i])) {
      return false
    }
  }

  return true
}

function formatearCruceLocal(time: Time, locale: string): string {
  const fecha = fechaLocalDeTime(time)

  if (!fecha) {
    return ''
  }

  return new Intl.DateTimeFormat(locale, {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  }).format(fecha)
}

export function GraficoVelas({
  velas,
  intervalo,
  simbolo = 'BTCUSDT',
  locale,
  idioma,
}: Props) {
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
        background: { type: ColorType.Solid, color: '#101a16' },
        textColor: '#aab8b0',
        attributionLogo: true,
        fontFamily: "'Inter', system-ui, sans-serif",
        fontSize: 12,
      },
      grid: {
        vertLines: { color: 'rgba(170, 184, 176, 0.08)' },
        horzLines: { color: 'rgba(170, 184, 176, 0.08)' },
      },
      rightPriceScale: {
        borderColor: 'rgba(170, 184, 176, 0.22)',
      },
      timeScale: {
        borderColor: 'rgba(170, 184, 176, 0.22)',
        timeVisible: true,
        secondsVisible: false,
        tickMarkFormatter: (
          time: Time,
          tipo: TickMarkType,
          _locale: string,
        ) =>
          formatearTickLocal(time, tipo, locale),
      },
      localization: {
        locale,
        timeFormatter: (time: Time) => formatearCruceLocal(time, locale),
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
  }, [locale, simbolo])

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
    const rangoVisible = chart.timeScale().getVisibleLogicalRange()

    if (datos.length === 0) {
      serie.setData([])
      velasAnterioresRef.current = []
      intervaloAnteriorRef.current = intervalo
      return
    }

    if (cambioIntervalo || anteriores.length === 0) {
      serie.setData(datos)
      chart.timeScale().fitContent()
    } else if (esActualizacionDeLaUltimaVela(anteriores, velas)) {
      serie.update(datos[datos.length - 1])
    } else {
      // Tras una reconexión llegan velas antiguas corregidas o huecos
      // rellenos: se reemplazan los datos sin tocar el zoom del usuario.
      serie.setData(datos)

      if (rangoVisible) {
        chart.timeScale().setVisibleLogicalRange(rangoVisible)
      }
    }

    velasAnterioresRef.current = velas
    intervaloAnteriorRef.current = intervalo
  }, [velas, intervalo])

  return (
    <div
      ref={contenedorRef}
      className="grafico__lienzo"
      aria-label={traducir('Gráfico de velas de {simbolo} spot', idioma, {
        simbolo,
      })}
    />
  )
}
