-- Referencia del perfil de EyesFX asociado a auth.users.
-- En este proyecto la tabla, sus politicas RLS y el trigger de alta ya existen.
-- No es necesario volver a ejecutar este archivo sobre una instalacion activa.
--
create table if not exists public.perfiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  nombre text not null,
  apellido text not null,
  contacto text not null,
  fecha_nacimiento date,
  creado_en timestamptz not null default now()
);
--
-- El trigger de alta copia auth.users.raw_user_meta_data.nombre,
-- raw_user_meta_data.apellido, raw_user_meta_data.contacto y
-- raw_user_meta_data.fecha_nacimiento a esta tabla.
-- La politica RLS debe limitar SELECT, INSERT y UPDATE al usuario autenticado:
--   using ((select auth.uid()) = user_id)
--   with check ((select auth.uid()) = user_id)
--
-- El cliente usa upsert por user_id para que usuarios antiguos sin fila puedan
-- crear su perfil; RLS debe permitirlo solo para auth.uid().
