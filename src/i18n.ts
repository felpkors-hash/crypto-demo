export type Idioma = 'es' | 'pt-BR'

const ES = {
  Idioma: 'Idioma',
  Español: 'Español',
  'Português (Brasil)': 'Português (Brasil)',
  'EyesFX · Simulación y análisis educativo':
    'EyesFX · Simulación y análisis educativo',
  Inicio: 'Inicio',
  Mercados: 'Mercados',
  Operar: 'Operar',
  Historial: 'Historial',
  'Cómo funciona': 'Cómo funciona',
  'Información sobre EyesFX': 'Información sobre EyesFX',
  'Qué es EyesFX': 'Qué es EyesFX',
  'Una herramienta educativa para simular y analizar mercados. No es un exchange ni un servicio de asesoría.':
    'Una herramienta educativa para simular y analizar mercados. No es un exchange ni un servicio de asesoría.',
  Propósito: 'Propósito',
  'Practica la lectura de precios, comprende riesgos y observa resultados hipotéticos con datos de mercado; no predice ni garantiza resultados.':
    'Practica la lectura de precios, comprende riesgos y observa resultados hipotéticos con datos de mercado; no predice ni garantiza resultados.',
  'Compra y venta sin apalancamiento: el importe simulado compra una cantidad del activo y las comisiones se reflejan en saldo y resultado.':
    'Compra y venta sin apalancamiento: el importe simulado compra una cantidad del activo y las comisiones se reflejan en saldo y resultado.',
  'Abre posiciones Long o Short con margen aislado. El mark price puede liquidar la posición; podrías perder el margen aislado y la comisión de apertura.':
    'Abre posiciones Long o Short con margen aislado. El mark price puede liquidar la posición; podrías perder el margen aislado y la comisión de apertura.',
  'Qué significa demo': 'Qué significa demo',
  'Las cotizaciones vienen del mercado, pero el saldo, las operaciones y sus resultados son simulados. No se conectan cuentas ni se envían órdenes a exchanges.':
    'Las cotizaciones vienen del mercado, pero el saldo, las operaciones y sus resultados son simulados. No se conectan cuentas ni se envían órdenes a exchanges.',
  'Qué datos se guardan': 'Qué datos se guardan',
  'La cartera incluye saldo, activos Spot, posiciones e historial; se conserva en el navegador y, al iniciar sesión, se sincroniza con Supabase. Al registrarte, Supabase Auth administra el correo y la contraseña, y el perfil incluye nombre, apellido, contacto y fecha de nacimiento. La preferencia de idioma se guarda en el navegador.':
    'La cartera incluye saldo, activos Spot, posiciones e historial; se conserva en el navegador y, al iniciar sesión, se sincroniza con Supabase. Al registrarte, Supabase Auth administra el correo y la contraseña, y el perfil incluye nombre, apellido, contacto y fecha de nacimiento. La preferencia de idioma se guarda en el navegador.',
  'Navegación principal': 'Navegación principal',
  'Navegación móvil': 'Navegación móvil',
  'Cargando pantalla…': 'Cargando pantalla…',
  'Valor total': 'Valor total',
  'Valor total de la cartera': 'Valor total de la cartera',
  'Saldo disponible': 'Saldo disponible',
  'Valor Spot': 'Valor Spot',
  'Valor apalancado': 'Valor apalancado',
  'USDT margen': 'USDT margen',
  activa: 'activa',
  activas: 'activas',
  'PnL no realizado': 'PnL no realizado',
  'Asignación actual': 'Asignación actual',
  'Distribución por activo': 'Distribución por activo',
  'Esperando precios actualizados': 'Esperando precios actualizados',
  Saldo: 'Saldo',
  'USDT disponible': 'USDT disponible',
  'Futuros · margen aislado': 'Futuros · margen aislado',
  'Posiciones abiertas': 'Posiciones abiertas',
  'Todavía no tienes posiciones apalancadas.':
    'Todavía no tienes posiciones apalancadas.',
  'Valor de mercado': 'Valor de mercado',
  'Ver mercados': 'Ver mercados',
  Gestionar: 'Gestionar',
  'Mercado cripto · datos públicos de Binance':
    'Mercado cripto · datos públicos de Binance',
  'Precios spot en vivo, cambio de las últimas 24 horas y mark price para las operaciones apalancadas.':
    'Precios spot en vivo, cambio de las últimas 24 horas y mark price para las operaciones apalancadas.',
  'Precios de activos': 'Precios de activos',
  Activo: 'Activo',
  'Precio spot': 'Precio spot',
  'Cambio 24 h': 'Cambio 24 h',
  'Mark price': 'Mark price',
  'Herramienta educativa de simulación y análisis. El saldo y las operaciones son ficticios; las cotizaciones son de mercado. No ofrece predicciones ni promesas y no opera con dinero real ni envía órdenes a exchanges.':
    'Herramienta educativa de simulación y análisis. El saldo y las operaciones son ficticios; las cotizaciones son de mercado. No ofrece predicciones ni promesas y no opera con dinero real ni envía órdenes a exchanges.',
  'Precios de mercado en vivo': 'Precios de mercado en vivo',
  'Seleccionar activo': 'Seleccionar activo',
  'Precio spot:': 'Precio spot:',
  'Mark price:': 'Mark price:',
  'Intervalo de velas': 'Intervalo de velas',
  'Cargando velas de {codigo}…': 'Cargando velas de {codigo}…',
  Reintentar: 'Reintentar',
  'Tipo de operación': 'Tipo de operación',
  Apalancamiento: 'Apalancamiento',
  'Gráfico de velas de {simbolo} spot': 'Gráfico de velas de {simbolo} spot',
  'Actividad de cartera': 'Actividad de cartera',
  Tipo: 'Tipo',
  'Todos los movimientos': 'Todos los movimientos',
  Movimientos: 'Movimientos',
  Spot: 'Spot',
  'Todos los activos': 'Todos los activos',
  movimiento: 'movimiento',
  movimientos: 'movimientos',
  'No hay movimientos que coincidan con estos filtros.':
    'No hay movimientos que coincidan con estos filtros.',
  'Resultado:': 'Resultado:',
  'Compra Spot': 'Compra Spot',
  'Venta Spot': 'Venta Spot',
  'Apertura apalancada': 'Apertura apalancada',
  'Cierre total': 'Cierre total',
  'Cierre parcial': 'Cierre parcial',
  Liquidación: 'Liquidación',
  'Liquidación automática': 'Liquidación automática',
  'Long {leverage}x · margen {margin} USDT': 'Long {leverage}x · margen {margin} USDT',
  'Long {leverage}x · {price} USDT': 'Long {leverage}x · {price} USDT',
  'Short {leverage}x · margen {margin} USDT': 'Short {leverage}x · margen {margin} USDT',
  'Short {leverage}x · {price} USDT': 'Short {leverage}x · {price} USDT',
  'Cargando tu cartera desde la nube…': 'Cargando tu cartera desde la nube…',
  'Inicia sesión para guardar y sincronizar tu cartera entre dispositivos.':
    'Inicia sesión para guardar y sincronizar tu cartera entre dispositivos.',
  Cerrar: 'Cerrar',
  'Primer inicio de sesión': 'Primer inicio de sesión',
  '¿Subir tu cartera local?': '¿Subir tu cartera local?',
  'Todavía no tienes una cartera guardada en la nube, pero encontramos datos locales en este dispositivo. Elige qué quieres hacer antes de continuar:':
    'Todavía no tienes una cartera guardada en la nube, pero encontramos datos locales en este dispositivo. Elige qué quieres hacer antes de continuar:',
  'Activos Spot': 'Activos Spot',
  'Guardando…': 'Guardando…',
  'Subir mi cartera local': 'Subir mi cartera local',
  'Empezar con una cartera nueva': 'Empezar con una cartera nueva',
  'Última actualización: {hora} (hora local)': 'Última actualización: {hora} (hora local)',
  'Esperando el primer dato…': 'Esperando el primer dato…',
  'Precio desactualizado: {segundos} s sin actualizar (más de 10 s).':
    'Precio desactualizado: {segundos} s sin actualizar (más de 10 s).',
  Conectado: 'Conectado',
  'Conectando…': 'Conectando…',
  'Reconectando (intento {intento})…': 'Reconectando (intento {intento})…',
  'Reconectando…': 'Reconectando…',
  Desconectado: 'Desconectado',
  'Último precio spot': 'Último precio spot',
  'Algo salió mal': 'Algo salió mal',
  'No se pudo mostrar esta pantalla.': 'No se pudo mostrar esta pantalla.',
  Recargar: 'Recargar',
  'Verificando…': 'Verificando…',
  'Cuenta activa': 'Cuenta activa',
  'Cerrando sesión…': 'Cerrando sesión…',
  'Cerrar sesión': 'Cerrar sesión',
  'Introduce tu correo y tu contraseña.': 'Introduce tu correo y tu contraseña.',
  'Completa nombre, apellido y contacto.': 'Completa nombre, apellido y contacto.',
  'Acepta el aviso de privacidad y simulación para continuar.':
    'Acepta el aviso de privacidad y simulación para continuar.',
  'Cuenta creada. Revisa tu correo para confirmarla antes de iniciar sesión.':
    'Cuenta creada. Revisa tu correo para confirmarla antes de iniciar sesión.',
  'Sincronización en la nube': 'Sincronización en la nube',
  'Iniciar sesión': 'Iniciar sesión',
  'Crear cuenta': 'Crear cuenta',
  'Cerrar ventana': 'Cerrar ventana',
  'Modo de acceso': 'Modo de acceso',
  Entrar: 'Entrar',
  Registrarse: 'Registrarse',
  'Correo electrónico': 'Correo electrónico',
  'tu@correo.com': 'tu@correo.com',
  Nombre: 'Nombre',
  Apellido: 'Apellido',
  'Contacto (teléfono o WhatsApp)': 'Contacto (teléfono o WhatsApp)',
  'Fecha de nacimiento': 'Fecha de nacimiento',
  Contraseña: 'Contraseña',
  'Confirmar contraseña': 'Confirmar contraseña',
  'Mínimo 8 caracteres': 'Mínimo 8 caracteres',
  'Repite tu contraseña': 'Repite tu contraseña',
  'Acepto que se guarden mi nombre, apellido, correo y contacto. La app es una simulación: no maneja dinero ni órdenes reales.':
    'Acepto que se guarden mi nombre, apellido, correo y contacto. La app es una simulación: no maneja dinero ni órdenes reales.',
  'Procesando…': 'Procesando…',
  'Entrar a mi cartera': 'Entrar a mi cartera',
  'Mi perfil': 'Mi perfil',
  Cuenta: 'Cuenta',
  'Código de usuario:': 'Código de usuario:',
  'Fecha de nacimiento:': 'Fecha de nacimiento:',
  'No registrada': 'No registrada',
  'Perfil guardado.': 'Perfil guardado.',
  'Guardar perfil': 'Guardar perfil',
  'Cargando…': 'Cargando…',
  'No se pudo cargar el perfil.': 'No se pudo cargar el perfil.',
  'No se pudo guardar el perfil.': 'No se pudo guardar el perfil.',
  'Correo o contraseña incorrectos.': 'Correo o contraseña incorrectos.',
  'Confirma tu correo electrónico antes de iniciar sesión.':
    'Confirma tu correo electrónico antes de iniciar sesión.',
  'Ese correo ya está registrado.': 'Ese correo ya está registrado.',
  'La contraseña no cumple los requisitos mínimos.':
    'La contraseña no cumple los requisitos mínimos.',
  'No se pudo conectar. Revisa tu conexión e inténtalo de nuevo.':
    'No se pudo conectar. Revisa tu conexión e inténtalo de nuevo.',
  'No se pudo completar la operación de sesión.':
    'No se pudo completar la operación de sesión.',
  'Supabase no está configurado.': 'Supabase no está configurado.',
  'La contraseña debe tener al menos 8 caracteres.':
    'La contraseña debe tener al menos 8 caracteres.',
  'Las contraseñas no coinciden.': 'Las contraseñas no coinciden.',
  'Debes tener al menos 18 años para crear una cuenta.':
    'Debes tener al menos 18 años para crear una cuenta.',
  'Inicia sesión': 'Inicia sesión',
  'Introduce un número.': 'Introduce un número.',
  'Formato ambiguo: no uses separadores de miles. Escribe la coma o el punto solo para decimales (por ejemplo, 1000,50 o 1000.50, no 1.000,50).':
    'Formato ambiguo: no uses separadores de miles. Escribe la coma o el punto solo para decimales (por ejemplo, 1000,50 o 1000.50, no 1.000,50).',
  'Número no válido. Escribe solo dígitos y, si hay decimales, coma o punto (por ejemplo, 0,01 o 0.01).':
    'Número no válido. Escribe solo dígitos y, si hay decimales, coma o punto (por ejemplo, 0,01 o 0.01).',
  'Cuenta cambió en otro dispositivo.': 'Cuenta cambió en otro dispositivo.',
  'Tu cartera cambió en otro dispositivo. Ya la actualizamos; revisa antes de repetir la operación.':
    'Tu cartera cambió en otro dispositivo. Ya la actualizamos; revisa antes de repetir la operación.',
  'Tu cartera cambió en otro dispositivo. Ya la actualizamos.':
    'Tu cartera cambió en otro dispositivo. Ya la actualizamos.',
  'Tu sesión expiró. Vuelve a iniciar sesión para guardar cambios.':
    'Tu sesión expiró. Vuelve a iniciar sesión para guardar cambios.',
  'No se pudo leer la cartera guardada en la nube.':
    'No se pudo leer la cartera guardada en la nube.',
  'Sin conexión con la nube. Revisa tu internet e inténtalo de nuevo.':
    'Sin conexión con la nube. Revisa tu internet e inténtalo de nuevo.',
  'No se pudo sincronizar la cartera con la nube.':
    'No se pudo sincronizar la cartera con la nube.',
  'No se pudo guardar la operación. Revisa tu conexión e inténtalo de nuevo.':
    'No se pudo guardar la operación. Revisa tu conexión e inténtalo de nuevo.',
  'Inicia sesión para operar.': 'Inicia sesión para operar.',
  'Espera un momento mientras se carga tu cartera.':
    'Espera un momento mientras se carga tu cartera.',
  'El resultado es incierto. Recarga la cartera antes de volver a operar.':
    'El resultado es incierto. Recarga la cartera antes de volver a operar.',
  'Sin conexión con el precio spot. Las operaciones están desactivadas.':
    'Sin conexión con el precio spot. Las operaciones están desactivadas.',
  'Sin conexión con el mark price. Las operaciones están desactivadas.':
    'Sin conexión con el mark price. Las operaciones están desactivadas.',
  'Esperando el precio spot para permitir operaciones.':
    'Esperando el precio spot para permitir operaciones.',
  'Esperando el mark price para permitir operaciones.':
    'Esperando el mark price para permitir operaciones.',
  'El precio spot lleva más de 10 segundos sin actualizarse. Las operaciones están desactivadas.':
    'El precio spot lleva más de 10 segundos sin actualizarse. Las operaciones están desactivadas.',
  'El mark price lleva más de 10 segundos sin actualizarse. Las operaciones están desactivadas.':
    'El mark price lleva más de 10 segundos sin actualizarse. Las operaciones están desactivadas.',
  'Saldo insuficiente para cubrir el margen y la comisión de apertura.':
    'Saldo insuficiente para cubrir el margen y la comisión de apertura.',
  'El margen debe ser mayor que 0 USDT.': 'El margen debe ser mayor que 0 USDT.',
  'El precio de mercado no es válido.': 'El precio de mercado no es válido.',
  'El apalancamiento debe estar entre 1 y 100.':
    'El apalancamiento debe estar entre 1 y 100.',
  'El porcentaje de cierre parcial no es válido.':
    'El porcentaje de cierre parcial no es válido.',
  'La posición debe liquidarse.': 'La posición debe liquidarse.',
  'La posición ya no está abierta.': 'La posición ya no está abierta.',
  'Ya existe una posición con ese identificador.':
    'Ya existe una posición con ese identificador.',
  'Liquidación automática de la posición {lado}: el mark price ({mark} USDT) alcanzó el precio de liquidación ({liquidacion} USDT). Se perdió el margen aislado de {margen} USDT y la comisión de apertura de {comision} USDT.':
    'Liquidación automática de la posición {lado}: el mark price ({mark} USDT) alcanzó el precio de liquidación ({liquidacion} USDT). Se perdió el margen aislado de {margen} USDT y la comisión de apertura de {comision} USDT.',
  'Liquidación al intentar cerrar la posición {lado}: el mark price ({mark} USDT) ya estaba en zona de liquidación (precio de liquidación: {liquidacion} USDT). Se perdió el margen aislado de {margen} USDT y la comisión de apertura de {comision} USDT.':
    'Liquidación al intentar cerrar la posición {lado}: el mark price ({mark} USDT) ya estaba en zona de liquidación (precio de liquidación: {liquidacion} USDT). Se perdió el margen aislado de {margen} USDT y la comisión de apertura de {comision} USDT.',
  'Posición cerrada. Resultado neto: {resultado} USDT.':
    'Posición cerrada. Resultado neto: {resultado} USDT.',
  'Cierre parcial del {fraccion} realizado. Resultado neto: {resultado} USDT.':
    'Cierre parcial del {fraccion} realizado. Resultado neto: {resultado} USDT.',
  'Mark price actual:': 'Mark price actual:',
  Margen: 'Margen',
  'Margen aislado': 'Margen aislado',
  'Se cerró la posición {posicion} a {precio} USDT.':
    'Se cerró la posición {posicion} a {precio} USDT.',
  'Se cerró el {fraccion} de la posición {posicion} a {precio} USDT.':
    'Se cerró el {fraccion} de la posición {posicion} a {precio} USDT.',
  Entendido: 'Entendido',
  'Abrir posición apalancada': 'Abrir posición apalancada',
  'Opera {simbolo} con margen aislado. La posición se abre con orden de mercado y comisión taker.':
    'Opera {simbolo} con margen aislado. La posición se abre con orden de mercado y comisión taker.',
  'Lado de la posición': 'Lado de la posición',
  'Margen en USDT': 'Margen en USDT',
  'Margen aislado que se descuenta del saldo junto con la comisión de apertura. Acepta coma o punto decimal.':
    'Margen aislado que se descuenta del saldo junto con la comisión de apertura. Acepta coma o punto decimal.',
  'Apalancamiento (1x a 100x)': 'Apalancamiento (1x a 100x)',
  'Multiplica el tamaño de la posición y el riesgo del margen.':
    'Multiplica el tamaño de la posición y el riesgo del margen.',
  'Aviso de riesgo:': 'Aviso de riesgo:',
  'Con apalancamiento puedes perder todo el margen aislado y la comisión de apertura si el mark price alcanza el precio de liquidación. La liquidación es automática y nunca perderás más que ese margen y esa comisión.':
    'Con apalancamiento puedes perder todo el margen aislado y la comisión de apertura si el mark price alcanza el precio de liquidación. La liquidación es automática y nunca perderás más que ese margen y esa comisión.',
  Lado: 'Lado',
  'Precio mark': 'Precio mark',
  'Tamaño de la posición': 'Tamaño de la posición',
  Cantidad: 'Cantidad',
  'Comisión de apertura': 'Comisión de apertura',
  'Saldo restante': 'Saldo restante',
  'Precio de liquidación': 'Precio de liquidación',
  'Se liquidará automáticamente si el mark price baja hasta {precio} USDT o menos.':
    'Se liquidará automáticamente si el mark price baja hasta {precio} USDT o menos.',
  'Se liquidará automáticamente si el mark price sube hasta {precio} USDT o más.':
    'Se liquidará automáticamente si el mark price sube hasta {precio} USDT o más.',
  'Esperando el mark price para calcular la vista previa.':
    'Esperando el mark price para calcular la vista previa.',
  'Introduce margen en USDT y apalancamiento para ver la vista previa.':
    'Introduce margen en USDT y apalancamiento para ver la vista previa.',
  'Revisa el margen y el apalancamiento para ver la vista previa.':
    'Revisa el margen y el apalancamiento para ver la vista previa.',
  'Revisa el margen y el apalancamiento.':
    'Revisa el margen y el apalancamiento.',
  'Confirmar apertura': 'Confirmar apertura',
  posición: 'posición',
  posiciones: 'posiciones',
  'No hay posiciones abiertas.': 'No hay posiciones abiertas.',
  'Precio de entrada': 'Precio de entrada',
  'Precio de cierre': 'Precio de cierre',
  'PnL bruto': 'PnL bruto',
  'Comisión de cierre': 'Comisión de cierre',
  'Monto devuelto al saldo': 'Monto devuelto al saldo',
  'Resultado neto': 'Resultado neto',
  'Fracción cerrada': 'Fracción cerrada',
  'Margen restante': 'Margen restante',
  'Cantidad restante': 'Cantidad restante',
  Apertura: 'Apertura',
  'Se abrió una posición {posicion} con margen aislado de {margen} USDT.':
    'Se abrió una posición {posicion} con margen aislado de {margen} USDT.',
  'Cierre parcial de': 'Cierre parcial de',
  'Liquidación al intentar cerrar': 'Liquidación al intentar cerrar',
  Posición: 'Posición',
  'Margen perdido': 'Margen perdido',
  'Comisión de apertura perdida': 'Comisión de apertura perdida',
  Origen: 'Origen',
  Automática: 'Automática',
  'Intento de cierre': 'Intento de cierre',
  'Historial de operaciones apalancadas':
    'Historial de operaciones apalancadas',
  operación: 'operación',
  operaciones: 'operaciones',
  'Aún no hay operaciones apalancadas.': 'Aún no hay operaciones apalancadas.',
  'Se liquidará si el mark price alcanza {precio} USDT o menos.':
    'Se liquidará si el mark price alcanza {precio} USDT o menos.',
  'Se liquidará si el mark price alcanza {precio} USDT o más.':
    'Se liquidará si el mark price alcanza {precio} USDT o más.',
  'Cerrar posición {posicion}': 'Cerrar posición {posicion}',
  'Cerrar total': 'Cerrar total',
  'Cerrar 25 %': 'Cerrar 25 %',
  'Cerrar 50 %': 'Cerrar 50 %',
  'Cerrar 75 %': 'Cerrar 75 %',
  'Saldo insuficiente para pagar el importe y la comisión.':
    'Saldo insuficiente para pagar el importe y la comisión.',
  'La cantidad en {activo} debe ser mayor que 0.':
    'La cantidad en {activo} debe ser mayor que 0.',
  'El monto en USDT debe ser mayor que 0.':
    'El monto en USDT debe ser mayor que 0.',
  'El precio spot no es válido.': 'El precio spot no es válido.',
  'El importe en USDT debe ser mayor que 0.':
    'El importe en USDT debe ser mayor que 0.',
  'El importe supera el valor de {activo} disponible.':
    'El importe supera el valor de {activo} disponible.',
  'No tienes suficiente {activo} para vender esa cantidad.':
    'No tienes suficiente {activo} para vender esa cantidad.',
  Compra: 'Compra',
  Venta: 'Venta',
  Precio: 'Precio',
  Comisión: 'Comisión',
  'Total pagado': 'Total pagado',
  Recibido: 'Recibido',
  'Ganancia / pérdida realizada': 'Ganancia / pérdida realizada',
  'Esperando el precio spot para calcular la vista previa.':
    'Esperando el precio spot para calcular la vista previa.',
  'No hay saldo disponible para comprar.': 'No hay saldo disponible para comprar.',
  'Revisa el importe para ver la vista previa.':
    'Revisa el importe para ver la vista previa.',
  'Introduce un monto en USDT para ver la vista previa.':
    'Introduce un monto en USDT para ver la vista previa.',
  'Introduce una cantidad en {activo} para ver la vista previa.':
    'Introduce una cantidad en {activo} para ver la vista previa.',
  'Introduce un importe en USDT para ver la vista previa.':
    'Introduce un importe en USDT para ver la vista previa.',
  'No tienes {activo} para vender.': 'No tienes {activo} para vender.',
  'Revisa la vista previa para vender todo tu {activo}.':
    'Revisa la vista previa para vender todo tu {activo}.',
  'Comprar {activo}': 'Comprar {activo}',
  'Escribe en USDT o {activo} y revisa la conversión al precio spot.':
    'Escribe en USDT o {activo} y revisa la conversión al precio spot.',
  'Monto en USDT': 'Monto en USDT',
  'Cantidad en {activo}': 'Cantidad en {activo}',
  'Unidad para comprar': 'Unidad para comprar',
  Máximo: 'Máximo',
  'Acepta coma o punto decimal: 0,01 o 0.01. Sin separadores de miles.':
    'Acepta coma o punto decimal: 0,01 o 0.01. Sin separadores de miles.',
  'Valor de compra': 'Valor de compra',
  Recibes: 'Recibes',
  'Total a pagar': 'Total a pagar',
  'Confirmar compra': 'Confirmar compra',
  'Vender {activo}': 'Vender {activo}',
  'Escribe en {activo} o USDT y revisa la conversión al precio spot.':
    'Escribe en {activo} o USDT y revisa la conversión al precio spot.',
  'Importe en USDT': 'Importe en USDT',
  'Unidad para vender': 'Unidad para vender',
  'Vender todo': 'Vender todo',
  '{activo} vendidos': '{activo} vendidos',
  'Valor de venta': 'Valor de venta',
  'Confirmar venta': 'Confirmar venta',
  'Historial de operaciones Spot': 'Historial de operaciones Spot',
  'Aún no hay operaciones spot.': 'Aún no hay operaciones spot.',
  'Mi cartera BTC': 'Mi cartera BTC',
  'Spot sin apalancamiento y futuros con margen aislado':
    'Spot sin apalancamiento y futuros con margen aislado',
  'Reiniciar cartera': 'Reiniciar cartera',
  '¿Reiniciar la cartera? Se restaurarán 10.000 USDT y se borrarán los activos Spot, las posiciones apalancadas y todos los historiales.':
    '¿Reiniciar la cartera? Se restaurarán 10.000 USDT y se borrarán los activos Spot, las posiciones apalancadas y todos los historiales.',
  'Sí, reiniciar': 'Sí, reiniciar',
  Cancelar: 'Cancelar',
  'Resumen de la cartera': 'Resumen de la cartera',
  'BTC en cartera': 'BTC en cartera',
  'Valor de los BTC': 'Valor de los BTC',
  'PnL Spot': 'PnL Spot',
  'Valor de las posiciones': 'Valor de las posiciones',
  'PnL apalancado': 'PnL apalancado',
  'Secciones de la cartera': 'Secciones de la cartera',
  'No se pudo cargar el historial de velas de Binance.':
    'No se pudo cargar el historial de velas de Binance.',
} as const

const PT_BR: Record<keyof typeof ES, string> = {
  Idioma: 'Idioma',
  Español: 'Espanhol',
  'Português (Brasil)': 'Português (Brasil)',
  'EyesFX · Simulación y análisis educativo':
    'EyesFX · Simulação e análise educativa',
  Inicio: 'Início',
  Mercados: 'Mercados',
  Operar: 'Negociar',
  Historial: 'Histórico',
  'Cómo funciona': 'Como funciona',
  'Información sobre EyesFX': 'Informações sobre a EyesFX',
  'Qué es EyesFX': 'O que é EyesFX',
  'Una herramienta educativa para simular y analizar mercados. No es un exchange ni un servicio de asesoría.':
    'Uma ferramenta educativa para simular e analisar mercados. Não é uma exchange nem um serviço de consultoria.',
  Propósito: 'Propósito',
  'Practica la lectura de precios, comprende riesgos y observa resultados hipotéticos con datos de mercado; no predice ni garantiza resultados.':
    'Pratique a leitura de preços, compreenda os riscos e observe resultados hipotéticos com dados de mercado; não prevê nem garante resultados.',
  'Compra y venta sin apalancamiento: el importe simulado compra una cantidad del activo y las comisiones se reflejan en saldo y resultado.':
    'Compra e venda sem alavancagem: o valor simulado compra uma quantidade do ativo, e as taxas aparecem no saldo e no resultado.',
  'Abre posiciones Long o Short con margen aislado. El mark price puede liquidar la posición; podrías perder el margen aislado y la comisión de apertura.':
    'Abra posições Long ou Short com margem isolada. O mark price pode liquidar a posição; você pode perder a margem isolada e a taxa de abertura.',
  'Qué significa demo': 'O que significa demo',
  'Las cotizaciones vienen del mercado, pero el saldo, las operaciones y sus resultados son simulados. No se conectan cuentas ni se envían órdenes a exchanges.':
    'As cotações vêm do mercado, mas o saldo, as operações e seus resultados são simulados. Nenhuma conta é conectada nem ordens são enviadas a exchanges.',
  'Qué datos se guardan': 'Quais dados são armazenados',
  'La cartera incluye saldo, activos Spot, posiciones e historial; se conserva en el navegador y, al iniciar sesión, se sincroniza con Supabase. Al registrarte, Supabase Auth administra el correo y la contraseña, y el perfil incluye nombre, apellido, contacto y fecha de nacimiento. La preferencia de idioma se guarda en el navegador.':
    'A carteira inclui saldo, ativos Spot, posições e histórico; fica armazenada no navegador e, ao entrar na conta, é sincronizada com o Supabase. Ao se cadastrar, o Supabase Auth gerencia o e-mail e a senha, e o perfil inclui nome, sobrenome, contato e data de nascimento. A preferência de idioma fica salva no navegador.',
  'Navegación principal': 'Navegação principal',
  'Navegación móvil': 'Navegação móvel',
  'Cargando pantalla…': 'Carregando tela…',
  'Valor total': 'Valor total',
  'Valor total de la cartera': 'Valor total da carteira',
  'Saldo disponible': 'Saldo disponível',
  'Valor Spot': 'Valor Spot',
  'Valor apalancado': 'Valor alavancado',
  'USDT margen': 'margem em USDT',
  activa: 'ativa',
  activas: 'ativas',
  'PnL no realizado': 'PnL não realizado',
  'Asignación actual': 'Alocação atual',
  'Distribución por activo': 'Distribuição por ativo',
  'Esperando precios actualizados': 'Aguardando preços atualizados',
  Saldo: 'Saldo',
  'USDT disponible': 'USDT disponível',
  'Futuros · margen aislado': 'Futuros · margem isolada',
  'Posiciones abiertas': 'Posições abertas',
  'Todavía no tienes posiciones apalancadas.':
    'Você ainda não tem posições alavancadas.',
  'Valor de mercado': 'Valor de mercado',
  'Ver mercados': 'Ver mercados',
  Gestionar: 'Gerenciar',
  'Mercado cripto · datos públicos de Binance':
    'Mercado cripto · dados públicos da Binance',
  'Precios spot en vivo, cambio de las últimas 24 horas y mark price para las operaciones apalancadas.':
    'Preços spot em tempo real, variação das últimas 24 horas e mark price para operações alavancadas.',
  'Precios de activos': 'Preços dos ativos',
  Activo: 'Ativo',
  'Precio spot': 'Preço spot',
  'Cambio 24 h': 'Variação 24 h',
  'Mark price': 'Mark price',
  'Herramienta educativa de simulación y análisis. El saldo y las operaciones son ficticios; las cotizaciones son de mercado. No ofrece predicciones ni promesas y no opera con dinero real ni envía órdenes a exchanges.':
    'Ferramenta educativa de simulação e análise. O saldo e as operações são fictícios; as cotações são de mercado. Não oferece previsões nem promessas e não opera com dinheiro real nem envia ordens a exchanges.',
  'Precios de mercado en vivo': 'Preços de mercado em tempo real',
  'Seleccionar activo': 'Selecionar ativo',
  'Precio spot:': 'Preço spot:',
  'Mark price:': 'Mark price:',
  'Intervalo de velas': 'Intervalo dos candles',
  'Cargando velas de {codigo}…': 'Carregando candles de {codigo}…',
  Reintentar: 'Tentar novamente',
  'Tipo de operación': 'Tipo de operação',
  Apalancamiento: 'Alavancagem',
  'Gráfico de velas de {simbolo} spot': 'Gráfico de candles de {simbolo} spot',
  'Actividad de cartera': 'Atividade da carteira',
  Tipo: 'Tipo',
  'Todos los movimientos': 'Todas as movimentações',
  Spot: 'Spot',
  'Todos los activos': 'Todos os ativos',
  movimiento: 'movimentação',
  movimientos: 'movimentações',
  'No hay movimientos que coincidan con estos filtros.':
    'Nenhuma movimentação corresponde a esses filtros.',
  'Resultado:': 'Resultado:',
  'Compra Spot': 'Compra Spot',
  'Venta Spot': 'Venda Spot',
  'Apertura apalancada': 'Abertura alavancada',
  'Cierre total': 'Fechamento total',
  'Cierre parcial': 'Fechamento parcial',
  Liquidación: 'Liquidação',
  'Long {leverage}x · margen {margin} USDT': 'Long {leverage}x · margem {margin} USDT',
  'Long {leverage}x · {price} USDT': 'Long {leverage}x · {price} USDT',
  'Short {leverage}x · margen {margin} USDT': 'Short {leverage}x · margem {margin} USDT',
  'Short {leverage}x · {price} USDT': 'Short {leverage}x · {price} USDT',
  'Cargando tu cartera desde la nube…': 'Carregando sua carteira da nuvem…',
  'Inicia sesión para guardar y sincronizar tu cartera entre dispositivos.':
    'Entre para salvar e sincronizar sua carteira entre dispositivos.',
  Cerrar: 'Fechar',
  'Primer inicio de sesión': 'Primeiro acesso',
  '¿Subir tu cartera local?': 'Enviar sua carteira local?',
  'Todavía no tienes una cartera guardada en la nube, pero encontramos datos locales en este dispositivo. Elige qué quieres hacer antes de continuar:':
    'Você ainda não tem uma carteira salva na nuvem, mas encontramos dados locais neste dispositivo. Escolha o que fazer antes de continuar:',
  'Activos Spot': 'Ativos Spot',
  'Movimientos': 'Movimentações',
  'Guardando…': 'Salvando…',
  'Subir mi cartera local': 'Enviar minha carteira local',
  'Empezar con una cartera nueva': 'Começar com uma nova carteira',
  'Última actualización: {hora} (hora local)': 'Última atualização: {hora} (horário local)',
  'Esperando el primer dato…': 'Aguardando o primeiro dado…',
  'Precio desactualizado: {segundos} s sin actualizar (más de 10 s).':
    'Preço desatualizado: {segundos} s sem atualização (mais de 10 s).',
  Conectado: 'Conectado',
  'Conectando…': 'Conectando…',
  'Reconectando (intento {intento})…': 'Reconectando (tentativa {intento})…',
  'Reconectando…': 'Reconectando…',
  Desconectado: 'Desconectado',
  'Último precio spot': 'Último preço spot',
  'Algo salió mal': 'Algo deu errado',
  'No se pudo mostrar esta pantalla.': 'Não foi possível exibir esta tela.',
  Recargar: 'Recarregar',
  'Verificando…': 'Verificando…',
  'Cuenta activa': 'Conta ativa',
  'Cerrando sesión…': 'Encerrando sessão…',
  'Cerrar sesión': 'Sair',
  'Introduce tu correo y tu contraseña.': 'Informe seu e-mail e sua senha.',
  'Completa nombre, apellido y contacto.': 'Preencha nome, sobrenome e contato.',
  'Acepta el aviso de privacidad y simulación para continuar.':
    'Aceite o aviso de privacidade e simulação para continuar.',
  'Cuenta creada. Revisa tu correo para confirmarla antes de iniciar sesión.':
    'Conta criada. Verifique seu e-mail para confirmá-la antes de entrar.',
  'Sincronización en la nube': 'Sincronização na nuvem',
  'Iniciar sesión': 'Entrar',
  'Crear cuenta': 'Criar conta',
  'Cerrar ventana': 'Fechar janela',
  'Modo de acceso': 'Modo de acesso',
  Entrar: 'Entrar',
  Registrarse: 'Cadastrar-se',
  'Correo electrónico': 'E-mail',
  'tu@correo.com': 'seu@email.com',
  Nombre: 'Nome',
  Apellido: 'Sobrenome',
  'Contacto (teléfono o WhatsApp)': 'Contato (telefone ou WhatsApp)',
  'Fecha de nacimiento': 'Data de nascimento',
  Contraseña: 'Senha',
  'Confirmar contraseña': 'Confirmar senha',
  'Mínimo 8 caracteres': 'Mínimo de 8 caracteres',
  'Repite tu contraseña': 'Digite sua senha novamente',
  'Acepto que se guarden mi nombre, apellido, correo y contacto. La app es una simulación: no maneja dinero ni órdenes reales.':
    'Concordo que meu nome, sobrenome, e-mail e contato sejam armazenados. O app é uma simulação: não movimenta dinheiro nem envia ordens reais.',
  'Procesando…': 'Processando…',
  'Entrar a mi cartera': 'Acessar minha carteira',
  'Mi perfil': 'Meu perfil',
  Cuenta: 'Conta',
  'Código de usuario:': 'Código do usuário:',
  'Fecha de nacimiento:': 'Data de nascimento:',
  'No registrada': 'Não cadastrada',
  'Perfil guardado.': 'Perfil salvo.',
  'Guardar perfil': 'Salvar perfil',
  'Cargando…': 'Carregando…',
  'No se pudo cargar el perfil.': 'Não foi possível carregar o perfil.',
  'No se pudo guardar el perfil.': 'Não foi possível salvar o perfil.',
  'Correo o contraseña incorrectos.': 'E-mail ou senha incorretos.',
  'Confirma tu correo electrónico antes de iniciar sesión.':
    'Confirme seu e-mail antes de entrar.',
  'Ese correo ya está registrado.': 'Esse e-mail já está cadastrado.',
  'La contraseña no cumple los requisitos mínimos.':
    'A senha não atende aos requisitos mínimos.',
  'No se pudo conectar. Revisa tu conexión e inténtalo de nuevo.':
    'Não foi possível conectar. Verifique sua conexão e tente novamente.',
  'No se pudo completar la operación de sesión.':
    'Não foi possível concluir a operação da sessão.',
  'Supabase no está configurado.': 'O Supabase não está configurado.',
  'La contraseña debe tener al menos 8 caracteres.':
    'A senha deve ter pelo menos 8 caracteres.',
  'Las contraseñas no coinciden.': 'As senhas não coincidem.',
  'Debes tener al menos 18 años para crear una cuenta.':
    'Você precisa ter pelo menos 18 anos para criar uma conta.',
  'Inicia sesión': 'Entre',
  'Introduce un número.': 'Informe um número.',
  'Formato ambiguo: no uses separadores de miles. Escribe la coma o el punto solo para decimales (por ejemplo, 1000,50 o 1000.50, no 1.000,50).':
    'Formato ambíguo: não use separadores de milhar. Use vírgula ou ponto apenas nos decimais (por exemplo, 1000,50 ou 1000.50, não 1.000,50).',
  'Número no válido. Escribe solo dígitos y, si hay decimales, coma o punto (por ejemplo, 0,01 o 0.01).':
    'Número inválido. Digite apenas números e, se houver decimais, use vírgula ou ponto (por exemplo, 0,01 ou 0.01).',
  'Cuenta cambió en otro dispositivo.': 'A carteira mudou em outro dispositivo.',
  'Tu cartera cambió en otro dispositivo. Ya la actualizamos; revisa antes de repetir la operación.':
    'Sua carteira mudou em outro dispositivo. Já a atualizamos; confira antes de repetir a operação.',
  'Tu cartera cambió en otro dispositivo. Ya la actualizamos.':
    'Sua carteira mudou em outro dispositivo. Já a atualizamos.',
  'Tu sesión expiró. Vuelve a iniciar sesión para guardar cambios.':
    'Sua sessão expirou. Entre novamente para salvar as alterações.',
  'No se pudo leer la cartera guardada en la nube.':
    'Não foi possível ler a carteira salva na nuvem.',
  'Sin conexión con la nube. Revisa tu internet e inténtalo de nuevo.':
    'Sem conexão com a nuvem. Verifique sua internet e tente novamente.',
  'No se pudo sincronizar la cartera con la nube.':
    'Não foi possível sincronizar a carteira com a nuvem.',
  'No se pudo guardar la operación. Revisa tu conexión e inténtalo de nuevo.':
    'Não foi possível salvar a operação. Verifique sua conexão e tente novamente.',
  'Inicia sesión para operar.': 'Entre para negociar.',
  'Espera un momento mientras se carga tu cartera.':
    'Aguarde enquanto sua carteira é carregada.',
  'El resultado es incierto. Recarga la cartera antes de volver a operar.':
    'O resultado é incerto. Recarregue a carteira antes de negociar novamente.',
  'Sin conexión con el precio spot. Las operaciones están desactivadas.':
    'Sem conexão com o preço spot. As operações estão desativadas.',
  'Sin conexión con el mark price. Las operaciones están desactivadas.':
    'Sem conexão com o mark price. As operações estão desativadas.',
  'Esperando el precio spot para permitir operaciones.':
    'Aguardando o preço spot para liberar as negociações.',
  'Esperando el mark price para permitir operaciones.':
    'Aguardando o mark price para liberar as negociações.',
  'El precio spot lleva más de 10 segundos sin actualizarse. Las operaciones están desactivadas.':
    'O preço spot está sem atualização há mais de 10 segundos. As operações estão desativadas.',
  'El mark price lleva más de 10 segundos sin actualizarse. Las operaciones están desactivadas.':
    'O mark price está sem atualização há mais de 10 segundos. As operações estão desativadas.',
  'Saldo insuficiente para cubrir el margen y la comisión de apertura.':
    'Saldo insuficiente para cobrir a margem e a taxa de abertura.',
  'El margen debe ser mayor que 0 USDT.': 'A margem deve ser maior que 0 USDT.',
  'El precio de mercado no es válido.': 'O preço de mercado é inválido.',
  'El apalancamiento debe estar entre 1 y 100.':
    'A alavancagem deve estar entre 1 e 100.',
  'El porcentaje de cierre parcial no es válido.':
    'A porcentagem de fechamento parcial é inválida.',
  'La posición debe liquidarse.': 'A posição deve ser liquidada.',
  'La posición ya no está abierta.': 'A posição não está mais aberta.',
  'Ya existe una posición con ese identificador.':
    'Já existe uma posição com esse identificador.',
  'Liquidación automática de la posición {lado}: el mark price ({mark} USDT) alcanzó el precio de liquidación ({liquidacion} USDT). Se perdió el margen aislado de {margen} USDT y la comisión de apertura de {comision} USDT.':
    'Liquidação automática da posição {lado}: o mark price ({mark} USDT) atingiu o preço de liquidação ({liquidacion} USDT). A margem isolada de {margen} USDT e a taxa de abertura de {comision} USDT foram perdidas.',
  'Liquidación al intentar cerrar la posición {lado}: el mark price ({mark} USDT) ya estaba en zona de liquidación (precio de liquidación: {liquidacion} USDT). Se perdió el margen aislado de {margen} USDT y la comisión de apertura de {comision} USDT.':
    'Liquidação ao tentar fechar a posição {lado}: o mark price ({mark} USDT) já estava na zona de liquidação (preço de liquidação: {liquidacion} USDT). A margem isolada de {margen} USDT e a taxa de abertura de {comision} USDT foram perdidas.',
  'Posición cerrada. Resultado neto: {resultado} USDT.':
    'Posição fechada. Resultado líquido: {resultado} USDT.',
  'Cierre parcial del {fraccion} realizado. Resultado neto: {resultado} USDT.':
    'Fechamento parcial de {fraccion} concluído. Resultado líquido: {resultado} USDT.',
  'Mark price actual:': 'Mark price atual:',
  Margen: 'Margem',
  'Margen aislado': 'Margem isolada',
  'Se cerró la posición {posicion} a {precio} USDT.':
    'A posição {posicion} foi fechada a {precio} USDT.',
  'Se cerró el {fraccion} de la posición {posicion} a {precio} USDT.':
    'Fechamento de {fraccion} da posição {posicion} a {precio} USDT.',
  Entendido: 'Entendi',
  'Abrir posición apalancada': 'Abrir posição alavancada',
  'Opera {simbolo} con margen aislado. La posición se abre con orden de mercado y comisión taker.':
    'Negocie {simbolo} com margem isolada. A posição é aberta a mercado com taxa taker.',
  'Lado de la posición': 'Direção da posição',
  'Margen en USDT': 'Margem em USDT',
  'Margen aislado que se descuenta del saldo junto con la comisión de apertura. Acepta coma o punto decimal.':
    'Margem isolada descontada do saldo junto com a taxa de abertura. Aceita vírgula ou ponto decimal.',
  'Apalancamiento (1x a 100x)': 'Alavancagem (1x a 100x)',
  'Multiplica el tamaño de la posición y el riesgo del margen.':
    'Multiplica o tamanho da posição e o risco da margem.',
  'Aviso de riesgo:': 'Aviso de risco:',
  'Con apalancamiento puedes perder todo el margen aislado y la comisión de apertura si el mark price alcanza el precio de liquidación. La liquidación es automática y nunca perderás más que ese margen y esa comisión.':
    'Com alavancagem, você pode perder toda a margem isolada e a taxa de abertura se o mark price atingir o preço de liquidação. A liquidação é automática e você nunca perderá mais do que essa margem e essa taxa.',
  Lado: 'Direção',
  'Precio mark': 'Preço mark',
  'Tamaño de la posición': 'Tamanho da posição',
  Cantidad: 'Quantidade',
  'Comisión de apertura': 'Taxa de abertura',
  'Saldo restante': 'Saldo restante',
  'Precio de liquidación': 'Preço de liquidação',
  'Se liquidará automáticamente si el mark price baja hasta {precio} USDT o menos.':
    'Será liquidada automaticamente se o mark price cair até {precio} USDT ou menos.',
  'Se liquidará automáticamente si el mark price sube hasta {precio} USDT o más.':
    'Será liquidada automaticamente se o mark price subir até {precio} USDT ou mais.',
  'Esperando el mark price para calcular la vista previa.':
    'Aguardando o mark price para calcular a prévia.',
  'Introduce margen en USDT y apalancamiento para ver la vista previa.':
    'Informe a margem em USDT e a alavancagem para ver a prévia.',
  'Revisa el margen y el apalancamiento para ver la vista previa.':
    'Confira a margem e a alavancagem para ver a prévia.',
  'Revisa el margen y el apalancamiento.':
    'Confira a margem e a alavancagem.',
  'Confirmar apertura': 'Confirmar abertura',
  posición: 'posição',
  posiciones: 'posições',
  'No hay posiciones abiertas.': 'Não há posições abertas.',
  'Precio de entrada': 'Preço de entrada',
  'Precio de cierre': 'Preço de fechamento',
  'PnL bruto': 'PnL bruto',
  'Comisión de cierre': 'Taxa de fechamento',
  'Monto devuelto al saldo': 'Valor devolvido ao saldo',
  'Resultado neto': 'Resultado líquido',
  'Fracción cerrada': 'Fração fechada',
  'Margen restante': 'Margem restante',
  'Cantidad restante': 'Quantidade restante',
  Apertura: 'Abertura',
  'Se abrió una posición {posicion} con margen aislado de {margen} USDT.':
    'Uma posição {posicion} foi aberta com margem isolada de {margen} USDT.',
  'Cierre parcial de': 'Fechamento parcial de',
  'Liquidación automática': 'Liquidação automática',
  'Liquidación al intentar cerrar': 'Liquidação ao tentar fechar',
  Posición: 'Posição',
  'Margen perdido': 'Margem perdida',
  'Comisión de apertura perdida': 'Taxa de abertura perdida',
  Origen: 'Origem',
  Automática: 'Automática',
  'Intento de cierre': 'Tentativa de fechamento',
  'Historial de operaciones apalancadas': 'Histórico de operações alavancadas',
  operación: 'operação',
  operaciones: 'operações',
  'Aún no hay operaciones apalancadas.': 'Ainda não há operações alavancadas.',
  'Se liquidará si el mark price alcanza {precio} USDT o menos.':
    'Será liquidada se o mark price atingir {precio} USDT ou menos.',
  'Se liquidará si el mark price alcanza {precio} USDT o más.':
    'Será liquidada se o mark price atingir {precio} USDT ou mais.',
  'Cerrar posición {posicion}': 'Fechar posição {posicion}',
  'Cerrar total': 'Fechar tudo',
  'Cerrar 25 %': 'Fechar 25 %',
  'Cerrar 50 %': 'Fechar 50 %',
  'Cerrar 75 %': 'Fechar 75 %',
  'Saldo insuficiente para pagar el importe y la comisión.':
    'Saldo insuficiente para pagar o valor e a taxa.',
  'La cantidad en {activo} debe ser mayor que 0.':
    'A quantidade de {activo} deve ser maior que 0.',
  'El monto en USDT debe ser mayor que 0.':
    'O valor em USDT deve ser maior que 0.',
  'El precio spot no es válido.': 'O preço spot é inválido.',
  'El importe en USDT debe ser mayor que 0.':
    'O valor em USDT deve ser maior que 0.',
  'El importe supera el valor de {activo} disponible.':
    'O valor excede o saldo disponível de {activo}.',
  'No tienes suficiente {activo} para vender esa cantidad.':
    'Você não tem {activo} suficiente para vender essa quantidade.',
  Compra: 'Compra',
  Venta: 'Venda',
  Precio: 'Preço',
  Comisión: 'Taxa',
  'Total pagado': 'Total pago',
  Recibido: 'Recebido',
  'Ganancia / pérdida realizada': 'Lucro / prejuízo realizado',
  'Esperando el precio spot para calcular la vista previa.':
    'Aguardando o preço spot para calcular a prévia.',
  'No hay saldo disponible para comprar.': 'Não há saldo disponível para comprar.',
  'Revisa el importe para ver la vista previa.':
    'Confira o valor para ver a prévia.',
  'Introduce un monto en USDT para ver la vista previa.':
    'Informe um valor em USDT para ver a prévia.',
  'Introduce una cantidad en {activo} para ver la vista previa.':
    'Informe uma quantidade de {activo} para ver a prévia.',
  'Introduce un importe en USDT para ver la vista previa.':
    'Informe um valor em USDT para ver a prévia.',
  'No tienes {activo} para vender.': 'Você não tem {activo} para vender.',
  'Revisa la vista previa para vender todo tu {activo}.':
    'Confira a prévia para vender todo o seu {activo}.',
  'Comprar {activo}': 'Comprar {activo}',
  'Escribe en USDT o {activo} y revisa la conversión al precio spot.':
    'Informe o valor em USDT ou {activo} e confira a conversão pelo preço spot.',
  'Monto en USDT': 'Valor em USDT',
  'Cantidad en {activo}': 'Quantidade de {activo}',
  'Unidad para comprar': 'Unidade para comprar',
  Máximo: 'Máximo',
  'Acepta coma o punto decimal: 0,01 o 0.01. Sin separadores de miles.':
    'Aceita vírgula ou ponto decimal: 0,01 ou 0.01. Sem separadores de milhar.',
  'Valor de compra': 'Valor da compra',
  Recibes: 'Você recebe',
  'Total a pagar': 'Total a pagar',
  'Confirmar compra': 'Confirmar compra',
  'Vender {activo}': 'Vender {activo}',
  'Escribe en {activo} o USDT y revisa la conversión al precio spot.':
    'Informe o valor em {activo} ou USDT e confira a conversão pelo preço spot.',
  'Importe en USDT': 'Valor em USDT',
  'Unidad para vender': 'Unidade para vender',
  'Vender todo': 'Vender tudo',
  '{activo} vendidos': '{activo} vendidos',
  'Valor de venta': 'Valor da venda',
  'Confirmar venta': 'Confirmar venda',
  'Historial de operaciones Spot': 'Histórico de operações Spot',
  'Aún no hay operaciones spot.': 'Ainda não há operações spot.',
  'Mi cartera BTC': 'Minha carteira BTC',
  'Spot sin apalancamiento y futuros con margen aislado':
    'Spot sem alavancagem e futuros com margem isolada',
  'Reiniciar cartera': 'Redefinir carteira',
  '¿Reiniciar la cartera? Se restaurarán 10.000 USDT y se borrarán los activos Spot, las posiciones apalancadas y todos los historiales.':
    'Redefinir a carteira? O saldo voltará para 10.000 USDT e os ativos Spot, as posições alavancadas e todo o histórico serão apagados.',
  'Sí, reiniciar': 'Sim, redefinir',
  Cancelar: 'Cancelar',
  'Resumen de la cartera': 'Resumo da carteira',
  'BTC en cartera': 'BTC na carteira',
  'Valor de los BTC': 'Valor dos BTC',
  'PnL Spot': 'PnL Spot',
  'Valor de las posiciones': 'Valor das posições',
  'PnL apalancado': 'PnL alavancado',
  'Secciones de la cartera': 'Seções da carteira',
  'No se pudo cargar el historial de velas de Binance.':
    'Não foi possível carregar o histórico de candles da Binance.',
}

export type ClaveTraduccion = keyof typeof ES
export type ParametrosTraduccion = Record<string, string | number>

export function traducir(
  clave: ClaveTraduccion,
  idioma: Idioma = 'es',
  parametros: ParametrosTraduccion = {},
): string {
  const texto = idioma === 'pt-BR' ? PT_BR[clave] : ES[clave]
  return texto.replace(/\{(\w+)\}/g, (_, nombre: string) =>
    String(parametros[nombre] ?? `{${nombre}}`),
  )
}

export function traducirMensaje(texto: string, idioma: Idioma): string {
  if (texto in ES) {
    return traducir(texto as ClaveTraduccion, idioma)
  }

  for (const clave of Object.keys(ES) as ClaveTraduccion[]) {
    if (!clave.includes('{')) {
      continue
    }

    const parametros: string[] = []
    const partes = clave.split(/(\{\w+\})/g)
    const expresion = partes
      .map((parte) => {
        const parametro = /^\{(\w+)\}$/.exec(parte)
        if (parametro) {
          parametros.push(parametro[1])
          return '(.+?)'
        }

        return parte.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
      })
      .join('')
    const coincidencia = new RegExp(`^${expresion}$`).exec(texto)

    if (coincidencia) {
      const valores = Object.fromEntries(
        parametros.map((parametro, indice) => [
          parametro,
          coincidencia[indice + 1],
        ]),
      )
      return traducir(clave, idioma, valores)
    }
  }

  return texto
}

export function detectarIdioma(navegadores: readonly string[]): Idioma {
  for (const navegador of navegadores) {
    const idioma = navegador.toLowerCase()
    if (idioma.startsWith('pt')) {
      return 'pt-BR'
    }
    if (idioma.startsWith('es')) {
      return 'es'
    }
  }

  return 'es'
}

export function sonTraduccionesCompletas(): boolean {
  const clavesEs = Object.keys(ES).sort()
  const clavesPtBr = Object.keys(PT_BR).sort()
  return (
    clavesEs.length === clavesPtBr.length &&
    clavesEs.every((clave, indice) => clave === clavesPtBr[indice]) &&
    Object.values(PT_BR).every((texto) => texto.trim().length > 0)
  )
}
