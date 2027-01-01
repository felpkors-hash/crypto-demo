export type Idioma = 'es' | 'pt-BR'

const ES = {
  Idioma: 'Idioma',
  Español: 'Español',
  'Português (Brasil)': 'Português (Brasil)',
  'EyesFX · Simulación y análisis educativo':
    'EyesFX · Simulación y análisis educativo',
  'EyesFx · Ecosistema Financiero': 'EyesFx · Ecosistema Financiero',
  Inicio: 'Inicio',
  Mercados: 'Mercados',
  'Espacio de trabajo': 'Espacio de trabajo',
  'Menú': 'Menú',
  Operar: 'Operar',
  Historial: 'Historial',
  'Cómo funciona': 'Cómo funciona',
  'Información sobre EyesFX': 'Información sobre EyesFX',
  'Qué es EyesFX': 'Qué es EyesFX',
  'Una herramienta educativa para visualizar una cartera de seguimiento y explorar escenarios hipotéticos con precios de mercado. No es un exchange, intermediario ni servicio de asesoría financiera.':
    'Una herramienta educativa para visualizar una cartera de seguimiento y explorar escenarios hipotéticos con precios de mercado. No es un exchange, intermediario ni servicio de asesoría financiera.',
  Propósito: 'Propósito',
  'Practica la lectura de precios, comprende riesgos y observa resultados hipotéticos con datos de mercado; no predice ni garantiza resultados.':
    'Practica la lectura de precios, comprende riesgos y observa resultados hipotéticos con datos de mercado; no predice ni garantiza resultados.',
  'En la simulación Spot se representa una compra o venta sin apalancamiento. El saldo, las cantidades y las comisiones se calculan como parte del ejercicio; no se realiza ninguna operación real.':
    'En la simulación Spot se representa una compra o venta sin apalancamiento. El saldo, las cantidades y las comisiones se calculan como parte del ejercicio; no se realiza ninguna operación real.',
  'La simulación permite explorar escenarios Long o Short con margen aislado. El mark price puede activar una liquidación simulada. La pérdida máxima que muestra la app se aplica solo dentro del modelo simplificado de esta simulación.':
    'La simulación permite explorar escenarios Long o Short con margen aislado. El mark price puede activar una liquidación simulada. La pérdida máxima que muestra la app se aplica solo dentro del modelo simplificado de esta simulación.',
  'Qué significa demo': 'Qué significa demo',
  'Las cotizaciones vienen del mercado; el saldo, las posiciones y los resultados generados por la simulación son hipotéticos. La cartera de seguimiento muestra datos guardados en la app y no verifica titularidad. No se conectan cuentas ni se envían órdenes a exchanges.':
    'Las cotizaciones vienen del mercado; el saldo, las posiciones y los resultados generados por la simulación son hipotéticos. La cartera de seguimiento muestra datos guardados en la app y no verifica titularidad. No se conectan cuentas ni se envían órdenes a exchanges.',
  'Qué datos se guardan': 'Qué datos se guardan',
  'La cartera de simulación incluye saldo ficticio, activos Spot, posiciones simuladas e historial; se conserva en el navegador y, al iniciar sesión, se sincroniza con Supabase. Al registrarte, Supabase Auth administra el correo y la contraseña, y el perfil incluye nombre, apellido, contacto y la fecha de nacimiento que declaras. La preferencia de idioma se guarda en el navegador.':
    'La cartera de simulación incluye saldo ficticio, activos Spot, posiciones simuladas e historial; se conserva en el navegador y, al iniciar sesión, se sincroniza con tu cuenta. El perfil incluye nombre, apellido, contacto y la fecha de nacimiento que declaras. La preferencia de idioma se guarda en el navegador.',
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
    'Precios spot en vivo, cambio de las últimas 24 horas y mark price para escenarios apalancados simulados.',
  'Precios spot en tiempo real': 'Precios spot en tiempo real',
  'Fuente: Binance': 'Fuente: Binance',
  'Precios de activos': 'Precios de activos',
  Activo: 'Activo',
  'Precio spot': 'Precio spot',
  'Cambio 24 h': 'Cambio 24 h',
  'Mark price': 'Mark price',
  'Buscar activo': 'Buscar activo',
  'Buscar por código, nombre o par…': 'Buscar por código, nombre o par…',
  'Sectores': 'Sectores',
  'Filtros de mercados': 'Filtros de mercados',
  'Todos los mercados': 'Todos los mercados',
  'Activos destacados': 'Activos destacados',
  '{disponibles} de {total} activos disponibles':
    '{disponibles} de {total} activos disponibles',
  'Filtrar por cambio': 'Filtrar por cambio',
  'Todos los cambios': 'Todos',
  'En alza': 'En alza',
  'En baja': 'En baja',
  'Últimas 24 h': 'Últimas 24 h',
  'Gráfico de 24 horas de {codigo}': 'Gráfico de 24 horas de {codigo}',
  'Cargando historial real de {codigo}…': 'Cargando historial real de {codigo}…',
  'Historial de 24 h no disponible para {codigo}.':
    'Historial de 24 h no disponible para {codigo}.',
  'Estado': 'Estado',
  'Mercado no disponible': 'Mercado no disponible',
  'Precio desactualizado': 'Precio desactualizado',
  'Temporalmente no disponible': 'Temporalmente no disponible',
  'Error al cargar precio': 'Error al cargar precio',
  'Disponible': 'Disponible',
  'No se encontraron activos': 'No se encontraron activos',
  'Prueba con otro término de búsqueda o sector.':
    'Prueba con otro término de búsqueda o sector.',
  'Cargando precios de mercado…': 'Cargando precios de mercado…',
  'No se pudieron cargar los precios de mercado.':
    'No se pudieron cargar los precios de mercado.',
  'Herramienta educativa de simulación y análisis. El saldo y las operaciones son ficticios; las cotizaciones son de mercado. No ofrece predicciones ni promesas y no opera con dinero real ni envía órdenes a exchanges.':
    'Herramienta educativa para visualizar una cartera de seguimiento y explorar escenarios hipotéticos. El saldo y los resultados son simulados; las cotizaciones son de mercado. No ofrece predicciones ni promesas; no usa dinero real, no envía órdenes a exchanges ni brinda asesoría financiera.',
  'Precios de mercado en vivo': 'Precios de mercado en vivo',
  'Seleccionar activo': 'Seleccionar activo',
  'Precio spot:': 'Precio spot:',
  'Mark price:': 'Mark price:',
  'Intervalo de velas': 'Intervalo de velas',
  'Cargando velas de {codigo}…': 'Cargando velas de {codigo}…',
  Reintentar: 'Reintentar',
  'No se pudieron comprobar las liquidaciones históricas. Las nuevas operaciones apalancadas están bloqueadas hasta completar la comprobación.':
    'No se pudieron comprobar las liquidaciones históricas. Las nuevas operaciones apalancadas están bloqueadas hasta completar la comprobación.',
  'No se pudieron comprobar las liquidaciones históricas. Las nuevas operaciones apalancadas están bloqueadas hasta completar la comprobación. Los cierres y las liquidaciones en vivo también están detenidos.':
    'No se pudieron comprobar las liquidaciones históricas. Las nuevas operaciones apalancadas están bloqueadas hasta completar la comprobación. Los cierres y las liquidaciones en vivo también están detenidos.',
  'Demo educativa: saldo ficticio; no se ejecutan operaciones reales.':
    'Demo educativa: saldo ficticio; no se ejecutan operaciones reales.',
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
    'Confirma la declaración de edad y el uso educativo simulado para continuar.',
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
  'Mostrar contraseña': 'Mostrar contraseña',
  'Ocultar contraseña': 'Ocultar contraseña',
  'Confirmar contraseña': 'Confirmar contraseña',
  'Mínimo 8 caracteres': 'Mínimo 8 caracteres',
  'Repite tu contraseña': 'Repite tu contraseña',
  'Requisitos de contraseña': 'Requisitos de contraseña',
  'Al menos 8 caracteres': 'Al menos 8 caracteres',
  'Una letra mayúscula': 'Una letra mayúscula',
  'Una letra minúscula': 'Una letra minúscula',
  'Un número': 'Un número',
  'Un carácter especial': 'Un carácter especial',
  '8 caracteres': '8 caracteres',
  'Mayúscula': 'Mayúscula',
  'Minúscula': 'Minúscula',
  'Número': 'Número',
  'Carácter especial': 'Carácter especial',
  Cumplido: 'Cumplido',
  Pendiente: 'Pendiente',
  'Las contraseñas coinciden.': 'Las contraseñas coinciden.',
  'Paso {actual} de {total}': 'Paso {actual} de {total}',
  'Datos de cuenta': 'Datos de cuenta',
  Formulario: 'Formulario',
  'Perfil de inversor': 'Perfil de inversor',
  'Perfil educativo': 'Perfil educativo',
  Experiencia: 'Experiencia',
  'Nivel de experiencia': 'Nivel de experiencia',
  Horizonte: 'Horizonte',
  'Horizonte de inversión': 'Horizonte de inversión',
  Objetivo: 'Objetivo',
  'Tolerancia al riesgo': 'Tolerancia al riesgo',
  'Conocimiento financiero': 'Conocimiento financiero',
  'No hay respuestas educativas registradas.': 'No hay respuestas educativas registradas.',
  'Sin respuestas': 'Sin respuestas',
  Continuar: 'Continuar',
  'Volver a datos de cuenta': 'Volver a datos de cuenta',
  'Acepto que se guarden mis datos.': 'Acepto que se guarden mis datos.',
  'Al crear tu cuenta aceptas las condiciones de uso.':
    'Al crear tu cuenta aceptas las condiciones de uso.',
  'Al iniciar sesión aceptas las condiciones de uso.':
    'Al iniciar sesión aceptas las condiciones de uso.',
  'Selecciona una opción.': 'Selecciona una opción.',
  'Responde todas las preguntas para continuar.':
    'Responde todas las preguntas para continuar.',
  'Cuestionario educativo; tus respuestas son declaradas y no son una recomendación financiera.':
    'Cuestionario educativo; tus respuestas son declaradas y no son una recomendación financiera.',
  '¿Cuánto tiempo llevas aprendiendo sobre inversiones?':
    '¿Cuánto tiempo llevas aprendiendo sobre inversiones?',
  'Aún no tengo experiencia': 'Aún no tengo experiencia',
  'Menos de 1 año': 'Menos de 1 año',
  'De 1 a 3 años': 'De 1 a 3 años',
  'Más de 3 años': 'Más de 3 años',
  '¿Cuál es tu horizonte de inversión?':
    '¿Cuál es tu horizonte de inversión?',
  'De 3 a 5 años': 'De 3 a 5 años',
  'Más de 5 años': 'Más de 5 años',
  '¿Cuál es tu objetivo principal al aprender?':
    '¿Cuál es tu objetivo principal al aprender?',
  'Aprender y explorar': 'Aprender y explorar',
  'Preservar capital': 'Preservar capital',
  'Buscar crecimiento': 'Buscar crecimiento',
  'Generar ingresos': 'Generar ingresos',
  '¿Cómo describirías tu tolerancia al riesgo?':
    '¿Cómo describirías tu tolerancia al riesgo?',
  'Prefiero poca variación': 'Prefiero poca variación',
  'Acepto variación moderada': 'Acepto variación moderada',
  'Acepto variación alta': 'Acepto variación alta',
  '¿Cómo describirías tu conocimiento de productos financieros?':
    '¿Cómo describirías tu conocimiento de productos financieros?',
  Ninguno: 'Ninguno',
  Básico: 'Básico',
  Intermedio: 'Intermedio',
  Avanzado: 'Avanzado',
  'En el plazo estimado, ¿cuál es el resultado esperado?':
    'En el plazo estimado, ¿cuál es el resultado esperado?',
  '8%': '8%',
  '8% a 15%': '8% a 15%',
  '15% a 30%': '15% a 30%',
  'Más de 30%': 'Más de 30%',
  'Información de cuenta y respuestas declaradas.':
    'Información de cuenta y respuestas declaradas.',
  'Número de cuenta': 'Número de cuenta',
  'No disponible': 'No disponible',
  'Nombre no registrado': 'Nombre no registrado',
  Cuestionario: 'Cuestionario',
  'Editar respuestas': 'Editar respuestas',
  'Estas respuestas son declaradas, solo tienen fines educativos y no son una recomendación financiera.':
    'Estas respuestas son declaradas, solo tienen fines educativos y no son una recomendación financiera.',
  'Inicia sesión para ver tu perfil.': 'Inicia sesión para ver tu perfil.',
  'Perfil privado': 'Perfil privado',
  'Los datos de tu perfil solo están disponibles al iniciar sesión.':
    'Los datos de tu perfil solo están disponibles al iniciar sesión.',
  'No se pudo guardar el número de cuenta.':
    'No se pudo guardar el número de cuenta.',
  'No se pudo guardar el perfil de inversor.':
    'No se pudo guardar el perfil de inversor.',
  'Resultado esperado': 'Resultado esperado',
  'Procesando…': 'Procesando…',
  'Entrar a mi cartera': 'Entrar a mi cartera',
  'Mi perfil': 'Mi perfil',
  Perfil: 'Perfil',
  Cuenta: 'Cuenta',
  'Código de usuario:': 'Código de usuario:',
  'Fecha de nacimiento:': 'Fecha de nacimiento:',
  'No registrada': 'No registrada',
  'Perfil guardado.': 'Perfil guardado.',
  'Guardar perfil': 'Guardar perfil',
  Guardar: 'Guardar',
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
  'Introduce un valor válido.': 'Introduce un valor válido.',
  'Este campo es obligatorio.': 'Este campo es obligatorio.',
  'Escribe tu correo electrónico.': 'Escribe tu correo electrónico.',
  'Escribe tu nombre.': 'Escribe tu nombre.',
  'Escribe tu apellido.': 'Escribe tu apellido.',
  'Escribe tu contacto.': 'Escribe tu contacto.',
  'Elige tu fecha de nacimiento.': 'Elige tu fecha de nacimiento.',
  'Escribe tu contraseña.': 'Escribe tu contraseña.',
  'Confirma tu contraseña.': 'Confirma tu contraseña.',
  'Introduce un correo electrónico válido.':
    'Introduce un correo electrónico válido.',
  'Revisa los campos marcados e inténtalo de nuevo.':
    'Revisa los campos marcados e inténtalo de nuevo.',
  'No se pudo completar la operación. Inténtalo de nuevo.':
    'No se pudo completar la operación. Inténtalo de nuevo.',
  'Supabase no está configurado.': 'El servicio de cuenta no está disponible.',
  'La contraseña debe tener al menos 8 caracteres.':
    'La contraseña debe tener al menos 8 caracteres.',
  'La contraseña debe tener al menos 8 caracteres, una mayúscula, una minúscula, un número y un carácter especial.':
    'La contraseña debe tener al menos 8 caracteres, una mayúscula, una minúscula, un número y un carácter especial.',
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
    'No se pudo guardar la simulación. Revisa tu conexión e inténtalo de nuevo.',
  'Inicia sesión para operar.': 'Inicia sesión para operar.',
  'Espera un momento mientras se carga tu cartera.':
    'Espera un momento mientras se carga tu cartera.',
  'El resultado es incierto. Recarga la cartera antes de volver a operar.':
    'El resultado es incierto. Recarga la cartera antes de volver a operar.',
  'Sin conexión con el precio spot. Las operaciones están desactivadas.':
    'Sin conexión con el precio spot. La simulación está desactivada.',
  'Sin conexión con el mark price. Las operaciones están desactivadas.':
    'Sin conexión con el mark price. La simulación está desactivada.',
  'Esperando el precio spot para permitir operaciones.':
    'Esperando el precio spot para habilitar la simulación.',
  'Esperando el mark price para permitir operaciones.':
    'Esperando el mark price para habilitar la simulación.',
  'El precio spot lleva más de 10 segundos sin actualizarse. Las operaciones están desactivadas.':
    'El precio spot lleva más de 10 segundos sin actualizarse. La simulación está desactivada.',
  'El mark price lleva más de 10 segundos sin actualizarse. Las operaciones están desactivadas.':
    'El mark price lleva más de 10 segundos sin actualizarse. La simulación está desactivada.',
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
  'Abrir posición apalancada': 'Abrir posición',
  'Abrir posición': 'Abrir posición',
  'Opera {simbolo} con margen aislado. La posición se abre con orden de mercado y comisión taker.':
    'Explora un escenario hipotético de {simbolo} con margen aislado y costos taker simulados.',
  'Lado de la posición': 'Lado de la posición',
  'Margen en USDT': 'Margen en USDT',
  'Margen aislado que se descuenta del saldo junto con la comisión de apertura. Acepta coma o punto decimal.':
    'Margen aislado que se descuenta del saldo junto con la comisión de apertura. Acepta coma o punto decimal.',
  'Apalancamiento (1x a 100x)': 'Apalancamiento (1x a 100x)',
  'Multiplica el tamaño de la posición y el riesgo del margen.':
    'Multiplica el tamaño de la posición y el riesgo del margen.',
  'Aviso de riesgo:': 'Aviso de riesgo:',
  'Con apalancamiento puedes perder todo el margen aislado y la comisión de apertura si el mark price alcanza el precio de liquidación. La liquidación es automática y nunca perderás más que ese margen y esa comisión.':
    'En el modelo simplificado de esta simulación, si el mark price alcanza el precio de liquidación, el resultado puede incluir la pérdida del margen aislado y la comisión de apertura. Este límite pertenece a este modelo educativo y no describe ni garantiza las condiciones de un producto real.',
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
  'Confirmar apertura': 'Abrir posición',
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
    'Se creó una posición simulada {posicion} con margen aislado de {margen} USDT.',
  'Cierre parcial de': 'Cierre parcial de',
  'Liquidación al intentar cerrar': 'Liquidación al intentar cerrar',
  Posición: 'Posición',
  'Margen perdido': 'Margen perdido',
  'Comisión de apertura perdida': 'Comisión de apertura perdida',
  Origen: 'Origen',
  Automática: 'Automática',
  'Intento de cierre': 'Intento de cierre',
  'Historial de operaciones apalancadas':
    'Historial de simulaciones apalancadas',
  operación: 'operación',
  operaciones: 'operaciones',
  'Aún no hay operaciones apalancadas.': 'Aún no hay posiciones apalancadas.',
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
  Comprar: 'Comprar',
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
  'Confirmar compra': 'Comprar',
  'Vender {activo}': 'Vender {activo}',
  Vender: 'Vender',
  'Escribe en {activo} o USDT y revisa la conversión al precio spot.':
    'Escribe en {activo} o USDT y revisa la conversión al precio spot.',
  'Importe en USDT': 'Importe en USDT',
  'Unidad para vender': 'Unidad para vender',
  'Vender todo': 'Vender todo',
  '{activo} vendidos': '{activo} vendidos',
  'Valor de venta': 'Valor de venta',
  'Confirmar venta': 'Vender',
  'Historial de operaciones Spot': 'Historial de operaciones Spot',
  'Aún no hay operaciones spot.': 'Aún no hay operaciones spot.',
  'Mi cartera BTC': 'Mi cartera BTC',
  'Spot sin apalancamiento y futuros con margen aislado':
    'Simulación Spot sin apalancamiento y escenarios apalancados con margen aislado',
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
  'Cartera declarada': 'Cartera declarada',
  'Cartera de seguimiento': 'Cartera de seguimiento',
  'Cantidades y costos declarados por ti; esta vista no acredita titularidad ni custodia.':
    'Cantidades y costos declarados por ti; esta vista no acredita titularidad ni custodia.',
  'Datos declarados': 'Datos declarados',
  'Cargando datos de seguimiento…': 'Cargando datos de seguimiento…',
  'Inicia sesión para guardar y cargar tu cartera de seguimiento.':
    'Inicia sesión para guardar y cargar tu cartera de seguimiento.',
  'Configura Supabase e inicia sesión para sincronizar datos de seguimiento.':
    'El guardado en línea no está disponible en este momento. Puedes consultar los precios; inicia sesión cuando el servicio esté disponible para sincronizar el seguimiento.',
  'Inicia sesión para guardar datos de seguimiento.':
    'Inicia sesión para guardar datos de seguimiento.',
  'No tienes permiso para acceder a estos datos.':
    'No tienes permiso para acceder a estos datos.',
  'Las tablas de seguimiento aún no están disponibles en Supabase.':
    'El guardado del seguimiento aún no está disponible. Inténtalo más tarde.',
  'Los datos recibidos no tienen un formato válido.':
    'Los datos recibidos no tienen un formato válido.',
  'No se pudo conectar con Supabase. Inténtalo de nuevo.':
    'No se pudo conectar. Revisa tu conexión e inténtalo de nuevo.',
  'No se pudieron sincronizar los datos de seguimiento.':
    'No se pudieron sincronizar los datos de seguimiento.',
  'Nombre de la cartera': 'Nombre de la cartera',
  'Ejemplo: cartera de seguimiento': 'Ejemplo: cartera de seguimiento',
  'Crear cartera de seguimiento': 'Crear cartera de seguimiento',
  Cartera: 'Cartera',
  'Seleccionar cartera': 'Seleccionar cartera',
  'Valor estimado': 'Valor estimado',
  'Faltan precios vigentes para {cantidad} activos; el total completo no se calcula.':
    'Faltan precios vigentes para {cantidad} activos; el total completo no se calcula.',
  'Añadir activo declarado': 'Añadir activo declarado',
  'Editar activo declarado': 'Editar activo declarado',
  'Los cambios se guardan como información declarada por el usuario.':
    'Los cambios se guardan como información declarada por el usuario.',
  'Cantidad declarada': 'Cantidad declarada',
  'Este activo ya está en la cartera; al guardar se actualizarán sus datos declarados.':
    'Este activo ya está en la cartera; al guardar se actualizarán sus datos declarados.',
  'La cantidad debe ser mayor que cero y tener hasta 12 decimales.':
    'La cantidad debe ser mayor que cero y tener hasta 12 decimales.',
  'El costo declarado debe ser cero o mayor y tener hasta 12 decimales.':
    'El costo declarado debe ser cero o mayor y tener hasta 12 decimales.',
  'Costo promedio declarado (opcional)': 'Costo promedio declarado (opcional)',
  'Guardar activo declarado': 'Guardar activo declarado',
  Editar: 'Editar',
  Eliminar: 'Eliminar',
  'Cancelar edición': 'Cancelar edición',
  'Aún no declaraste activos en esta cartera.':
    'Aún no declaraste activos en esta cartera.',
  'Activos declarados': 'Activos declarados',
  'Declarado por el usuario': 'Declarado por el usuario',
  'Fecha de referencia no indicada': 'Fecha de referencia no indicada',
  'Precio spot de referencia': 'Precio spot de referencia',
  'Valor de mercado estimado': 'Valor de mercado estimado',
  'Costo promedio declarado': 'Costo promedio declarado',
  'Variación hipotética no realizada': 'Variación hipotética no realizada',
  'Fuente: Binance Spot · sin cotización disponible':
    'Fuente: Binance Spot · sin cotización disponible',
  'Fuente: Binance Spot · actualización {hora} · hace {segundos} s':
    'Fuente: Binance Spot · actualización {hora} · hace {segundos} s',
  'Simulación educativa': 'Simulación educativa',
  'Binance Spot': 'Binance Spot',
  'Escenarios hipotéticos CFD': 'Escenarios hipotéticos CFD',
  'Explora un resultado condicional con precios y costos que declaras; no es una predicción.':
    'Explora un resultado condicional con precios y costos que declaras; no es una predicción.',
  Hipotético: 'Hipotético',
  'Cargando escenarios…': 'Cargando escenarios…',
  'Puedes preparar una proyección aquí; inicia sesión para guardar y cargar escenarios.':
    'Puedes preparar una proyección aquí; inicia sesión para guardar y cargar escenarios.',
  'Configura Supabase e inicia sesión para guardar escenarios hipotéticos.':
    'El guardado en línea no está disponible. Puedes preparar escenarios, pero necesitas una cuenta para guardarlos.',
  'Inicia sesión para guardar escenarios hipotéticos.':
    'Inicia sesión para guardar escenarios hipotéticos.',
  'El precio de referencia no está disponible o está desactualizado.':
    'El precio de referencia no está disponible o está desactualizado.',
  'Crea una cartera antes de añadir activos.':
    'Crea una cartera antes de añadir activos.',
  'Nombre del escenario': 'Nombre del escenario',
  'Activo de referencia': 'Activo de referencia',
  'Dirección hipotética': 'Dirección hipotética',
  Dirección: 'Dirección',
  'Precio de referencia de Binance Spot no disponible o desactualizado.':
    'Precio de referencia de Binance Spot no disponible o desactualizado.',
  'Referencia Binance Spot: {precio} USDT · actualizada {hora}':
    'Referencia Binance Spot: {precio} USDT · actualizada {hora}',
  'Precio de salida hipotético (USDT)': 'Precio de salida hipotético (USDT)',
  'Margen simulado (USDT)': 'Margen simulado (USDT)',
  'Apalancamiento hipotético (1x a 100x)': 'Apalancamiento hipotético (1x a 100x)',
  'Horizonte hipotético (horas)': 'Horizonte hipotético (horas)',
  'Costos declarados del modelo (%)': 'Costos declarados del modelo (%)',
  'Comisión de apertura (%)': 'Comisión de apertura (%)',
  'Comisión de cierre (%)': 'Comisión de cierre (%)',
  'Financiación diaria (%)': 'Financiación diaria (%)',
  'Estos porcentajes son supuestos de esta simulación, no tarifas de un proveedor.':
    'Estos porcentajes son supuestos de esta simulación, no tarifas de un proveedor.',
  'Completa valores válidos y espera una cotización vigente para ver el escenario.':
    'Completa valores válidos y espera una cotización vigente para ver el escenario.',
  'Resultado hipotético': 'Resultado hipotético',
  'No es una predicción': 'No es una predicción',
  'Exposición teórica': 'Exposición teórica',
  'PnL bruto condicional': 'PnL bruto condicional',
  'Costos declarados': 'Costos declarados',
  'PnL neto hipotético': 'PnL neto hipotético',
  'Capital final hipotético': 'Capital final hipotético',
  'Retorno hipotético sobre margen': 'Retorno hipotético sobre margen',
  'Cálculo lineal con tus entradas; no incorpora liquidación ni costos distintos de los mostrados.':
    'Cálculo lineal con tus entradas; no incorpora liquidación ni costos distintos de los mostrados.',
  'Guardar escenario hipotético': 'Guardar escenario hipotético',
  'Escenarios guardados': 'Escenarios guardados',
  'Entradas guardadas; resultados recalculados':
    'Entradas guardadas; resultados recalculados',
  'Todavía no guardaste escenarios.': 'Todavía no guardaste escenarios.',
  'Referencia guardada: {precio} {moneda} · fuente {fuente} · hora {hora}':
    'Referencia guardada: {precio} {moneda} · fuente {fuente} · hora {hora}',
  'No hay una versión compatible del modelo para recalcular este escenario.':
    'No hay una versión compatible del modelo para recalcular este escenario.',
  'Ejemplo: BTC a precio hipotético': 'Ejemplo: BTC a precio hipotético',
  'Simulación existente': 'Simulación existente',
  'Esta cartera conserva el saldo y las operaciones simuladas de la app.':
    'Esta cartera conserva el saldo y las operaciones simuladas de la app.',
  Herramientas: 'Herramientas',
  Información: 'Información',
  'Herramientas de análisis': 'Herramientas de análisis',
  'Proyección de escenarios': 'Proyección de escenarios',
  'Calcula un resultado hipotético con tus propios supuestos. No usa el saldo de la cartera ni ejecuta operaciones.':
    'Calcula un resultado hipotético con tus propios supuestos. No usa el saldo de la cartera ni ejecuta operaciones.',
  'Modo local de desarrollo: Supabase no está configurado; para guardar escenarios necesitas una cuenta.':
    'Modo local: los escenarios no se pueden guardar en línea desde esta sesión.',
  'Modo local de desarrollo: Supabase no está configurado; las operaciones se guardan solo en este navegador.':
    'Modo local: las simulaciones se guardan solo en este navegador.',
  'Modo local de desarrollo: Supabase no está configurado, así que esta cartera se guarda solo en este navegador.':
    'Modo local: esta cartera se guarda solo en este navegador.',
  'Ver gráfico': 'Ver gráfico',
  'Datos públicos de Binance Spot y futuros':
    'Datos públicos de Binance Spot y futuros',
  'Practica con {activo} en la simulación':
    'Practica con {activo} en la simulación',
  'Abre la pantalla de operar para consultar el gráfico y, si inicias sesión, practicar compras Spot o posiciones apalancadas.':
    'Abre la pantalla de simulación para consultar el gráfico y, si inicias sesión, practicar compras Spot o escenarios apalancados.',
  'Operar · simulación educativa': 'Operar · simulación educativa',
  'Elige un activo, consulta su gráfico público y, con sesión, practica compras Spot o posiciones apalancadas simuladas.':
    'Elige un activo, consulta su gráfico público y, con sesión, practica compras Spot o posiciones apalancadas simuladas.',
  'Elige un activo, consulta su gráfico y':
    'Elige un activo, consulta su gráfico y',
  comienza: 'comienza',
  'Comprobando tu sesión…': 'Comprobando tu sesión…',
  'Cartera privada de simulación': 'Cartera privada de simulación',
  'Ingresa a tu cartera privada': 'Ingresa a tu cartera privada',
  'Inicia sesión para ver o seguir tu cartera':
    'Inicia sesión para ver o seguir tu cartera',
  'Tu cartera, seguimiento y actividad son privados. Crea una cuenta gratuita para acceder':
    'Tu cartera, seguimiento y actividad son privados. Crea una cuenta gratuita para acceder',
  'Inicia sesión para ver tu cartera': 'Inicia sesión para ver tu cartera',
  'Tu cartera, seguimiento y actividad son privados. Crea una cuenta gratuita o inicia sesión para practicar con saldo ficticio.':
    'Tu cartera, seguimiento y actividad son privados. Crea una cuenta gratuita o inicia sesión para practicar con saldo ficticio.',
  'Los precios y gráficos de mercado siguen disponibles sin cuenta.':
    'Los precios y gráficos de mercado siguen disponibles sin cuenta.',
  'Inicia sesión para operar': 'Inicia sesión para operar',
  'Inicia sesión o crea una cuenta para practicar compras Spot y posiciones apalancadas simuladas. El gráfico y los precios siguen disponibles sin cuenta.':
    'Inicia sesión o crea una cuenta para practicar compras Spot y posiciones apalancadas simuladas. El gráfico y los precios siguen disponibles sin cuenta.',
  'Saldo ficticio, posiciones y actividad guardados en tu cuenta. Los precios de mercado son datos públicos en vivo.':
    'Saldo ficticio, posiciones y actividad guardados en tu cuenta. Los precios de mercado son datos públicos en vivo.',
  Resumen: 'Resumen',
  Seguimiento: 'Seguimiento',
  Actividad: 'Actividad',
  'Página no encontrada': 'Página no encontrada',
  'La dirección que buscas no existe o cambió de lugar.':
    'La dirección que buscas no existe o cambió de lugar.',
  'Volver a mercados': 'Volver a mercados',
  'Navegación del pie de página': 'Navegación del pie de página',
  'How it works': 'How it works',
  'Privacy Policy': 'Privacy Policy',
  'Terms of Use': 'Terms of Use',
  'Política de privacidad': 'Política de privacidad',
  'Términos de uso': 'Términos de uso',
  'Al usar tu cuenta aceptas las condiciones de uso.':
    'Al usar tu cuenta aceptas las condiciones de uso.',
  'Cómo funciona EyesFX': 'Cómo funciona EyesFX',
  'Revisa cómo se calculan las simulaciones, qué datos se guardan y los límites de esta herramienta educativa.':
    'Revisa cómo se calculan las simulaciones, qué datos se guardan y los límites de esta herramienta educativa.',
  'Información legal': 'Información legal',
  'Más información': 'Más información',
  'Consulta las condiciones de uso y el tratamiento de tus datos.':
    'Consulta las condiciones de uso y el tratamiento de tus datos.',
  'Volver a información': 'Volver a información',
  'EyesFX es una aplicación educativa de simulación. Esta política describe qué datos guarda la app y con qué finalidad.':
    'EyesFX es una aplicación educativa de simulación. Esta política describe qué datos guarda la app y con qué finalidad.',
  'Datos de la cuenta': 'Datos de la cuenta',
  'Al crear una cuenta se guardan el correo electrónico, el nombre, el apellido, el contacto declarado y la fecha de nacimiento. La autenticación la gestiona Supabase Auth; la contraseña no se almacena en esta aplicación.':
    'Al crear una cuenta se guardan el correo electrónico, el nombre, el apellido, el contacto declarado y la fecha de nacimiento. La cuenta gestiona el acceso y la contraseña no se almacena en esta aplicación.',
  'Datos de la simulación': 'Datos de la simulación',
  'La cartera ficticia, las posiciones, el historial, la cartera de seguimiento y los escenarios guardados se asocian a tu cuenta para sincronizarlos entre dispositivos. Los precios y gráficos públicos no requieren cuenta.':
    'La cartera ficticia, las posiciones, el historial, la cartera de seguimiento y los escenarios guardados se asocian a tu cuenta para sincronizarlos entre dispositivos. Los precios y gráficos públicos no requieren cuenta.',
  'Datos en el navegador': 'Datos en el navegador',
  'La preferencia de idioma y, cuando no hay sesión o no se ha migrado, la cartera local se guardan en el almacenamiento local del navegador.':
    'La preferencia de idioma y, cuando no hay sesión o no se ha migrado, la cartera local se guardan en el almacenamiento local del navegador.',
  'Finalidad y terceros': 'Finalidad y terceros',
  'Estos datos se usan solo para prestar la simulación educativa y sincronizar tu cuenta. La app se aloja en Vercel y usa Supabase para autenticación y base de datos; no vende datos ni envía órdenes a exchanges.':
    'Estos datos se usan solo para prestar la simulación educativa y sincronizar tu cuenta. El servicio se aloja en la nube y no vende datos ni envía órdenes a exchanges.',
  'Tus opciones': 'Tus opciones',
  'Puedes cerrar sesión en cualquier momento. Para ejercer derechos de acceso, corrección o eliminación sobre tus datos, contacta a la persona responsable de esta aplicación. Esta versión no ofrece recuperación de contraseña por correo.':
    'Puedes cerrar sesión en cualquier momento. Para ejercer derechos de acceso, corrección o eliminación sobre tus datos, contacta a la persona responsable de esta aplicación. Esta versión no ofrece recuperación de contraseña por correo.',
  'Edad mínima': 'Edad mínima',
  'El registro está destinado a personas mayores de 18 años, conforme a la validación de la fecha de nacimiento.':
    'El registro está destinado a personas mayores de 18 años, según la fecha de nacimiento declarada por la persona usuaria.',
  'Última actualización: diciembre de 2026.':
    'Última actualización: diciembre de 2026.',
  'Al usar EyesFX aceptas estas condiciones. Si no estás de acuerdo, no uses la aplicación.':
    'Al usar EyesFX aceptas estas condiciones. Si no estás de acuerdo, no uses la aplicación.',
  'Naturaleza educativa': 'Naturaleza educativa',
  'EyesFX permite practicar con precios de mercado y un saldo ficticio. No es un exchange, intermediario, servicio de custodia ni asesoría financiera, y no ejecuta órdenes reales.':
    'EyesFX permite practicar con precios de mercado y un saldo ficticio. No es un exchange, intermediario, servicio de custodia ni asesoría financiera, y no ejecuta órdenes reales.',
  'Sin dinero real': 'Sin dinero real',
  'No se realizan depósitos, retiros ni transferencias de dinero real. El saldo y los resultados son simulados.':
    'No se realizan depósitos, retiros ni transferencias de dinero real. El saldo y los resultados son simulados.',
  'Riesgos y apalancamiento': 'Riesgos y apalancamiento',
  'Los escenarios apalancados pueden mostrar la pérdida total del margen aislado en el modelo simplificado de la simulación. Los resultados pasados o hipotéticos no garantizan resultados futuros.':
    'Los escenarios apalancados pueden mostrar la pérdida total del margen aislado en el modelo simplificado de la simulación. Los resultados pasados o hipotéticos no garantizan resultados futuros.',
  'Datos de mercado': 'Datos de mercado',
  'Los precios spot y mark price provienen de datos públicos de Binance y pueden retrasarse, interrumpirse o contener errores. Binance no patrocina ni respalda esta aplicación.':
    'Los precios spot y mark price provienen de datos públicos de Binance y pueden retrasarse, interrumpirse o contener errores. Binance no patrocina ni respalda esta aplicación.',
  'Cuenta y uso adecuado': 'Cuenta y uso adecuado',
  'Debes tener al menos 18 años y proporcionar datos veraces. No intentes interferir con el servicio, acceder a cuentas ajenas ni usar la app con fines ilícitos.':
    'Debes tener al menos 18 años y proporcionar datos veraces. No intentes interferir con el servicio, acceder a cuentas ajenas ni usar la app con fines ilícitos.',
  'Disponibilidad y cambios': 'Disponibilidad y cambios',
  'El servicio se ofrece tal cual y puede cambiar o interrumpirse. Podemos actualizar estas condiciones o la aplicación; el uso continuado después de un cambio implica aceptarlas.':
    'El servicio se ofrece tal cual y puede cambiar o interrumpirse. Podemos actualizar estas condiciones o la aplicación; el uso continuado después de un cambio implica aceptarlas.',
  'Tratamiento de datos': 'Tratamiento de datos',
  'El tratamiento de tus datos personales se describe en la Política de privacidad.':
    'El tratamiento de tus datos personales se describe en la Política de privacidad.',
  'Encontramos una cartera guardada en este navegador. Elige si quieres subirla a tu cuenta o empezar con una cartera nueva en la nube.':
    'Encontramos una cartera guardada en este navegador. Elige si quieres subirla a tu cuenta o empezar con una cartera nueva en la nube.',
  'Operaciones registradas': 'Operaciones registradas',
} as const

const PT_BR: Record<keyof typeof ES, string> = {
  Idioma: 'Idioma',
  Español: 'Espanhol',
  'Português (Brasil)': 'Português (Brasil)',
  'EyesFX · Simulación y análisis educativo':
    'EyesFX · Simulação e análise educativa',
  'EyesFx · Ecosistema Financiero': 'EyesFx · Ecossistema Financeiro',
  Inicio: 'Início',
  Mercados: 'Mercados',
  'Espacio de trabajo': 'Área de trabalho',
  'Menú': 'Menu',
  Operar: 'Operar',
  Historial: 'Histórico',
  'Cómo funciona': 'Como funciona',
  'Información sobre EyesFX': 'Informações sobre a EyesFX',
  'Qué es EyesFX': 'O que é EyesFX',
  'Una herramienta educativa para visualizar una cartera de seguimiento y explorar escenarios hipotéticos con precios de mercado. No es un exchange, intermediario ni servicio de asesoría financiera.':
    'Uma ferramenta educativa para visualizar uma carteira de acompanhamento e explorar cenários hipotéticos com cotações de mercado. Não é uma corretora nem intermedeia operações, e não presta consultoria financeira.',
  Propósito: 'Propósito',
  'Practica la lectura de precios, comprende riesgos y observa resultados hipotéticos con datos de mercado; no predice ni garantiza resultados.':
    'Pratique a leitura de preços, compreenda os riscos e observe resultados hipotéticos com dados de mercado; não prevê nem garante resultados.',
  'En la simulación Spot se representa una compra o venta sin apalancamiento. El saldo, las cantidades y las comisiones se calculan como parte del ejercicio; no se realiza ninguna operación real.':
    'Na simulação Spot, uma compra ou venda sem alavancagem é representada. O saldo, as quantidades e as taxas são calculados como parte do exercício; nenhuma operação real é realizada.',
  'La simulación permite explorar escenarios Long o Short con margen aislado. El mark price puede activar una liquidación simulada. La pérdida máxima que muestra la app se aplica solo dentro del modelo simplificado de esta simulación.':
    'A simulação permite explorar cenários Long ou Short com margem isolada. O mark price pode acionar uma liquidação simulada. A perda máxima exibida pelo app se aplica apenas ao modelo simplificado desta simulação.',
  'Qué significa demo': 'O que significa demo',
  'Las cotizaciones vienen del mercado; el saldo, las posiciones y los resultados generados por la simulación son hipotéticos. La cartera de seguimiento muestra datos guardados en la app y no verifica titularidad. No se conectan cuentas ni se envían órdenes a exchanges.':
    'As cotações vêm do mercado; o saldo, as posições e os resultados gerados pela simulação são hipotéticos. A carteira de acompanhamento exibe dados salvos no app e não verifica titularidade. Nenhuma conta é conectada nem ordens são enviadas a exchanges.',
  'Qué datos se guardan': 'Quais dados são armazenados',
  'La cartera de simulación incluye saldo ficticio, activos Spot, posiciones simuladas e historial; se conserva en el navegador y, al iniciar sesión, se sincroniza con Supabase. Al registrarte, Supabase Auth administra el correo y la contraseña, y el perfil incluye nombre, apellido, contacto y la fecha de nacimiento que declaras. La preferencia de idioma se guarda en el navegador.':
    'A carteira de simulação inclui saldo fictício, ativos Spot, posições simuladas e histórico; fica armazenada no navegador e, ao entrar na conta, é sincronizada com ela. O perfil inclui nome, sobrenome, contato e a data de nascimento declarada por você. A preferência de idioma fica salva no navegador.',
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
    'Preços spot em tempo real, variação das últimas 24 horas e mark price para cenários alavancados simulados.',
  'Precios spot en tiempo real': 'Preços spot em tempo real',
  'Fuente: Binance': 'Fonte: Binance',
  'Precios de activos': 'Preços dos ativos',
  Activo: 'Ativo',
  'Precio spot': 'Preço spot',
  'Cambio 24 h': 'Variação 24 h',
  'Mark price': 'Mark price',
  'Buscar activo': 'Buscar ativo',
  'Buscar por código, nombre o par…': 'Buscar por código, nome ou par…',
  'Sectores': 'Setores',
  'Filtros de mercados': 'Filtros de mercados',
  'Todos los mercados': 'Todos os mercados',
  'Activos destacados': 'Ativos em destaque',
  '{disponibles} de {total} activos disponibles':
    '{disponibles} de {total} ativos disponíveis',
  'Filtrar por cambio': 'Filtrar por variação',
  'Todos los cambios': 'Todas',
  'En alza': 'Em alta',
  'En baja': 'Em baixa',
  'Últimas 24 h': 'Últimas 24 h',
  'Gráfico de 24 horas de {codigo}': 'Gráfico de 24 horas de {codigo}',
  'Cargando historial real de {codigo}…': 'Carregando histórico real de {codigo}…',
  'Historial de 24 h no disponible para {codigo}.':
    'Histórico de 24 h indisponível para {codigo}.',
  'Estado': 'Estado',
  'Mercado no disponible': 'Mercado indisponível',
  'Precio desactualizado': 'Preço desatualizado',
  'Temporalmente no disponible': 'Temporariamente indisponível',
  'Error al cargar precio': 'Erro ao carregar preço',
  'Disponible': 'Disponível',
  'No se encontraron activos': 'Nenhum ativo encontrado',
  'Prueba con otro término de búsqueda o sector.':
    'Tente outro termo de busca ou setor.',
  'Cargando precios de mercado…': 'Carregando preços de mercado…',
  'No se pudieron cargar los precios de mercado.':
    'Não foi possível carregar os preços de mercado.',
  'Herramienta educativa de simulación y análisis. El saldo y las operaciones son ficticios; las cotizaciones son de mercado. No ofrece predicciones ni promesas y no opera con dinero real ni envía órdenes a exchanges.':
    'Ferramenta educativa para visualizar uma carteira de acompanhamento e explorar cenários hipotéticos. O saldo e os resultados são simulados; as cotações são de mercado. Não oferece previsões nem promessas; não usa dinheiro real, não envia ordens a exchanges nem presta consultoria financeira.',
  'Precios de mercado en vivo': 'Preços de mercado em tempo real',
  'Seleccionar activo': 'Selecionar ativo',
  'Precio spot:': 'Preço spot:',
  'Mark price:': 'Mark price:',
  'Intervalo de velas': 'Intervalo dos candles',
  'Cargando velas de {codigo}…': 'Carregando candles de {codigo}…',
  Reintentar: 'Tentar novamente',
  'No se pudieron comprobar las liquidaciones históricas. Las nuevas operaciones apalancadas están bloqueadas hasta completar la comprobación.':
    'Não foi possível verificar as liquidações históricas. Novas operações alavancadas estão bloqueadas até que a verificação seja concluída.',
  'No se pudieron comprobar las liquidaciones históricas. Las nuevas operaciones apalancadas están bloqueadas hasta completar la comprobación. Los cierres y las liquidaciones en vivo también están detenidos.':
    'Não foi possível verificar as liquidações históricas. Novas operações alavancadas estão bloqueadas até concluir a verificação. Os fechamentos e as liquidações em tempo real também estão suspensos.',
  'Demo educativa: saldo ficticio; no se ejecutan operaciones reales.':
    'Demonstração educativa: saldo fictício; nenhuma operação real é executada.',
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
    'Confirme a declaração de idade e o uso educativo simulado para continuar.',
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
  'Mostrar contraseña': 'Mostrar senha',
  'Ocultar contraseña': 'Ocultar senha',
  'Confirmar contraseña': 'Confirmar senha',
  'Mínimo 8 caracteres': 'Mínimo de 8 caracteres',
  'Repite tu contraseña': 'Digite sua senha novamente',
  'Requisitos de contraseña': 'Requisitos da senha',
  'Al menos 8 caracteres': 'Pelo menos 8 caracteres',
  'Una letra mayúscula': 'Uma letra maiúscula',
  'Una letra minúscula': 'Uma letra minúscula',
  'Un número': 'Um número',
  'Un carácter especial': 'Um caractere especial',
  '8 caracteres': '8 caracteres',
  'Mayúscula': 'Maiúscula',
  'Minúscula': 'Minúscula',
  'Número': 'Número',
  'Carácter especial': 'Caractere especial',
  Cumplido: 'Atendido',
  Pendiente: 'Pendente',
  'Las contraseñas coinciden.': 'As senhas coincidem.',
  'Paso {actual} de {total}': 'Etapa {actual} de {total}',
  'Datos de cuenta': 'Dados da conta',
  Formulario: 'Formulário',
  'Perfil de inversor': 'Perfil do investidor',
  'Perfil educativo': 'Perfil educativo',
  Experiencia: 'Experiência',
  'Nivel de experiencia': 'Nível de experiência',
  Horizonte: 'Horizonte',
  'Horizonte de inversión': 'Horizonte de investimento',
  Objetivo: 'Objetivo',
  'Tolerancia al riesgo': 'Tolerância ao risco',
  'Conocimiento financiero': 'Conhecimento financeiro',
  'No hay respuestas educativas registradas.': 'Não há respostas educativas registradas.',
  'Sin respuestas': 'Sem respostas',
  Continuar: 'Continuar',
  'Volver a datos de cuenta': 'Voltar aos dados da conta',
  'Acepto que se guarden mis datos.': 'Aceito que meus dados sejam armazenados.',
  'Al crear tu cuenta aceptas las condiciones de uso.':
    'Ao criar sua conta, você aceita os termos de uso.',
  'Al iniciar sesión aceptas las condiciones de uso.':
    'Ao entrar, você aceita os termos de uso.',
  'Selecciona una opción.': 'Selecione uma opção.',
  'Responde todas las preguntas para continuar.':
    'Responda a todas as perguntas para continuar.',
  'Cuestionario educativo; tus respuestas son declaradas y no son una recomendación financiera.':
    'Questionário educativo; suas respostas são autodeclaradas e não são uma recomendação financeira.',
  '¿Cuánto tiempo llevas aprendiendo sobre inversiones?':
    'Há quanto tempo você aprende sobre investimentos?',
  'Aún no tengo experiencia': 'Ainda não tenho experiência',
  'Menos de 1 año': 'Menos de 1 ano',
  'De 1 a 3 años': 'De 1 a 3 anos',
  'Más de 3 años': 'Mais de 3 anos',
  '¿Cuál es tu horizonte de inversión?':
    'Qual é o seu horizonte de investimento?',
  'De 3 a 5 años': 'De 3 a 5 anos',
  'Más de 5 años': 'Mais de 5 anos',
  '¿Cuál es tu objetivo principal al aprender?':
    'Qual é seu principal objetivo ao aprender?',
  'Aprender y explorar': 'Aprender e explorar',
  'Preservar capital': 'Preservar capital',
  'Buscar crecimiento': 'Buscar crescimento',
  'Generar ingresos': 'Gerar renda',
  '¿Cómo describirías tu tolerancia al riesgo?':
    'Como você descreveria sua tolerância ao risco?',
  'Prefiero poca variación': 'Prefiro pouca variação',
  'Acepto variación moderada': 'Aceito variação moderada',
  'Acepto variación alta': 'Aceito alta variação',
  '¿Cómo describirías tu conocimiento de productos financieros?':
    'Como você descreveria seu conhecimento sobre produtos financeiros?',
  Ninguno: 'Nenhum',
  Básico: 'Básico',
  Intermedio: 'Intermediário',
  Avanzado: 'Avançado',
  'En el plazo estimado, ¿cuál es el resultado esperado?':
    'No prazo estimado, qual é o resultado esperado?',
  '8%': '8%',
  '8% a 15%': '8% a 15%',
  '15% a 30%': '15% a 30%',
  'Más de 30%': 'Mais de 30%',
  'Información de cuenta y respuestas declaradas.':
    'Informações da conta e respostas autodeclaradas.',
  'Número de cuenta': 'Número da conta',
  'No disponible': 'Indisponível',
  'Nombre no registrado': 'Nome não cadastrado',
  Cuestionario: 'Questionário',
  'Editar respuestas': 'Editar respostas',
  'Estas respuestas son declaradas, solo tienen fines educativos y no son una recomendación financiera.':
    'Estas respostas são autodeclaradas, têm finalidade apenas educativa e não são uma recomendação financeira.',
  'Inicia sesión para ver tu perfil.': 'Entre para ver seu perfil.',
  'Perfil privado': 'Perfil privado',
  'Los datos de tu perfil solo están disponibles al iniciar sesión.':
    'Os dados do seu perfil só ficam disponíveis após entrar na conta.',
  'No se pudo guardar el número de cuenta.':
    'Não foi possível salvar o número da conta.',
  'No se pudo guardar el perfil de inversor.':
    'Não foi possível salvar o perfil do investidor.',
  'Resultado esperado': 'Resultado esperado',
  'Procesando…': 'Processando…',
  'Entrar a mi cartera': 'Acessar minha carteira',
  'Mi perfil': 'Meu perfil',
  Perfil: 'Perfil',
  Cuenta: 'Conta',
  'Código de usuario:': 'Código do usuário:',
  'Fecha de nacimiento:': 'Data de nascimento:',
  'No registrada': 'Não cadastrada',
  'Perfil guardado.': 'Perfil salvo.',
  'Guardar perfil': 'Salvar perfil',
  Guardar: 'Salvar',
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
  'Este campo es obligatorio.': 'Este campo é obrigatório.',
  'Escribe tu correo electrónico.': 'Digite seu e-mail.',
  'Escribe tu nombre.': 'Digite seu nome.',
  'Escribe tu apellido.': 'Digite seu sobrenome.',
  'Escribe tu contacto.': 'Digite seu contato.',
  'Elige tu fecha de nacimiento.': 'Escolha sua data de nascimento.',
  'Escribe tu contraseña.': 'Digite sua senha.',
  'Confirma tu contraseña.': 'Confirme sua senha.',
  'Introduce un correo electrónico válido.':
    'Digite um e-mail válido.',
  'Revisa los campos marcados e inténtalo de nuevo.':
    'Revise os campos indicados e tente novamente.',
  'No se pudo completar la operación. Inténtalo de nuevo.':
    'Não foi possível concluir a operação. Tente novamente.',
  'Supabase no está configurado.': 'O serviço de conta não está disponível.',
  'Introduce un valor válido.': 'Digite um valor válido.',
  'La contraseña debe tener al menos 8 caracteres.':
    'A senha deve ter pelo menos 8 caracteres.',
  'La contraseña debe tener al menos 8 caracteres, una mayúscula, una minúscula, un número y un carácter especial.':
    'A senha deve ter pelo menos 8 caracteres, uma letra maiúscula, uma letra minúscula, um número e um caractere especial.',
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
  'Inicia sesión para operar.': 'Entre para operar.',
  'Espera un momento mientras se carga tu cartera.':
    'Aguarde enquanto sua carteira é carregada.',
  'El resultado es incierto. Recarga la cartera antes de volver a operar.':
    'O resultado é incerto. Recarregue a carteira antes de operar novamente.',
  'Sin conexión con el precio spot. Las operaciones están desactivadas.':
    'Sem conexão com o preço spot. A simulação está desativada.',
  'Sin conexión con el mark price. Las operaciones están desactivadas.':
    'Sem conexão com o mark price. A simulação está desativada.',
  'Esperando el precio spot para permitir operaciones.':
    'Aguardando o preço spot para habilitar a simulação.',
  'Esperando el mark price para permitir operaciones.':
    'Aguardando o mark price para habilitar a simulação.',
  'El precio spot lleva más de 10 segundos sin actualizarse. Las operaciones están desactivadas.':
    'O preço spot está sem atualização há mais de 10 segundos. A simulação está desativada.',
  'El mark price lleva más de 10 segundos sin actualizarse. Las operaciones están desactivadas.':
    'O mark price está sem atualização há mais de 10 segundos. A simulação está desativada.',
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
  'Abrir posición apalancada': 'Abrir posição',
  'Abrir posición': 'Abrir posição',
  'Opera {simbolo} con margen aislado. La posición se abre con orden de mercado y comisión taker.':
    'Explore um cenário hipotético de {simbolo} com margem isolada e custos taker simulados.',
  'Lado de la posición': 'Direção da posição',
  'Margen en USDT': 'Margem em USDT',
  'Margen aislado que se descuenta del saldo junto con la comisión de apertura. Acepta coma o punto decimal.':
    'Margem isolada descontada do saldo junto com a taxa de abertura. Aceita vírgula ou ponto decimal.',
  'Apalancamiento (1x a 100x)': 'Alavancagem (1x a 100x)',
  'Multiplica el tamaño de la posición y el riesgo del margen.':
    'Multiplica o tamanho da posição e o risco da margem.',
  'Aviso de riesgo:': 'Aviso de risco:',
  'Con apalancamiento puedes perder todo el margen aislado y la comisión de apertura si el mark price alcanza el precio de liquidación. La liquidación es automática y nunca perderás más que ese margen y esa comisión.':
    'No modelo simplificado desta simulação, se o mark price atingir o preço de liquidação, o resultado pode incluir a perda da margem isolada e da taxa de abertura. Esse limite pertence a este modelo educativo e não descreve nem garante as condições de um produto real.',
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
  'Confirmar apertura': 'Abrir posição',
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
    'Foi criada uma posição simulada {posicion} com margem isolada de {margen} USDT.',
  'Cierre parcial de': 'Fechamento parcial de',
  'Liquidación automática': 'Liquidação automática',
  'Liquidación al intentar cerrar': 'Liquidação ao tentar fechar',
  Posición: 'Posição',
  'Margen perdido': 'Margem perdida',
  'Comisión de apertura perdida': 'Taxa de abertura perdida',
  Origen: 'Origem',
  Automática: 'Automática',
  'Intento de cierre': 'Tentativa de fechamento',
  'Historial de operaciones apalancadas': 'Histórico de simulações alavancadas',
  operación: 'operação',
  operaciones: 'operações',
  'Aún no hay operaciones apalancadas.': 'Ainda não há posições alavancadas.',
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
  Comprar: 'Comprar',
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
  'Confirmar compra': 'Comprar',
  'Vender {activo}': 'Vender {activo}',
  Vender: 'Vender',
  'Escribe en {activo} o USDT y revisa la conversión al precio spot.':
    'Informe o valor em {activo} ou USDT e confira a conversão pelo preço spot.',
  'Importe en USDT': 'Valor em USDT',
  'Unidad para vender': 'Unidade para vender',
  'Vender todo': 'Vender tudo',
  '{activo} vendidos': '{activo} vendidos',
  'Valor de venta': 'Valor da venda',
  'Confirmar venta': 'Vender',
  'Historial de operaciones Spot': 'Histórico de operações Spot',
  'Aún no hay operaciones spot.': 'Ainda não há operações spot.',
  'Mi cartera BTC': 'Minha carteira BTC',
  'Spot sin apalancamiento y futuros con margen aislado':
    'Simulação Spot sem alavancagem e cenários alavancados com margem isolada',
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
  'Cartera declarada': 'Carteira declarada',
  'Cartera de seguimiento': 'Carteira de acompanhamento',
  'Cantidades y costos declarados por ti; esta vista no acredita titularidad ni custodia.':
    'Quantidades e custos declarados por você; esta visualização não comprova titularidade nem custódia.',
  'Datos declarados': 'Dados declarados',
  'Cargando datos de seguimiento…': 'Carregando dados de acompanhamento…',
  'Inicia sesión para guardar y cargar tu cartera de seguimiento.':
    'Entre para salvar e carregar sua carteira de acompanhamento.',
  'Configura Supabase e inicia sesión para sincronizar datos de seguimiento.':
    'O salvamento on-line não está disponível no momento. Você pode consultar os preços; entre quando o serviço estiver disponível para sincronizar o acompanhamento.',
  'Crea una cartera antes de añadir activos.':
    'Crie uma carteira antes de adicionar ativos.',
  'Inicia sesión para guardar datos de seguimiento.':
    'Entre para salvar os dados de acompanhamento.',
  'No tienes permiso para acceder a estos datos.':
    'Você não tem permissão para acessar estes dados.',
  'Las tablas de seguimiento aún no están disponibles en Supabase.':
    'O salvamento do acompanhamento ainda não está disponível. Tente novamente mais tarde.',
  'Los datos recibidos no tienen un formato válido.':
    'Os dados recebidos não têm um formato válido.',
  'No se pudo conectar con Supabase. Inténtalo de nuevo.':
    'Não foi possível conectar. Verifique sua conexão e tente novamente.',
  'No se pudieron sincronizar los datos de seguimiento.':
    'Não foi possível sincronizar os dados de acompanhamento.',
  'Nombre de la cartera': 'Nome da carteira',
  'Ejemplo: cartera de seguimiento': 'Exemplo: carteira de acompanhamento',
  'Crear cartera de seguimiento': 'Criar carteira de acompanhamento',
  Cartera: 'Carteira',
  'Seleccionar cartera': 'Selecionar carteira',
  'Valor estimado': 'Valor estimado',
  'Faltan precios vigentes para {cantidad} activos; el total completo no se calcula.':
    'Faltam preços atuais para {cantidad} ativos; o valor total não será calculado.',
  'Añadir activo declarado': 'Adicionar ativo declarado',
  'Editar activo declarado': 'Editar ativo declarado',
  'Los cambios se guardan como información declarada por el usuario.':
    'As alterações são salvas como informações declaradas pelo usuário.',
  'Cantidad declarada': 'Quantidade declarada',
  'Este activo ya está en la cartera; al guardar se actualizarán sus datos declarados.':
    'Este ativo já está na carteira; ao salvar, os dados declarados serão atualizados.',
  'La cantidad debe ser mayor que cero y tener hasta 12 decimales.':
    'A quantidade deve ser maior que zero e ter até 12 casas decimais.',
  'El costo declarado debe ser cero o mayor y tener hasta 12 decimales.':
    'O custo declarado deve ser zero ou maior e ter até 12 casas decimais.',
  'Costo promedio declarado (opcional)': 'Custo médio declarado (opcional)',
  'Guardar activo declarado': 'Salvar ativo declarado',
  Editar: 'Editar',
  Eliminar: 'Excluir',
  'Cancelar edición': 'Cancelar edição',
  'Aún no declaraste activos en esta cartera.':
    'Você ainda não declarou ativos nesta carteira.',
  'Activos declarados': 'Ativos declarados',
  'Declarado por el usuario': 'Declarado pelo usuário',
  'Fecha de referencia no indicada': 'Data de referência não informada',
  'Precio spot de referencia': 'Preço spot de referência',
  'Valor de mercado estimado': 'Valor de mercado estimado',
  'Costo promedio declarado': 'Custo médio declarado',
  'Variación hipotética no realizada': 'Variação hipotética não realizada',
  'Fuente: Binance Spot · sin cotización disponible':
    'Fonte: Binance Spot · sem cotação disponível',
  'Fuente: Binance Spot · actualización {hora} · hace {segundos} s':
    'Fonte: Binance Spot · atualização {hora} · há {segundos} s',
  'Simulación educativa': 'Simulação educativa',
  'Binance Spot': 'Binance Spot',
  'Escenarios hipotéticos CFD': 'Cenários hipotéticos de CFD',
  'Explora un resultado condicional con precios y costos que declaras; no es una predicción.':
    'Explore um resultado condicional com preços e custos declarados por você; não é uma previsão.',
  Hipotético: 'Hipotético',
  'Cargando escenarios…': 'Carregando cenários…',
  'Puedes preparar una proyección aquí; inicia sesión para guardar y cargar escenarios.':
    'Você pode preparar uma projeção aqui; entre para salvar e carregar cenários.',
  'Configura Supabase e inicia sesión para guardar escenarios hipotéticos.':
    'O salvamento on-line não está disponível. Você pode preparar cenários, mas precisa de uma conta para salvá-los.',
  'Inicia sesión para guardar escenarios hipotéticos.':
    'Entre para salvar cenários hipotéticos.',
  'El precio de referencia no está disponible o está desactualizado.':
    'O preço de referência não está disponível ou está desatualizado.',
  'Nombre del escenario': 'Nome do cenário',
  'Activo de referencia': 'Ativo de referência',
  'Dirección hipotética': 'Direção hipotética',
  Dirección: 'Direção',
  'Precio de referencia de Binance Spot no disponible o desactualizado.':
    'Preço de referência da Binance Spot indisponível ou desatualizado.',
  'Referencia Binance Spot: {precio} USDT · actualizada {hora}':
    'Referência Binance Spot: {precio} USDT · atualizada {hora}',
  'Precio de salida hipotético (USDT)': 'Preço de saída hipotético (USDT)',
  'Margen simulado (USDT)': 'Margem simulada (USDT)',
  'Apalancamiento hipotético (1x a 100x)': 'Alavancagem hipotética (1x a 100x)',
  'Horizonte hipotético (horas)': 'Horizonte hipotético (horas)',
  'Costos declarados del modelo (%)': 'Custos declarados do modelo (%)',
  'Comisión de apertura (%)': 'Taxa de abertura (%)',
  'Comisión de cierre (%)': 'Taxa de fechamento (%)',
  'Financiación diaria (%)': 'Financiamento diário (%)',
  'Estos porcentajes son supuestos de esta simulación, no tarifas de un proveedor.':
    'Estas porcentagens são premissas desta simulação, não tarifas de um provedor.',
  'Completa valores válidos y espera una cotización vigente para ver el escenario.':
    'Informe valores válidos e aguarde uma cotação atual para visualizar o cenário.',
  'Resultado hipotético': 'Resultado hipotético',
  'No es una predicción': 'Não é uma previsão',
  'Exposición teórica': 'Exposição teórica',
  'PnL bruto condicional': 'PnL bruto condicional',
  'Costos declarados': 'Custos declarados',
  'PnL neto hipotético': 'PnL líquido hipotético',
  'Capital final hipotético': 'Capital final hipotético',
  'Retorno hipotético sobre margen': 'Retorno hipotético sobre a margem',
  'Cálculo lineal con tus entradas; no incorpora liquidación ni costos distintos de los mostrados.':
    'Cálculo linear com seus dados; não inclui liquidação nem custos diferentes dos exibidos.',
  'Guardar escenario hipotético': 'Salvar cenário hipotético',
  'Escenarios guardados': 'Cenários salvos',
  'Entradas guardadas; resultados recalculados':
    'Entradas salvas; resultados recalculados',
  'Todavía no guardaste escenarios.': 'Você ainda não salvou cenários.',
  'Referencia guardada: {precio} {moneda} · fuente {fuente} · hora {hora}':
    'Referência salva: {precio} {moneda} · fonte {fuente} · horário {hora}',
  'No hay una versión compatible del modelo para recalcular este escenario.':
    'Não há uma versão compatível do modelo para recalcular este cenário.',
  'Ejemplo: BTC a precio hipotético': 'Exemplo: BTC a um preço hipotético',
  'Simulación existente': 'Simulação existente',
  'Esta cartera conserva el saldo y las operaciones simuladas de la app.':
    'Esta carteira mantém o saldo e as operações simuladas do app.',
  Herramientas: 'Ferramentas',
  Información: 'Informações',
  'Herramientas de análisis': 'Ferramentas de análise',
  'Proyección de escenarios': 'Projeção de cenários',
  'Calcula un resultado hipotético con tus propios supuestos. No usa el saldo de la cartera ni ejecuta operaciones.':
    'Calcula um resultado hipotético com suas próprias premissas. Não usa o saldo da carteira nem executa operações.',
  'Modo local de desarrollo: Supabase no está configurado; para guardar escenarios necesitas una cuenta.':
    'Modo local: não é possível salvar cenários on-line nesta sessão.',
  'Modo local de desarrollo: Supabase no está configurado; las operaciones se guardan solo en este navegador.':
    'Modo local: as simulações são salvas apenas neste navegador.',
  'Modo local de desarrollo: Supabase no está configurado, así que esta cartera se guarda solo en este navegador.':
    'Modo local: esta carteira é salva apenas neste navegador.',
  'Ver gráfico': 'Ver gráfico',
  'Datos públicos de Binance Spot y futuros':
    'Dados públicos da Binance Spot e futuros',
  'Practica con {activo} en la simulación':
    'Pratique com {activo} na simulação',
  'Abre la pantalla de operar para consultar el gráfico y, si inicias sesión, practicar compras Spot o posiciones apalancadas.':
    'Abra a tela de simulação para consultar o gráfico e, se entrar na conta, praticar compras Spot ou posições alavancadas.',
  'Operar · simulación educativa': 'Operar · simulação educativa',
  'Elige un activo, consulta su gráfico público y, con sesión, practica compras Spot o posiciones apalancadas simuladas.':
    'Escolha um ativo, consulte seu gráfico público e, com sessão, pratique compras Spot ou posições alavancadas simuladas.',
  'Elige un activo, consulta su gráfico y':
    'Escolha um ativo, consulte o gráfico e',
  comienza: 'comece',
  'Comprobando tu sesión…': 'Verificando sua sessão…',
  'Cartera privada de simulación': 'Carteira privada de simulação',
  'Ingresa a tu cartera privada': 'Entre na sua carteira privada',
  'Inicia sesión para ver o seguir tu cartera':
    'Entre para ver ou acompanhar sua carteira',
  'Tu cartera, seguimiento y actividad son privados. Crea una cuenta gratuita para acceder':
    'Sua carteira, acompanhamento e atividade são privados. Crie uma conta gratuita para acessar',
  'Inicia sesión para ver tu cartera': 'Entre para ver sua carteira',
  'Tu cartera, seguimiento y actividad son privados. Crea una cuenta gratuita o inicia sesión para practicar con saldo ficticio.':
    'Sua carteira, acompanhamento e atividade são privados. Crie uma conta gratuita ou entre para praticar com saldo fictício.',
  'Los precios y gráficos de mercado siguen disponibles sin cuenta.':
    'Os preços e gráficos de mercado continuam disponíveis sem conta.',
  'Inicia sesión para operar': 'Entre para operar',
  'Inicia sesión o crea una cuenta para practicar compras Spot y posiciones apalancadas simuladas. El gráfico y los precios siguen disponibles sin cuenta.':
    'Entre ou crie uma conta para praticar compras Spot e posições alavancadas simuladas. O gráfico e os preços continuam disponíveis sem conta.',
  'Saldo ficticio, posiciones y actividad guardados en tu cuenta. Los precios de mercado son datos públicos en vivo.':
    'Saldo fictício, posições e atividade guardados na sua conta. Os preços de mercado são dados públicos em tempo real.',
  Resumen: 'Resumo',
  Seguimiento: 'Acompanhamento',
  Actividad: 'Atividade',
  'Página no encontrada': 'Página não encontrada',
  'La dirección que buscas no existe o cambió de lugar.':
    'O endereço que você procura não existe ou mudou de lugar.',
  'Volver a mercados': 'Voltar para mercados',
  'Navegación del pie de página': 'Navegação do rodapé',
  'How it works': 'How it works',
  'Privacy Policy': 'Privacy Policy',
  'Terms of Use': 'Terms of Use',
  'Política de privacidad': 'Política de privacidade',
  'Términos de uso': 'Termos de uso',
  'Al usar tu cuenta aceptas las condiciones de uso.':
    'Ao usar sua conta, você aceita as condições de uso.',
  'Cómo funciona EyesFX': 'Como funciona a EyesFX',
  'Revisa cómo se calculan las simulaciones, qué datos se guardan y los límites de esta herramienta educativa.':
    'Veja como as simulações são calculadas, quais dados são armazenados e os limites desta ferramenta educativa.',
  'Información legal': 'Informações legais',
  'Más información': 'Mais informações',
  'Consulta las condiciones de uso y el tratamiento de tus datos.':
    'Consulte as condições de uso e o tratamento dos seus dados.',
  'Volver a información': 'Voltar para informações',
  'EyesFX es una aplicación educativa de simulación. Esta política describe qué datos guarda la app y con qué finalidad.':
    'EyesFX é um aplicativo educativo de simulação. Esta política descreve quais dados o app armazena e com qual finalidade.',
  'Datos de la cuenta': 'Dados da conta',
  'Al crear una cuenta se guardan el correo electrónico, el nombre, el apellido, el contacto declarado y la fecha de nacimiento. La autenticación la gestiona Supabase Auth; la contraseña no se almacena en esta aplicación.':
    'Ao criar uma conta, são armazenados o e-mail, o nome, o sobrenome, o contato declarado e a data de nascimento. A conta gerencia o acesso e a senha não é armazenada neste aplicativo.',
  'Datos de la simulación': 'Dados da simulação',
  'La cartera ficticia, las posiciones, el historial, la cartera de seguimiento y los escenarios guardados se asocian a tu cuenta para sincronizarlos entre dispositivos. Los precios y gráficos públicos no requieren cuenta.':
    'A carteira fictícia, as posições, o histórico, a carteira de acompanhamento e os cenários salvos são associados à sua conta para sincronizá-los entre dispositivos. Os preços e gráficos públicos não exigem conta.',
  'Datos en el navegador': 'Dados no navegador',
  'La preferencia de idioma y, cuando no hay sesión o no se ha migrado, la cartera local se guardan en el almacenamiento local del navegador.':
    'A preferência de idioma e, quando não há sessão ou a carteira ainda não foi migrada, a carteira local são armazenadas no armazenamento local do navegador.',
  'Finalidad y terceros': 'Finalidade e terceiros',
  'Estos datos se usan solo para prestar la simulación educativa y sincronizar tu cuenta. La app se aloja en Vercel y usa Supabase para autenticación y base de datos; no vende datos ni envía órdenes a exchanges.':
    'Esses dados são usados apenas para oferecer a simulação educativa e sincronizar sua conta. O serviço é hospedado na nuvem e não vende dados nem envia ordens a exchanges.',
  'Tus opciones': 'Suas opções',
  'Puedes cerrar sesión en cualquier momento. Para ejercer derechos de acceso, corrección o eliminación sobre tus datos, contacta a la persona responsable de esta aplicación. Esta versión no ofrece recuperación de contraseña por correo.':
    'Você pode sair da conta a qualquer momento. Para exercer direitos de acesso, correção ou eliminação sobre seus dados, contate a pessoa responsável por este aplicativo. Esta versão não oferece recuperação de senha por e-mail.',
  'Edad mínima': 'Idade mínima',
  'El registro está destinado a personas mayores de 18 años, conforme a la validación de la fecha de nacimiento.':
    'O cadastro é destinado a pessoas maiores de 18 anos, conforme a data de nascimento declarada pela pessoa usuária.',
  'Última actualización: diciembre de 2026.':
    'Última atualização: dezembro de 2026.',
  'Al usar EyesFX aceptas estas condiciones. Si no estás de acuerdo, no uses la aplicación.':
    'Ao usar o EyesFX, você aceita estas condições. Se não concordar, não use o aplicativo.',
  'Naturaleza educativa': 'Natureza educativa',
  'EyesFX permite practicar con precios de mercado y un saldo ficticio. No es un exchange, intermediario, servicio de custodia ni asesoría financiera, y no ejecuta órdenes reales.':
    'O EyesFX permite praticar com preços de mercado e um saldo fictício. Não é uma exchange, intermediária, serviço de custódia nem consultoria financeira, e não executa ordens reais.',
  'Sin dinero real': 'Sem dinheiro real',
  'No se realizan depósitos, retiros ni transferencias de dinero real. El saldo y los resultados son simulados.':
    'Não são realizados depósitos, saques nem transferências de dinheiro real. O saldo e os resultados são simulados.',
  'Riesgos y apalancamiento': 'Riscos e alavancagem',
  'Los escenarios apalancados pueden mostrar la pérdida total del margen aislado en el modelo simplificado de la simulación. Los resultados pasados o hipotéticos no garantizan resultados futuros.':
    'Os cenários alavancados podem mostrar a perda total da margem isolada no modelo simplificado da simulação. Resultados passados ou hipotéticos não garantem resultados futuros.',
  'Datos de mercado': 'Dados de mercado',
  'Los precios spot y mark price provienen de datos públicos de Binance y pueden retrasarse, interrumpirse o contener errores. Binance no patrocina ni respalda esta aplicación.':
    'Os preços spot e mark price vêm de dados públicos da Binance e podem atrasar, ser interrompidos ou conter erros. A Binance não patrocina nem endossa este aplicativo.',
  'Cuenta y uso adecuado': 'Conta e uso adequado',
  'Debes tener al menos 18 años y proporcionar datos veraces. No intentes interferir con el servicio, acceder a cuentas ajenas ni usar la app con fines ilícitos.':
    'Você deve ter pelo menos 18 anos e fornecer dados verdadeiros. Não tente interferir no serviço, acessar contas de terceiros nem usar o app para fins ilícitos.',
  'Disponibilidad y cambios': 'Disponibilidade e alterações',
  'El servicio se ofrece tal cual y puede cambiar o interrumpirse. Podemos actualizar estas condiciones o la aplicación; el uso continuado después de un cambio implica aceptarlas.':
    'O serviço é oferecido como está e pode mudar ou ser interrompido. Podemos atualizar estas condições ou o aplicativo; o uso continuado após uma alteração implica aceitá-las.',
  'Tratamiento de datos': 'Tratamento de dados',
  'El tratamiento de tus datos personales se describe en la Política de privacidad.':
    'O tratamento dos seus dados pessoais está descrito na Política de privacidade.',
  'Encontramos una cartera guardada en este navegador. Elige si quieres subirla a tu cuenta o empezar con una cartera nueva en la nube.':
    'Encontramos uma carteira salva neste navegador. Escolha se quiser enviá-la para sua conta ou começar com uma carteira nova na nuvem.',
  'Operaciones registradas': 'Operações registradas',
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
