import { ACTIVOS } from '../data/activos'
import type { SimboloActivo } from '../data/activos'

export type Ruta =
  | { nombre: 'mercados' }
  | { nombre: 'mercado'; simbolo: SimboloActivo }
  | {
      nombre: 'operar'
      simbolo?: SimboloActivo
      accion?: 'comprar' | 'vender'
    }
  | { nombre: 'cartera'; seccion: 'resumen' | 'seguimiento' | 'actividad' }
  | { nombre: 'herramientas' }
  | { nombre: 'perfil' }
  | { nombre: 'informacion' }
  | { nombre: 'privacidad' }
  | { nombre: 'terminos' }
  | { nombre: 'no-encontrada' }

export type RutaResuelta =
  | { ruta: Ruta; redirigirA?: undefined }
  | { ruta: Ruta; redirigirA: string }

export function normalizarSimbolo(valor: string): SimboloActivo | null {
  const normalizado = valor.trim().toUpperCase()
  if (normalizado === '') {
    return null
  }

  const activo = ACTIVOS.find(
    (item) =>
      item.simbolo === normalizado || item.codigo === normalizado,
  )

  return activo?.simbolo ?? null
}

export function rutaAUrl(ruta: Ruta): string {
  switch (ruta.nombre) {
    case 'mercados':
      return '/'
    case 'mercado': {
      const activo = ACTIVOS.find((item) => item.simbolo === ruta.simbolo)
      return `/mercados/${(activo?.codigo ?? ruta.simbolo).toLowerCase()}`
    }
    case 'operar':
      return `${ruta.simbolo === undefined ? '/operar' : `/operar/${ruta.simbolo.toLowerCase()}`}${
        ruta.accion === undefined ? '' : `?accion=${ruta.accion}`
      }`
    case 'cartera':
      return ruta.seccion === 'resumen'
        ? '/cartera'
        : `/cartera/${ruta.seccion}`
    case 'herramientas':
      return '/herramientas/proyeccion'
    case 'perfil':
      return '/perfil'
    case 'informacion':
      return '/informacion'
    case 'privacidad':
      return '/informacion/privacidad'
    case 'terminos':
      return '/informacion/terminos'
    case 'no-encontrada':
      return '/404'
  }
}

export function esRutaPrivada(
  ruta: Ruta,
): ruta is Extract<Ruta, { nombre: 'cartera' | 'perfil' }> {
  return ruta.nombre === 'cartera' || ruta.nombre === 'perfil'
}

function limpiarSegmentos(pathname: string): string[] {
  const sinHash = pathname.split('#')[0] ?? ''
  const sinQuery = sinHash.split('?')[0] ?? ''
  return sinQuery
    .split('/')
    .filter((segmento) => segmento !== '')
    .map((segmento) => {
      try {
        return decodeURIComponent(segmento)
      } catch {
        return segmento
      }
    })
}

export function resolverRuta(pathname: string): RutaResuelta {
  const consulta = pathname.split('?')[1]?.split('#')[0] ?? ''
  const accionParam = new URLSearchParams(consulta).get('accion')
  const accion =
    accionParam === 'comprar' || accionParam === 'vender'
      ? accionParam
      : undefined
  const segmentos = limpiarSegmentos(pathname)
  const [primero, segundo, tercero] = segmentos

  if (segmentos.length === 0) {
    return { ruta: { nombre: 'mercados' } }
  }

  if (segmentos.length === 1 && primero === 'inicio') {
    return { ruta: { nombre: 'mercados' }, redirigirA: '/' }
  }

  if (segmentos.length === 1 && primero === 'mercados') {
    return { ruta: { nombre: 'mercados' }, redirigirA: '/' }
  }

  if (segmentos.length === 1 && primero === 'perfil') {
    return { ruta: { nombre: 'perfil' } }
  }

  if (primero === 'mercados' && segmentos.length === 2) {
    const simbolo = normalizarSimbolo(segundo)
    return simbolo === null
      ? { ruta: { nombre: 'no-encontrada' } }
      : { ruta: { nombre: 'mercado', simbolo } }
  }

  if (primero === 'operar' && segmentos.length === 1) {
    return { ruta: { nombre: 'operar', ...(accion ? { accion } : {}) } }
  }

  if (primero === 'operar' && segmentos.length === 2) {
    const simbolo = normalizarSimbolo(segundo)
    return simbolo === null
      ? { ruta: { nombre: 'no-encontrada' } }
      : { ruta: { nombre: 'operar', simbolo, ...(accion ? { accion } : {}) } }
  }

  if (primero === 'historial' && segmentos.length === 1) {
    return { ruta: { nombre: 'cartera', seccion: 'actividad' }, redirigirA: '/cartera/actividad' }
  }

  if (primero === 'cartera' && segmentos.length === 1) {
    return { ruta: { nombre: 'cartera', seccion: 'resumen' } }
  }

  if (primero === 'cartera' && segmentos.length === 2) {
    if (segundo === 'seguimiento' || segundo === 'actividad') {
      return { ruta: { nombre: 'cartera', seccion: segundo } }
    }
  }

  if (primero === 'herramientas' && segmentos.length === 1) {
    return {
      ruta: { nombre: 'herramientas' },
      redirigirA: '/herramientas/proyeccion',
    }
  }

  if (
    primero === 'herramientas' &&
    segmentos.length === 2 &&
    segundo === 'proyeccion'
  ) {
    return { ruta: { nombre: 'herramientas' } }
  }

  if (primero === 'como-funciona' && segmentos.length === 1) {
    return { ruta: { nombre: 'informacion' }, redirigirA: '/informacion' }
  }

  if (primero === 'informacion' && segmentos.length === 1) {
    return { ruta: { nombre: 'informacion' } }
  }

  if (primero === 'informacion' && segmentos.length === 2) {
    if (segundo === 'privacidad') {
      return { ruta: { nombre: 'privacidad' } }
    }
    if (segundo === 'terminos') {
      return { ruta: { nombre: 'terminos' } }
    }
  }

  if (tercero !== undefined) {
    return { ruta: { nombre: 'no-encontrada' } }
  }

  return { ruta: { nombre: 'no-encontrada' } }
}
