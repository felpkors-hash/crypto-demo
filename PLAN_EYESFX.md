# Hoja de ruta de producto y experiencia EyesFX

Fecha del análisis: 2026-12-28 (actualizada 2026-12-30 tras auditoría coordinada)  
Base revisada: estado real del repositorio (verificación con `npm test`, `npm run build`, `npm run lint` en verde).  
Alcance: acta de cierre de auditoría; se confirma qué ya está implementado y qué queda pendiente.

## Objetivo

Hacer que EyesFX se entienda desde la primera visita como una herramienta educativa de **simulación y análisis** de criptoactivos, con una interfaz bilingüe coherente y una experiencia fiable en móvil y escritorio. La cartera y las operaciones siguen siendo ficticias; los precios de mercado son datos públicos en vivo.

La hoja se organiza en cambios pequeños. Cada etapa debe poder revisarse y probarse antes de empezar la siguiente. No requiere dependencias nuevas ni cambios al motor financiero.

## Estado actual observado (verificado)

- `src/i18n.ts` contiene español y portugués de Brasil; `src/i18n.test.ts` comprueba cobertura de claves y detección de idioma.
- `IdiomaProvider` persiste `eyesfx:idioma:v1`, detecta el idioma del navegador y actualiza `document.documentElement.lang` y el título. `SelectorIdioma` es un `<select>` accesible y el CSS actual es funcional.
- `App.tsx` mantiene navegación por URL (Inicio, Mercados, Operar, Cartera, Herramientas, Cómo funciona, Privacidad, Términos), carga pantallas con `lazy` y `Suspense`, y monta `ErrorBoundary`.
- La cabecera incluye la marca, el selector de idioma y `PanelAcceso`. El aviso de demo educativo está centralizado en el pie de página (`app-footer__disclaimer`) y es visible en las cuatro pantallas principales.
- `ComoFunciona.tsx` explica el flujo en pasos (Spot vs apalancado con margen aislado). `PantallaPrivacidad.tsx` y `PantallaTerminos.tsx` existen.
- `PanelApalancamiento` conserva el aviso de riesgo específico sobre margen aislado, comisiones y liquidación junto al formulario de apertura.
- `Inicio` resume cartera, saldo, distribución de activos y posiciones abiertas.
- La navegación móvil es una barra inferior fija; la superior se adapta a pantallas pequeñas. Ya hay carga diferida de pantallas, `ErrorBoundary`, re-renders separados por contexto (cartera vs mercado/reloj), `Intl.NumberFormat` en caché y reconexión WebSocket por `online`/`visibilitychange`.
- `vercel.json` existe con rewrite SPA y cabeceras de seguridad (CSP probada con Binance y Supabase, HSTS, Referrer-Policy, Permissions-Policy).
- Build dividido en chunks (vendor-charts, vendor-react, vendor-supabase); chunk inicial ~67 kB, por debajo de 500 kB.
- Catálogo: BTC, ETH, SOL, BNB, ADA, DOT, DOGE, POL y PAXG contra USDT (criptomonedas y materia prima).
- Mercados muestra precio Spot, cambio porcentual de 24 h y mark price de todos los símbolos soportados.
- `AGENTS.md` actualizado con el estado real (catálogo de 9 activos, `vercel.json`, build dividido).

## Etapas de producto (estado)

### Etapa 1 — Hacer explícita la identidad del producto ✅ HECHA
- Mensaje de simulación educativa en cabecera, Inicio y metadatos; título y descripción SEO accesible; `index.html` con descripción.
- Probado: `npm test`, `npm run build`, `npm run lint` en verde; título/idioma en DOM en ES y pt-BR.

### Etapa 2 — Centralizar el aviso de demo y conservar el aviso de apalancamiento ✅ HECHA
- Aviso global en el pie de página visible en todas las pantallas; aviso de apalancamiento conservado en `PanelApalancamiento.tsx`; aviso de consentimiento intacto en `PanelAcceso.tsx`.

### Etapa 3 — "Cómo funciona" en el centro de Inicio ✅ HECHA
- `ComoFunciona.tsx` explica el flujo: elegir activo, precio Spot y mark price, compra Spot o posición con margen aislado, cartera, resultado e historial. Enlaces a Mercados y Operar.

### Etapa 4 — Selector de idioma con acabado cuidado ✅ HECHA (funcional; pendiente pulido visual opcional)
- Selector accesible, persistencia `eyesfx:idioma:v1`, detección de navegador, sincronía de `lang` y título, cambio ES ↔ pt-BR sin recarga forzada. Pruebas en `SelectorIdioma.test.tsx` y `i18n.test.ts`.

### Etapa 5 — Navegación y jerarquía visual ✅ HECHA (funcional; pulido responsivo opcional)
- Navegación por URL, estados activos, foco, barra inferior móvil, áreas seguras. El botón "Atrás" del navegador ya vuelve a la vista correcta gracias al enrutamiento por URL.

### Etapa 6 — Estados de error y accesibilidad de recuperación ⚠️ PARCIAL
- `ErrorBoundary` existe en `App.tsx`. Pendiente: verificar cobertura de `GraficoVelas` y mensajes de error de red/graficar con botón de reintento.

### Etapa 7 — Rendimiento basado en mediciones ✅ HECHA (base estable)
- Chunks divididos, chunk inicial < 500 kB, contextos separados, `Intl.NumberFormat` en caché, reconexión inmediata al volver a `online`/`visible`. Pendiente: medición continua y suite E2E opcional (Playwright, solo si el usuario aprueba la dependencia).

## Criterio de cierre de la hoja de ruta

Una etapa se considera terminada cuando:
- el objetivo se cumple en español y portugués de Brasil;
- el flujo se entiende y funciona en teclado, móvil y escritorio;
- los tests relevantes, `npm run build` y `npm run lint` pasan;
- no cambian reglas financieras ni datos persistidos;
- el aviso general de demo sigue visible y la advertencia de apalancamiento permanece junto al formulario correspondiente.

## Queda fuera de esta hoja (pendiente en fases técnicas)
- Liquidaciones con la app cerrada: ver `PLAN_LIQUIDACIONES.md` y `DOCUMENTACION_DESPLIEGUE.md`.
- Validar saldos y precios en el servidor (seguridad Supabase): fase 4 y 5 del plan maestro.
- Recuperar contraseña y correo SMTP: ver `DOCUMENTACION_DESPLIEGUE.md` (no ejecutar sin autorización).
- Más mercados (metales, energía, acciones, divisas): ampliar `src/data/activos.ts`.

## Principios y límites

1. Explicar antes de pedir operar: distinguir dinero ficticio, cotizaciones reales y órdenes que nunca salen a un exchange.
2. Mantener juntos la marca de simulación y el contexto de riesgo; el aviso de apalancamiento sigue en el formulario apalancado.
3. Usar los mismos conceptos y términos en español y portugués; no dejar controles o estados nuevos en un solo idioma.
4. Conservar la navegación actual mientras se valida la nueva sección. No añadir rutas ni una dependencia de traducción en estas etapas.
5. Proteger legibilidad, teclado, lectores de pantalla, movimiento reducido, pantallas estrechas y estados de carga/error.
6. No cambiar reglas de simulación, persistencia de cartera ni avisos financieros como parte de una mejora visual.

## Etapas

### Etapa 1 — Hacer explícita la identidad del producto

- **Prioridad:** P0 — antes de añadir contenido o pulir pantallas.
- **Objetivo:** presentar EyesFX como herramienta de simulación y análisis educativo, no como exchange, asesoría o servicio de ejecución. Usar una frase corta y consistente en cabecera, Inicio y metadatos; evitar promesas de rentabilidad.
- **Archivos previstos:** `src/i18n.ts`, `src/App.tsx`, `src/ui/Inicio.tsx`, `src/ui/Aplicacion.css`, `index.html`, `src/i18n.test.ts`.
- **Trabajo pequeño:** definir y traducir el mensaje base; actualizar título y añadir descripción SEO accesible; ajustar la cabecera/portada con una jerarquía visual que conserve EyesFX y el estado de demo.
- **Riesgo:** bajo. El principal riesgo es confundir «precios reales» con operaciones reales o prometer análisis predictivo; revisar texto en ambos idiomas.
- **Cómo probarla:** `npm test` (incluyendo paridad de traducciones), `npm run build`, `npm run lint`; revisar título/idioma en DOM y abrir Inicio en español y pt-BR, en móvil y escritorio.

### Etapa 2 — Centralizar el aviso de demo y conservar el aviso de apalancamiento

- **Prioridad:** P0.
- **Objetivo:** tener un aviso global, breve y persistente que indique que el saldo/cartera son ficticios, que los precios son de mercado y que no hay dinero ni órdenes reales ni claves de exchange. Eliminar la repetición equivalente en Mercados cuando el aviso global ya cubra esa función.
- **Archivos previstos:** `src/App.tsx`, `src/ui/PantallaMercado.tsx`, `src/ui/Aplicacion.css`, `src/i18n.ts`, `src/ui/PantallasMultiActivo.test.tsx`.
- **Trabajo pequeño:** convertir la insignia actual en un aviso global más claro, con contraste y lectura accesible, ubicado bajo la cabecera o junto al encabezado de pantalla; mantenerlo visible también en móvil. Conservar en `PanelApalancamiento.tsx` el aviso contextual actual antes de confirmar la apertura. Mantener intacto el aviso legal/consentimiento de registro en `PanelAcceso.tsx`.
- **Riesgo:** bajo/medio. Si el aviso ocupa demasiado alto, reduce espacio útil; si se confunde con el aviso de riesgo, puede perderse una diferencia importante. Probar ambos por separado y sin tapar la barra móvil.
- **Cómo probarla:** tests de render de cabecera/mercados y del aviso de apalancamiento; verificar que el aviso general se muestre una sola vez en las cuatro pantallas, en ambos idiomas y a 320/360 px; ejecutar `npm test`, `npm run build` y `npm run lint`.

### Etapa 3 — Incorporar “Cómo funciona” en el centro de Inicio

- **Prioridad:** P1 — después de establecer el mensaje de producto.
- **Objetivo:** explicar el flujo en pocos pasos: elegir activo, revisar precio Spot y mark price, practicar compra Spot o posición con margen aislado, y observar cartera, resultado e historial. Diferenciar explícitamente Spot sin apalancamiento de apalancamiento con riesgo de liquidación.
- **Archivos previstos:** `src/ui/Inicio.tsx`, `src/ui/Aplicacion.css`, `src/i18n.ts`, `src/ui/PantallasMultiActivo.test.tsx` (o test nuevo acotado de Inicio).
- **Trabajo pequeño:** añadir una sección visual central con pasos breves, enlaces/botones que lleven a Mercados y Operar, e indicaciones de qué representa cada modo. Mantenerla después del resumen principal y antes del contenido detallado de cartera para no desplazar la tarea principal.
- **Riesgo:** bajo. Texto demasiado denso compite con el resumen; enlaces que no seleccionen el activo o modo esperado generan sorpresa. Reutilizar callbacks ya existentes y validar cada destino.
- **Cómo probarla:** comprobar contenido y enlaces en ES/PT-BR; seguir el recorrido Inicio → Mercados → Operar y verificar el activo seleccionado; revisar lector/teclado y vista a 320, 360 y escritorio; tests, build y lint.

### Etapa 4 — Dar al selector de idioma un acabado cuidado y predecible

- **Prioridad:** P1.
- **Objetivo:** que el cambio de idioma sea fácil de localizar, accesible y consistente, sin perder la preferencia ni dejar textos en el idioma anterior.
- **Archivos previstos:** `src/ui/SelectorIdioma.tsx`, `src/ui/IdiomaProvider.tsx`, `src/ui/Aplicacion.css`, `src/i18n.ts`, `src/i18n.test.ts` y, si hace falta, un test enfocado de `IdiomaProvider`/selector.
- **Trabajo pequeño:** dar mejor presencia al control con nombre visible o abreviatura acompañada de etiqueta accesible; mantener un control nativo como base, foco visible y área táctil adecuada; revisar fallback de almacenamiento bloqueado, idioma inválido, detección `pt`/`es`, sincronía de `lang` del documento y números/fechas del gráfico. Añadir pruebas de interacción que comprueben que título, navegación, mensajes con parámetros, selector y formato cambian juntos.
- **Riesgo:** medio. Cambios de inicialización o almacenamiento pueden causar hidratación visual inconsistente o romper el arranque en modo privado; cambios de estilo pueden estrechar la cabecera móvil. Evitar migrar clave de preferencia sin motivo.
- **Cómo probarla:** testear cambio ES → PT-BR → recarga, preferencia inválida, `localStorage` que lanza excepción y detección del idioma del navegador; comprobación manual con teclado, lector de pantalla y anchos 320/360/768 px; tests, build y lint.

### Etapa 5 — Pulir navegación y jerarquía visual

- **Prioridad:** P2.
- **Objetivo:** mejorar orientación y consistencia entre Inicio, Mercados, Operar e Historial, y que el selector y el aviso de demo no rompan el encabezado en móvil.
- **Archivos previstos:** `src/App.tsx`, `src/ui/Aplicacion.css`, `src/ui/PantallaMercado.css`, `src/ui/Inicio.tsx`, `src/ui/Historial.tsx`, `src/ui/PantallasMultiActivo.test.tsx`.
- **Trabajo pequeño:** revisar estados activos y foco de navegación, densidad de cabecera, separación entre contenido y navegación inferior, orden de tabulación, estados vacíos y carga; definir ajustes responsivos medidos. Las rutas/URL y el botón Atrás pueden quedar como una etapa posterior independiente, pues implican contrato de navegación y posible configuración de hosting.
- **Riesgo:** medio. CSS compartido puede afectar formularios y gráficos; la barra fija puede cubrir contenido o controles. Reducir alcance por pantalla y usar áreas seguras del dispositivo.
- **Cómo probarla:** recorrido con teclado y ratón; comparar 320, 360, 768 y escritorio; comprobar scroll al cambiar de sección y ausencia de solapamientos con la barra fija; tests, build y lint.

### Etapa 6 — Completar estados de error y accesibilidad de recuperación

- **Prioridad:** P2.
- **Objetivo:** que fallos de datos, gráficos, sincronización o render comuniquen qué ocurrió y permitan recuperarse sin dejar una pantalla vacía.
- **Archivos previstos:** `src/ui/ErrorBoundary.tsx`, `src/main.tsx`, `src/App.tsx`, `src/ui/Operar.tsx`, `src/ui/AvisoSincronizacion.tsx`, `src/i18n.ts` y tests de esos componentes.
- **Trabajo pequeño:** verificar límites del `ErrorBoundary` existente (incluida su ubicación respecto a providers), mensajes traducidos, botones de reintento, foco/`role=alert`/`role=status` y errores de red; añadir solo el límite más acotado si el gráfico necesita recuperación aislada. No mostrar trazas técnicas al usuario.
- **Riesgo:** medio. Reiniciar una sección puede perder entradas del formulario; recargar toda la app puede descartar estado. Distinguir errores recuperables de errores que requieren recarga.
- **Cómo probarla:** provocar fallos controlados de carga de velas, desconexión/reconexión y error de render en pruebas; comprobar recuperación y mensajes ES/PT-BR; verificar navegación por teclado; tests, build y lint.

### Etapa 7 — Medir y afinar rendimiento de la experiencia

- **Prioridad:** P3 — después de estabilizar contenido y navegación.
- **Objetivo:** reducir trabajo y descarga inicial sin afectar cotizaciones en vivo, suscripciones ni el gráfico.
- **Archivos previstos:** `src/App.tsx`, `src/ui/Operar.tsx`, `src/ui/GraficoVelas.tsx`, `src/data/usePreciosEnVivo.ts`, `src/data/useConexionWebSocket.ts`, `vite.config.ts`.
- **Trabajo pequeño:** tomar una medición base de chunks y tiempos; confirmar que `Operar`/`lightweight-charts` siga aislado por `lazy`; inspeccionar re-renderizados provocados por precio/reloj antes de usar memoización; considerar división adicional o caché de formatos solo con una medición que lo justifique.
- **Riesgo:** medio. Partir chunks puede empeorar solicitudes o romper carga diferida; memoizar datos en vivo puede mostrar valores obsoletos. No cambiar frecuencia o semántica de precios.
- **Cómo probarla:** comparar tamaño de chunks y carga inicial contra la base registrada; verificar que Inicio/Mercados no descarguen el gráfico hasta entrar en Operar; inspeccionar cambios de activo, intervalos, reconexión y frescura de precio; tests, build y lint.

## Orden recomendado

1. Etapa 1: identidad y mensaje base.
2. Etapa 2: aviso de demo global, conservando el aviso de apalancamiento.
3. Etapa 3: sección central “Cómo funciona”.
4. Etapa 4: selector de idioma y pruebas de cambio completas.
5. Etapa 5: navegación, diseño responsivo y accesibilidad transversal.
6. Etapa 6: estados de error y recuperación.
7. Etapa 7: rendimiento basado en mediciones.

Las etapas 1–4 aclaran primero el producto y hacen confiables sus mensajes; 5–7 refinan el uso cotidiano y la resiliencia. Se recomienda entregar cada una en un diff pequeño y verificarla antes de empezar la siguiente.

## Criterio de cierre de la hoja de ruta

Una etapa se considera terminada cuando:

- el objetivo se cumple en español y portugués de Brasil;
- el flujo se entiende y funciona en teclado, móvil y escritorio;
- los tests relevantes, `npm run build` y `npm run lint` pasan;
- no cambian reglas financieras ni datos persistidos;
- el aviso general de demo sigue visible y la advertencia de apalancamiento permanece junto al formulario correspondiente.
