# Plan de rediseño visual de CryptoDemo / EyesFX

**Fase:** auditoría y propuesta visual. Este documento no cambia la interfaz ni instala dependencias.

## Diagnóstico de la interfaz actual

La aplicación ya tiene una base funcional amplia y una capa visual propia en CSS. `src/App.tsx` resuelve la navegación, el acceso, el pie legal y la navegación móvil; las pantallas se cargan de forma diferida. `src/main.tsx` carga los tokens y estilos base antes de montar React. No hay Tailwind ni una biblioteca de componentes instalada.

La ruta raíz muestra **Mercados**. No existe una página Inicio independiente en el router, aunque la traducción contiene esa palabra. La navegación principal actual contiene Mercados, Operar, Cartera y Herramientas. La cartera, sus secciones y varias acciones requieren sesión; precios, detalles de mercado y gráficos están disponibles sin ella.

| Pantalla o flujo | Implementación actual | Qué conviene conservar |
|---|---|---|
| Mercados | `PantallaMercado.tsx`: filtros por sector, búsqueda y tabla con activo, Spot, cambio de 24 h, mark price, conexión y enlaces. El catálogo tiene nueve símbolos, incluido PAXG. | Filtros, búsqueda, datos y estados por activo; acciones a gráfico y operación. |
| Detalle de mercado | `DetalleMercado.tsx`: métricas Spot, cambio 24 h y mark price, gráfico de velas y acceso a Operar. | Las tres métricas con sus estados de vigencia, el gráfico y el enlace contextual. |
| Operar | `Operar.tsx`: selector de activo, gráfico, pestañas Spot/apalancamiento y sus formularios. | Formularios y validaciones actuales, acceso condicionado, precios por símbolo y advertencias de simulación. |
| Cartera | `PantallaCartera.tsx` contiene Resumen, Seguimiento y Actividad. `ResumenCartera.tsx` reúne saldo, valor, asignación y posiciones apalancadas. | Valoración completa, estados de precio faltante, acciones existentes y separación entre cartera simulada y cartera declarada. |
| Seguimiento e historial | `PanelCarteraSeguimiento.tsx` y `Historial.tsx`: datos declarados, edición, filtros y movimientos. | Etiquetas que indiquen que los datos son declarados, filtros y estados vacíos/error. |
| Herramientas | `PantallaHerramientas.tsx` y `PanelEscenariosCfd.tsx`: entradas para supuestos, resultados y escenarios guardados. | Distinción explícita entre un cálculo condicional y una predicción; datos y costos ingresados por el usuario. |
| Cuenta e información | `PanelAcceso.tsx` y `MiPerfil.tsx` gestionan acceso y perfil en diálogos. Cómo funciona, privacidad y términos son rutas separadas. | Flujos existentes, mensajes, accesibilidad de diálogos y textos educativos/legales. |

El sistema visual actual utiliza `src/estilos/tokens.css`, `base.css` y `componentes.css`, además de `Acceso.css`, `PanelCartera.css`, `CarteraSeguimiento.css` y `PantallaMercado.css`. La paleta vigente es azul carbón con cian; los paneles usan bordes finos, sombras y radios de hasta 18–20 px. El ancho máximo general es 1120 px y el encabezado es horizontal y fijo arriba. En móvil se oculta esa navegación y aparece una barra inferior de cuatro rutas. Hay transiciones CSS y reglas `prefers-reduced-motion` en algunos estilos.

La hoja base declara `Inter`, pero no encontré fuentes locales en `src` ni en `public`; por tanto, hoy depende de que el sistema tenga Inter y, si no, usa fuentes de interfaz del sistema. Los iconos móviles son formas CSS y los activos se identifican con una letra y un fondo de color.

### Datos gráficos disponibles

`GraficoVelas.tsx` usa `lightweight-charts`; `GraficoActivo.tsx` conecta ese gráfico con `useVelas` y los estados Spot/mark. Conserva velas OHLC, intervalos, carga, error y reintento. `useVelas` obtiene historial y escucha velas en vivo para el símbolo e intervalo seleccionados.

El feed general de los nueve activos entrega precio, cambio de 24 h, hora y estado; no entrega una serie histórica de minigráfico para cada tarjeta. Crear sparklines para todo el mercado exigiría una fuente o estrategia adicional de historial. No se deben dibujar curvas ilustrativas como si fueran cotizaciones reales ni añadir otra integración de mercado dentro del rediseño visual.

El directorio adjunto contiene el brief en texto, pero no las tres imágenes referenciadas. La comparación visual de este plan se basa en las descripciones incluidas en ese brief.

## Lectura de las referencias

- **Nortela:** tomar el verde carbón como identidad, dar más escala a los paneles principales y crear jerarquía por tamaño, espaciado y luz ambiental discreta. Evitar copiar nombres, cifras o textos.
- **Lumeo:** adaptar la navegación lateral y la lectura escaneable de activos; mantener código, nombre, precio, cambio, mark price, estado y acciones. Las mini gráficas solo se incorporarían si existe una serie real disponible para esos activos.
- **Interfaz negra y caramelo:** llevar su orden de entrada, resultado y resumen a Operar y Herramientas. El caramelo puede marcar las acciones principales de simulación; no debe teñir todos los botones ni confundirse con estados de ganancia.

## Sistema visual recomendado

### Paleta

Usar los colores del brief como base y completar tonos funcionales que mantengan jerarquía y contraste. Los valores quedan centralizados como variables CSS, sin colores sueltos repetidos en componentes.

| Token | Valor recomendado | Uso |
|---|---|---|
| Fondo | `#07120F` | Fondo general verde carbón. |
| Superficie | `#0D1B16` | Sidebar, cabeceras y zonas de navegación. |
| Superficie elevada | `#10221C` | Paneles y superficies principales. |
| Panel | `#172D25` | Tarjetas de métrica, filtros y áreas interiores. |
| Panel activo | `#1D3A2F` | Selección y hover de bajo énfasis. |
| Borde | `#294339` | Separación de paneles y controles. |
| Texto principal | `#F2F6F3` | Encabezados, datos y acciones. |
| Texto secundario | `#B2C1B9` | Descripciones y etiquetas. |
| Texto tenue | `#87988F` | Metadatos y ayudas; revisar contraste en tamaños pequeños. |
| Menta | `#9BE3C1` | Identidad, selección y valores positivos. |
| Verde secundario | `#4F9B77` | Acentos, foco y variaciones del verde. |
| Caramelo | `#D99160` | Acción principal de simulación y énfasis puntual, con texto oscuro. |
| Negativo | `#F08078` | Pérdidas y estados negativos, además de signo/etiqueta. |
| Aviso | `#E6B566` | Riesgos, demoras y atención requerida. |

No codificar la semántica únicamente con color: mostrar signo, palabra o estado y mantener el tratamiento verde/rojo actual en resultados. Reservar menta para identidad y números positivos; caramelo para acciones; rojo para resultado negativo o error.

### Tipografía y densidad

Mantener una sola familia sans serif de interfaz: `Inter` cuando esté disponible y la pila del sistema como respaldo. No añadir una descarga remota ni una dependencia de fuentes en esta fase. Aplicar `font-variant-numeric: tabular-nums` a precios, cantidades, porcentajes, tiempos y resultados. Usar títulos breves, etiquetas compactas y ayudas legibles, con etiquetas largas previstas para español y portugués de Brasil.

### Paneles, tarjetas y datos

- Reducir los radios generales actuales a un rango de 8–14 px; reservar radios grandes para diálogos o una pieza destacada.
- Diferenciar nivel por tono, borde y espaciado, no por sombras fuertes ni glassmorphism. Mantener sombras suaves solo para diálogos y paneles que deban separarse del fondo.
- Usar una tarjeta de métrica consistente para saldo, precio, cambio y PnL: etiqueta, número tabular, moneda/unidad y estado temporal cuando corresponda.
- Las tablas deben conservar alineación numérica a la derecha, encabezados persistentes visualmente y estados de carga, precio ausente, error y búsqueda vacía.
- La asignación de cartera puede mantener su barra y lista actuales, con colores de activo contenidos y contraste suficiente.
- Mantener la advertencia de apalancamiento visible en contexto y el aviso general de simulación en el shell.

## Distribución propuesta por pantalla

```text
┌──────────────────┬──────────────────────────────────────────────────────────────┐
│ Sidebar fija     │ Barra contextual: título/ruta, conexión y controles de cuenta │
│ EyesFX           ├──────────────────────────────────────────────────────────────┤
│ Mercados         │ Encabezado de pantalla y resumen de mercado                  │
│ Operar           │ Tarjetas de activos con datos actuales y cambio de 24 h       │
│ Cartera          │ Tabla completa de activos / paneles de la pantalla            │
│ Herramientas     │                                                              │
│ Cómo funciona    │ Aviso de simulación y enlaces legales al pie                  │
└──────────────────┴──────────────────────────────────────────────────────────────┘
```

**Mercados (ruta raíz).** Convertirla en una vista pública de terminal: encabezado con estado de mercado, una fila compacta de activos destacados con precio Spot, variación 24 h y estado; debajo, filtros y tabla completa de nueve activos. Mantener también mark price, disponibilidad y enlaces a detalle y operación. No ubicar saldo de una cartera privada en esta página pública ni crear una página Inicio adicional sin una decisión de producto.

**Detalle de mercado.** Presentar par, nombre y tres métricas en una franja horizontal; ampliar el gráfico debajo, conservando intervalos, carga y reintento. Mantener el CTA a Operar. Se puede dar presencia al precio actual y al cambio sin convertirlos en datos de velas.

**Operar.** En escritorio amplio, usar una composición de 8/4 columnas: gráfico, resumen de activo y contenido de posiciones en la columna principal; selector de activo y formulario Spot/apalancado en un panel de operación en la columna lateral. El selector, el modo y el formulario deben seguir mostrando solo las opciones que el comportamiento actual permite. En pantallas menores, ordenar selector → precio/gráfico → pestañas/formulario → posiciones. Mantener visible la advertencia de riesgo junto al modo apalancado.

**Cartera — Resumen.** Dar prioridad al valor total y saldo, luego métricas de Spot/PnL y asignación; dejar posiciones abiertas con PnL y acceso a Operar debajo. Si falta un precio vigente, conservar el estado que evita calcular un total parcial.

**Cartera — Seguimiento.** Separar cabecera/selector, resumen estimado, formulario y lista declarada. La etiqueta de datos declarados debe permanecer junto al valor y no perderse en móvil.

**Cartera — Actividad.** Conservar los filtros por operación/activo, presentar movimientos como tabla en escritorio y filas apiladas en móvil, y mantener detalle de importe, fecha, resultado y tipo.

**Herramientas.** En escritorio, formulario de supuestos a la izquierda y resultado hipotético en un panel de lectura a la derecha; escenarios guardados debajo. En móvil, formulario, resultado y lista en flujo vertical. Conservar las etiquetas “hipotético” y “no es una predicción”.

**Acceso, perfil e información legal.** Mantener los flujos en diálogos y las rutas legales existentes. Alinear campos, errores, confirmaciones, foco y botones al sistema visual común; los diálogos deben tener ancho legible, encabezado y cierre claros, desplazamiento interno y foco visible.

## Arquitectura de componentes visuales

Mantener la lógica actual en `src/data` y los motores en `src/engine`. La implementación visual debería concentrarse en:

1. `src/estilos/tokens.css`: paleta, superficies, tipografía, radios, espaciados, foco y elevación.
2. `src/estilos/base.css`: fondo, pila tipográfica, reglas de foco, selección y `prefers-reduced-motion` global.
3. Una capa de shell reutilizable alrededor de `App.tsx`: sidebar desktop, cabecera contextual, contenido, pie y navegación inferior móvil. Seguir usando `Enlace`, `ContextoNavegacion`, `SelectorIdioma` y `PanelAcceso` existentes.
4. Primitivas pequeñas en `src/ui`: encabezado de sección, panel, tarjeta métrica, marca de activo, badge de estado, botón y tabla/fila responsive. Deben recibir texto/valores ya calculados; no calcular dinero ni conectarse a datos.
5. Adaptar estilos por pantalla y reducir progresivamente reglas duplicadas en `componentes.css`, `PanelCartera.css`, `CarteraSeguimiento.css`, `Acceso.css` y `PantallaMercado.css`.

Todas las etiquetas nuevas y cambios de texto visible deben pasar por `src/i18n.ts` para español y portugués de Brasil. Mantener nombres de rutas, claves persistidas, tablas y contratos de props de los componentes funcionales.

## Estrategia responsive

- **Escritorio (≥1280 px):** sidebar persistente de aproximadamente 224 px, espacio de trabajo fluido con tope cercano a 1600 px y rejilla de 12 columnas. Mantener contexto y controles siempre localizables.
- **Escritorio compacto / tablet horizontal (761–1279 px):** sidebar estrecha o plegable; navegación identificable con texto accesible. Reducir columnas de paneles, mover acciones secundarias a una línea contextual y permitir scroll horizontal en filtros sin cortar controles.
- **Móvil (≤760 px):** conservar la barra inferior fija y el área segura del sistema; cabecera compacta con cuenta e idioma; una columna; filas de mercado convertidas en tarjetas que aún muestren Spot, cambio, mark price, estado y acciones; formularios y gráficos ocupan el ancho disponible. No ocultar un dato de mercado existente sin ofrecerlo en la tarjeta.
- Probar también el ancho mínimo actual de 320 px, textos largos en ambos idiomas, zoom y orientación horizontal. Objetivos táctiles de al menos 44 px, foco de teclado visible y movimiento reducido respetado.

## Dependencias

El lockfile es `package-lock.json` y `npm ls --depth=0` no reportó conflictos en las dependencias actuales. El entorno tiene React/React DOM 19.3.1, Vite 8.4.6, TypeScript 7.1.2, Supabase JS 2.121.0 y `lightweight-charts` 5.4.0. Ninguna de las cinco candidatas está en `package.json` ni en el lockfile.

| Opción | Compatibilidad y encaje | Decisión propuesta |
|---|---|---|
| Tailwind CSS | La integración oficial actual usa `@tailwindcss/vite`. Es viable con Vite, pero exigiría añadir un segundo sistema junto a las hojas de estilos y tokens que ya cubren la aplicación. | **No incorporar en esta fase.** Rediseñar con CSS y tokens existentes para evitar una migración paralela o reescritura extensa. |
| shadcn/ui | Su configuración oficial para Vite presupone Tailwind y normalmente añade alias de importación y componentes generados. No es una dependencia única que resuelva por sí sola el sistema visual. | **No incorporar.** El proyecto ya tiene componentes funcionales propios; rehacerlos con shadcn agregaría configuración y convenciones sin una necesidad concreta. |
| Lucide React | La documentación ofrece componentes de icono React tipados y tree-shakeables; el peer de React publicado admite React 19. Puede reemplazar los dibujos CSS de navegación y unificar iconografía sin tocar datos. | **Recomendada para implementación**, como única dependencia nueva probable. Importar iconos concretos y mantener etiquetas accesibles; no usar iconos como único texto de navegación. |
| Recharts | Es una librería de charts de React, pero el gráfico financiero principal ya está resuelto con `lightweight-charts`. Las tarjetas de mercado no reciben aún series históricas para minigráficos. | **No incorporar ahora.** Duplica capacidad de gráficos; no usarla para fabricar trends que el feed actual no entrega. |
| Motion for React | La documentación declara compatibilidad desde React 18.2, por lo que la versión actual de React entra en ese rango. No necesita configuración especial de Vite. | **No incorporar ahora.** Hover, transición de selección y cambios de panel caben en CSS; ya hay reglas de movimiento reducido y no se requiere una interacción compleja. |

Referencias técnicas: [Tailwind con Vite](https://tailwindcss.com/docs/installation/using-vite), [configuración Vite de shadcn/ui](https://ui.shadcn.com/docs/installation/vite), [Lucide React](https://lucide.dev/guide/react/getting-started), [metadatos de peer dependencies de Lucide React](https://github.com/lucide-icons/lucide/blob/main/packages/lucide-react/package.json), [instalación de Motion para React](https://motion.dev/docs/react-installation) y [Recharts](https://recharts.org/).

Con la autorización ya concedida, no hace falta pedir permiso para instalar Lucide si la dirección visual se aprueba y se llega a la fase de implementación. No hay motivo técnico para instalar Tailwind, shadcn/ui, Recharts o Motion durante esta auditoría.

## Etapas de implementación

1. **Base visual y shell:** tokens esmeralda, tipografía, escalas, foco, sidebar desktop, cabecera y adaptación móvil. Reutilizar rutas y controles actuales.
2. **Mercados y detalle:** rediseñar jerarquía, filtros, tabla, estados y métricas; conservar todos los campos actuales y el gráfico existente. Limitar tarjetas a datos reales disponibles.
3. **Operar:** distribución de escritorio, selector, pestañas y paneles visuales para Spot/apalancamiento. No cambiar formularios, reglas, validación ni callbacks financieros.
4. **Cartera:** resumen, asignación, posiciones, seguimiento e historial; cubrir explícitamente precio ausente, estado privado, vacío, guardado y error.
5. **Herramientas, cuenta y legal:** panel de proyección, escenarios, diálogos de acceso/perfil y páginas informativas con la misma capa visual.
6. **Ajuste responsive y verificación:** revisar español/portugués, contraste, teclado, ancho 320 px, tamaño de bundle y regresiones. Corregir solo presentación.

## Verificaciones necesarias para la implementación

- Ejecutar `npm test`, `npm run build` (incluye TypeScript) y `npm run lint`; confirmar `npm ls --depth=0` después de instalar Lucide y revisar el diff de `package.json` y `package-lock.json`.
- Mantener y ejecutar las pruebas existentes de rutas, traducciones, mercados, operación, cartera, acceso, perfil y componentes: `App.test.tsx`, `PantallaMercado.test.tsx`, `PantallasMultiActivo.test.tsx`, `CarteraYOperar.test.tsx`, `PanelApalancamiento.test.tsx`, `PanelAcceso.test.tsx`, `SelectorIdioma.test.tsx`, `ComoFunciona.test.tsx` y las pruebas de rutas/i18n.
- Prueba manual en 1440 px, 1024 px, 768 px, 390 px y 320 px: navegación, búsqueda/filtros, cambio de activo, velas e intervalos, carga/error/reintento, acceso, compra/venta simulada, apalancamiento, secciones de cartera, filtros del historial y herramientas.
- Revisar con precios vigentes, no vigentes y ausentes; confirmar que un dato ausente no se transforma en cero ni genera un total parcial, y que el estado de conexión se entiende sin depender solo del color.
- Revisar navegación por teclado, foco de diálogos, nombres accesibles de iconos/controles, tamaño táctil, contraste de texto y funcionamiento con movimiento reducido.
- No alterar `src/engine`, contratos de persistencia, claves `crypto-demo:*`, tablas Supabase, sesiones ni conexiones Binance. El resultado esperado es exclusivamente visual.
