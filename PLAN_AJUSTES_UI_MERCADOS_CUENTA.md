# Plan: ajustes de Mercados, acceso y Perfil

## Alcance y límites

- Cambios de interfaz, interacción y cuestionario de registro solicitados.
- Conservar los datos ya guardados de cuentas existentes; no cambiar tablas, claves persistidas ni ejecutar SQL.
- Mantener español y portugués de Brasil, diseño adaptable, controles accesibles y las dependencias actuales.
- No iniciar la implementación hasta revisar este plan y definir el contenido de la sexta pregunta.

## Tanda 1: Mercados y Operar

1. En Mercados, reunir debajo de las tres tarjetas destacadas los filtros de sector y de variación en una sola fila: sectores a la izquierda y «Todos / En alza / En baja» con una lupa a la derecha.
2. Convertir la lupa en un botón accesible que despliegue el campo de búsqueda junto a la fila. Conservar el filtrado por código, nombre y par, y el estado actual de los filtros.
3. En Operar, alinear el selector de activo a la derecha del encabezado y mantener «Operar» y su descripción a la izquierda.
4. Ajustar la distribución para escritorio y móvil sin ocultar controles ni precios reales.

Archivos principales: `src/ui/PantallaMercado.tsx`, `src/ui/Operar.tsx`, `src/estilos/componentes.css`, `src/i18n.ts`.

## Tanda 2: acceso, registro y Perfil

1. En el inicio de sesión, mostrar el error de credenciales una sola vez, encima del botón de acceso, con el texto «Correo o contraseña incorrectos». Evitar duplicarlo debajo del correo y de la contraseña.
2. Mantener abierto el modal al hacer clic fuera de él; cerrar desde la X de la esquina superior derecha.
3. Sacar el indicador del paso de registro del rectángulo del formulario y presentarlo como texto breve y discreto, manteniendo los dos pasos.
4. Compactar las etiquetas del medidor de contraseña —por ejemplo, «8 caracteres», «Mayúscula», «Minúscula», «Número» y «Carácter especial»— conservando sus estados visuales verde/rojo y su accesibilidad.
5. Añadir como obligatoria la sexta pregunta «En el plazo estimado, ¿cuál es el resultado esperado?» con las opciones «8%», «8% a 15%», «15% a 30%» y «Más de 30%»; guardar la respuesta y traducir pregunta y opciones al portugués de Brasil.
6. Mantener legibles los perfiles históricos de cinco respuestas y aceptar los nuevos de seis. El registro nuevo exigirá las seis respuestas. Esto evita invalidar metadatos de cuentas existentes.
7. En la ruta Perfil, plegar el menú lateral al entrar. Si se abre con el botón de tres líneas, mostrar allí solo el enlace Perfil. En la página, conservar los datos personales de la cuenta y quitar el texto y bloque de respuestas declaradas.

Archivos principales: `src/ui/PanelAcceso.tsx`, `src/ui/Acceso.css`, `src/ui/PantallaPerfil.tsx`, `src/ui/PantallaPerfil.css`, `src/App.tsx`, `src/data/perfilInversor.ts`, `src/i18n.ts`.

## Comprobaciones al implementar

- Actualizar pruebas existentes de Mercados, acceso/registro y Perfil; añadir cobertura del menú plegado y del menú lateral limitado a Perfil en esa ruta.
- Comprobar que una cuenta con cinco respuestas sigue siendo válida y que un registro nuevo no avanza sin las seis.
- Revisar los controles en ambos idiomas y en escritorio/móvil.
- Ejecutar `npm test`, `npm run build` y `npm run lint`.

## Decisión acordada

- La sexta pregunta y sus opciones quedaron definidas arriba. Se interpretará «solo Perfil» como mostrar únicamente el enlace Perfil al desplegar el menú lateral desde `/perfil`; la barra inferior móvil queda igual porque el pedido se refiere al menú izquierdo.

