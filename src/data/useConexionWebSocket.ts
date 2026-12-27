import { useEffect, useRef, useState } from 'react'
import type { EstadoConexion } from './tipos'

const ESPERA_RECONEXION_INICIAL_MS = 1000
const ESPERA_RECONEXION_MAXIMA_MS = 15_000

export type ResultadoConexionWebSocket = {
  estado: EstadoConexion
  intentosReconexion: number
}

type EstadoConexionInterno = {
  url: string
  estado: EstadoConexion
  intentosReconexion: number
}

export function useConexionWebSocket(
  url: string,
  onMensaje: (datos: unknown) => void,
): ResultadoConexionWebSocket {
  const [conexion, setConexion] = useState<EstadoConexionInterno>(() => ({
    url,
    estado: 'conectando',
    intentosReconexion: 0,
  }))
  const onMensajeRef = useRef(onMensaje)

  useEffect(() => {
    onMensajeRef.current = onMensaje
  }, [onMensaje])

  useEffect(() => {
    let activo = true
    let socket: WebSocket | null = null
    let temporizador: ReturnType<typeof setTimeout> | null = null
    let intentos = 0

    function cerrarSocket(ws: WebSocket): void {
      try {
        if (ws.readyState !== WebSocket.CLOSED) {
          ws.close()
        }
      } catch {
        // Si ya está cerrado o el navegador no permite cerrarlo, se ignora.
      }
    }

    function programarReconexion(): void {
      if (!activo) {
        return
      }

      intentos += 1
      setConexion({
        url,
        estado: 'reconectando',
        intentosReconexion: intentos,
      })

      const espera = Math.min(
        ESPERA_RECONEXION_INICIAL_MS * 2 ** (intentos - 1),
        ESPERA_RECONEXION_MAXIMA_MS,
      )

      temporizador = setTimeout(() => {
        temporizador = null
        conectar()
      }, espera)
    }

    function conectar(): void {
      if (!activo) {
        return
      }

      let ws: WebSocket

      try {
        ws = new WebSocket(url)
      } catch {
        programarReconexion()
        return
      }

      socket = ws

      ws.onopen = () => {
        if (!activo) {
          return
        }

        intentos = 0
        setConexion({
          url,
          estado: 'conectado',
          intentosReconexion: 0,
        })
      }

      ws.onmessage = (evento) => {
        if (!activo) {
          return
        }

        try {
          const datos: unknown = JSON.parse(String(evento.data))
          onMensajeRef.current(datos)
        } catch {
          // Se ignoran mensajes que no sean JSON válido.
        }
      }

      ws.onerror = () => {
        if (!activo) {
          return
        }

        cerrarSocket(ws)
      }

      ws.onclose = () => {
        if (!activo) {
          return
        }

        programarReconexion()
      }
    }

    conectar()

    return () => {
      activo = false

      if (temporizador !== null) {
        clearTimeout(temporizador)
        temporizador = null
      }

      if (socket) {
        socket.onopen = null
        socket.onmessage = null
        socket.onerror = null
        socket.onclose = null
        cerrarSocket(socket)
        socket = null
      }
    }
  }, [url])

  const estado: EstadoConexion =
    conexion.url === url ? conexion.estado : 'conectando'
  const intentosReconexion =
    conexion.url === url ? conexion.intentosReconexion : 0

  return { estado, intentosReconexion }
}
