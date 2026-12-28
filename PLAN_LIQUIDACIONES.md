# Plan: detectar liquidaciones al abrir la app

## Objetivo

Al iniciar la app, revisar si el mark price llegó a un nivel de liquidación mientras la app estaba cerrada. Si ocurrió, registrar la liquidación una sola vez y quitar esa posición de las posiciones abiertas.

La revisión usa velas de mark price de Binance USDⓈ-M, no velas Spot. No necesita claves de Binance. El endpoint devuelve OHLC y tiempos de apertura/cierre; las velas se identifican por su hora de apertura. La API permite `startTime`, `endTime` y `limit`; la documentación oficial publica un máximo actual de 1500 velas por petición. [Documentación de Binance: Mark Price Kline](https://developers.binance.com/docs/derivatives/usds-margined-futures/market-data/rest-api/Mark-Price-Kline-Candlestick-Data)

## Encaje con la base actual

- La posición ya guarda `simbolo`, `lado`, `timestamp`, `precioLiquidacion` calculable y los datos necesarios para volver a usar el motor: `src/engine/tipos.ts`.
- El historial registra liquidaciones como `OperacionLiquidacion`, y `liquidarAutomaticamente` elimina la posición abierta y añade el evento: `src/data/carteraUnificada.ts`.
- La cartera local se carga y persiste en `crypto-demo:cartera:v2`. El arranque debe esperar a que termine esa carga antes de revisar.
- Hoy el flujo en vivo se ejecuta en `ProveedorCartera` y termina en `useCartera.liquidarPorMark`. La revisión histórica debe integrarse en ese dueño del ciclo de vida, no en las pantallas.
- Añadir la consulta REST a Binance en `src/data/` y mantener la evaluación financiera en funciones puras. No mover llamadas de red al motor `src/engine/`.

## Secuencia de arranque propuesta

1. Cargar la cartera guardada. Si aún no está lista, no iniciar el catch-up.
2. Tomar una foto de las posiciones que están abiertas en ese momento. Si no hay ninguna, terminar sin pedir datos.
3. Agruparlas por símbolo. Por cada símbolo con posiciones abiertas, pedir las velas desde la apertura más antigua relevante hasta el último minuto ya cerrado. Usar `interval=1m` para reducir el intervalo ciego; no pedir símbolos sin posiciones.
4. Mientras se consulta el historial, iniciar o mantener la suscripción de mark price en vivo y guardar temporalmente los mensajes recibidos. Así no se pierde el tramo entre la última vela cerrada y la respuesta HTTP.
5. Ordenar y validar las velas históricas. Evaluarlas cronológicamente contra las posiciones que sigan abiertas. Después reproducir los marks en vivo guardados, también en orden de tiempo, y continuar con el stream normal.
6. Marcar el catch-up como completo solo si se recibieron y procesaron todas las páginas necesarias para todos los símbolos con posiciones. Hasta entonces, bloquear nuevas operaciones apalancadas o mostrar que la cartera aún se está revisando, para que una posición recién abierta no se evalúe contra velas anteriores a su apertura.

## Qué velas pedir y cómo paginar

- Una petición por símbolo, `interval=1m`, con `symbol`, `startTime`, `endTime` y un `limit` explícito. El límite oficial es 1500; usar páginas menores o iguales a ese máximo.
- Para cada símbolo, empezar en el minuto de apertura más antiguo entre sus posiciones abiertas. Avanzar páginas usando el tiempo de apertura de la última vela recibida más 60 000 ms como siguiente `startTime`. Parar al alcanzar `endTime` o una respuesta vacía. Detectar una página repetida o sin avance para no quedar en un bucle.
- Excluir la vela que todavía estaba en curso en `endTime`: no tratar sus OHLC como cerrados. El mark en vivo cubre el presente.
- Convertir los precios de texto a números finitos positivos; rechazar filas mal formadas. Ordenar por apertura y quitar duplicados por `(símbolo, openTime)`.
- Guardar `openTime` y `closeTime` de la vela (índices 0 y 6), además de `high` y `low` (índices 2 y 3). Los datos de apertura, cierre y otros campos no hacen falta para detectar el cruce.

## No contar movimientos anteriores a la apertura

Una vela de un minuto puede incluir tanto precios previos como posteriores a la apertura de una posición. Su mínimo/máximo no incluye la hora exacta en que pasó el extremo. Usarlo completo podría liquidar falsamente una posición por un movimiento que pasó antes de abrirla.

Regla inicial recomendada: para cada posición evaluar solo velas cuya apertura sea igual o posterior al primer límite de minuto que no sea anterior al `posicion.timestamp`:

```text
primeraVelaCompleta = ceil(posicion.timestamp / 60_000) * 60_000
evaluar vela si vela.openTime >= primeraVelaCompleta
```

Si la posición se abrió justo en el límite del minuto, se incluye esa vela. Si se abrió a mitad del minuto, se omite ese primer minuto parcial. Esto evita falsos positivos con OHLC, a costa de no detectar una liquidación que pudo ocurrir después de la apertura y antes del próximo límite de minuto. Documentar esta limitación como una aproximación educativa; no inventar una hora exacta a partir de OHLC. Para eliminar ese hueco haría falta una fuente histórica de mark price más granular que permita ubicar el cruce.

El filtro se aplica **por posición**, aunque una petición de símbolo devuelva velas compartidas. En el mismo símbolo puede haber posiciones abiertas en momentos distintos.

## Detección y registro

- Evaluar velas en orden cronológico y reevaluar el conjunto de posiciones que aún siga abierto después de cada vela.
- Para un Long, hay cruce si `low <= precioLiquidacion`. Para un Short, si `high >= precioLiquidacion`. `precioLiquidacion` debe calcularse con la configuración vigente del motor; con las tasas actuales equivale al umbral de la regla de mantenimiento más taker.
- Al encontrar el primer cruce posterior a la apertura, liquidar la posición una vez y sacarla del conjunto de posiciones abiertas antes de procesar la siguiente vela. Las velas siguientes no deben generar otro evento para esa posición.
- Llamar a la misma lógica de liquidación que usa el flujo normal para mantener saldo, margen, resultado e historial coherentes. Para el registro histórico, usar el extremo adverso de la vela (`low` en Long, `high` en Short) como `precioMark` de la simulación. Guardar como `timestamp` el cierre de esa vela y tratarlo como una hora aproximada, no como la hora real del cruce. El evento debe conservar `origen: 'automatica'`.
- El modelo actual elimina la posición abierta cuando se liquida. Esa es la defensa principal contra una segunda liquidación en un reinicio: la siguiente revisión solo empieza con posiciones todavía abiertas. También verificar el historial por `posicion.id` antes de insertar, por si un estado antiguo o una respuesta repetida ya contiene la liquidación.
- Ejecutar catch-up y liquidaciones en vivo por la misma cola de mutaciones. No permitir que ambas rutas escriban estados basados en una misma foto antigua.

## Si falla Binance o la respuesta está incompleta

- No interpretar un fallo, timeout, JSON inválido o paginación incompleta como “no hubo liquidaciones”. No marcar ese símbolo como revisado.
- No liquidar con datos parciales del símbolo que falló: podría faltar justo la vela del cruce. Se puede conservar el resultado completo de otros símbolos, pero cada símbolo debe tener un resultado de catch-up independiente y visible.
- Mantener abiertas las posiciones cuyo historial no quedó verificado, mostrar un aviso sencillo y ofrecer reintentar. Al reintentar, volver a consultar desde la apertura de las posiciones aún abiertas; la deduplicación evita repetir eventos ya registrados.
- El stream actual puede seguir liquidando cruces en tiempo real durante el fallo histórico. Esa operación también debe ser idempotente y serializada; no convertir la falta de historial en permiso para marcar el catch-up como completo.
- Si se decide bloquear operaciones durante el fallo, mantener el bloqueo hasta que el catch-up termine o el usuario elija explícitamente continuar con la limitación explicada. No borrar ni reiniciar la cartera por un fallo de red.

## Idempotencia y concurrencia

En la cartera local actual no hay varios dispositivos sincronizados; sí puede haber repetición por recarga, reintento o solapamiento entre HTTP y WebSocket.

- Identificar una liquidación por `posicion.id` y `tipo: 'liquidacion'`. Antes de aplicarla, confirmar que la posición sigue abierta y no existe ya en `operacionesApalancadas` una liquidación para ese id.
- Procesar el cambio de estado de forma serializada: comprobar posición abierta, generar evento, quitar posición y persistir el nuevo estado como una sola mutación lógica.
- Si la escritura local falla, no anunciar éxito ni retirar de memoria una posición sin haber persistido. Permitir reintentar.
- En overlap HTTP/stream, una sola ruta gana la cola; la segunda vuelve a leer el estado actual y encuentra que la posición ya está cerrada.

## Tests necesarios

1. Constructor de URL: símbolo, `interval=1m`, límites de tiempo y límite de resultados; paginación sin huecos y con avance estricto.
2. Parser: filas válidas, precios en formato texto, respuesta vacía, fila mal formada, precio no finito, duplicados y orden desordenado.
3. Filtro por apertura: incluye apertura exacta al minuto; omite el minuto parcial; posiciones del mismo símbolo con aperturas distintas reciben filtros distintos.
4. Detección: Long cruza con el mínimo, Short con el máximo, y no cruza cuando el extremo no alcanza el umbral.
5. Orden temporal: procesa la primera vela que cruza y registra una sola liquidación aunque varias velas posteriores sigan cruzando.
6. Estado de cartera: elimina la posición liquidada, conserva posiciones no cruzadas, actualiza el historial con `origen: 'automatica'` y no repite una liquidación ya existente.
7. Reinicio/reintento: ejecutar dos veces sobre la cartera persistida produce un único evento; fallo de escritura no reporta liquidación completada.
8. Red: timeout o error HTTP, JSON incorrecto y una página intermedia fallida dejan el catch-up incompleto y no liquidan con un historial parcial; un reintento puede completarlo.
9. Solapamiento: simular una vela histórica y un mark vivo que cruzan la misma posición; una sola liquidación queda guardada.
10. Integración de arranque: no pide velas sin posiciones, espera la carga inicial y no habilita operaciones apalancadas antes de terminar la revisión.

## Si las operaciones pasan al servidor

El navegador no debe ser quien decida o escriba una liquidación autoritativa. Un usuario podría alterar el estado cliente, dos dispositivos podrían competir y ninguno queda activo con la app cerrada.

- Mover el catch-up a una Edge Function o worker de servidor y activarlo al iniciar sesión además del trabajo programado mientras la app está cerrada.
- El servidor obtiene los marks históricos y procesa posiciones abiertas con la misma política de velas y la misma configuración financiera. El cliente solo solicita/consulta estado de sincronización y muestra el resultado.
- Hacer la liquidación dentro de una transacción/RPC: bloquear o actualizar condicionalmente la posición abierta y escribir el movimiento de liquidación con una clave única por `posicion_id`. Si otra ejecución ya la cerró, la segunda no hace nada.
- Mantener `opened_at` como timestamp confiable en el servidor. Si se conservan posiciones en JSON, usar control de versión y una operación atómica; con tablas separadas, una restricción única y una transacción hacen la deduplicación más clara.
- Reintentar por símbolo desde las posiciones que sigan abiertas. Un fallo de Binance deja ese símbolo pendiente; el cliente no debe “rellenar” el historial con su propio estado.
- Añadir pruebas de RPC/transacción e idempotencia con dos workers concurrentes, más una prueba en staging de caída entre actualizar la posición e insertar el historial. Debe confirmarse que la transacción revierte ambos cambios o guarda ambos.

## Decisiones que quedan explícitas

- Resolución de histórico: velas de mark price de 1 minuto.
- Vela parcial de apertura: se omite para evitar liquidaciones falsas; queda un hueco de hasta un minuto.
- Error o datos incompletos: no se considera catch-up exitoso y no se usa precio actual como sustituto.
- Marca temporal histórica: cierre de la vela que detectó el cruce, aproximado.
- Repetición: una liquidación como máximo por id de posición, protegida por estado abierto/cerrado y por deduplicación del historial.
