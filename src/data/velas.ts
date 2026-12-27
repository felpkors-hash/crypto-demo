import type { Vela } from './tipos'

export function aplicarVelaEnVivo(velas: Vela[], vela: Vela): Vela[] {
  if (velas.length === 0) {
    return [{ ...vela }]
  }

  const ultima = velas[velas.length - 1]

  if (vela.time === ultima.time) {
    return [...velas.slice(0, -1), { ...vela }]
  }

  if (vela.time > ultima.time) {
    return [...velas, { ...vela }]
  }

  return velas
}

export function fusionarVelas(base: Vela[], prioridad: Vela[]): Vela[] {
  const porTiempo = new Map<number, Vela>()

  for (const vela of base) {
    porTiempo.set(vela.time, { ...vela })
  }

  for (const vela of prioridad) {
    porTiempo.set(vela.time, { ...vela })
  }

  return [...porTiempo.values()].sort((a, b) => a.time - b.time)
}

export function combinarHistorialConVivo(
  actuales: Vela[],
  historial: Vela[],
  vivasRecientes: Vela[],
): Vela[] {
  // El historial reciente corrige velas antiguas incompletas; las velas
  // recibidas en vivo durante la recarga tienen la última prioridad.
  return fusionarVelas(fusionarVelas(actuales, historial), vivasRecientes)
}
