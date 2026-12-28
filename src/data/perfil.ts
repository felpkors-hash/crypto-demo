import type { User } from '@supabase/supabase-js'
import { supabase } from './supabase'

export type PerfilUsuario = {
  user_id: string
  nombre: string
  apellido: string
  contacto: string
  fecha_nacimiento: string | null
  creado_en: string
}

export type ResultadoPerfil<T> =
  | { ok: true; valor: T }
  | { ok: false; error: string }

export async function cargarPerfil(
  userId: string,
): Promise<ResultadoPerfil<PerfilUsuario | null>> {
  if (!supabase) {
    return { ok: false, error: 'El servicio de perfiles no está configurado.' }
  }

  const { data, error } = await supabase
    .from('perfiles')
    .select('user_id,nombre,apellido,contacto,fecha_nacimiento,creado_en')
    .eq('user_id', userId)
    .maybeSingle()

  if (error) {
    return { ok: false, error: 'No se pudo cargar el perfil.' }
  }

  return {
    ok: true,
    valor: data as PerfilUsuario | null,
  }
}

export async function guardarPerfil(
  usuario: User,
  datos: Pick<PerfilUsuario, 'nombre' | 'apellido' | 'contacto'>,
): Promise<ResultadoPerfil<void>> {
  if (!supabase) {
    return { ok: false, error: 'El servicio de perfiles no está configurado.' }
  }

  const { error } = await supabase.from('perfiles').upsert(
    {
      user_id: usuario.id,
      nombre: datos.nombre.trim(),
      apellido: datos.apellido.trim(),
      contacto: datos.contacto.trim(),
    },
    { onConflict: 'user_id' },
  )

  if (error) {
    return { ok: false, error: 'No se pudo guardar el perfil.' }
  }

  return { ok: true, valor: undefined }
}
