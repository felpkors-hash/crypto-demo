# Documentación de despliegue y recuperación de acceso — EyesFX

Estado: investigación y checklist. No se han modificado paneles de Supabase ni de Vercel.

## 1. Recuperar contraseña y correo SMTP (pendiente en AGENTS.md)

### Qué falta en la aplicación
- `src/data/useAuth.ts` no expone `resetPasswordForEmail` ni flujo de restablecimiento de contraseña.
- `src/ui/PanelAcceso.tsx` no tiene la opción "Olvidé mi contraseña".
- No hay plantilla de correo de restablecimiento configurada.

### Flujo recomendado (sin ejecutar sin autorización)
1. En el panel de Supabase Auth:
   - Activar **Email Confirmations** si se requiere confirmación de registro.
   - Configurar **SMTP propio** (evita el límite bajo del SMTP de prueba de Supabase, aprox. pocos correos/hora en el plan gratuito).
   - Definir **Site URL** y **Redirect URLs** apuntando al dominio real de Vercel (y previews si se usan), p. ej. `https://eyesfx.vercel.app` y `https://eyesfx.vercel.app/*`.
2. En el frontend:
   - Añadir `auth.resetPasswordForEmail(email, { redirectTo: 'https://dominio/actualizar-contrasena' })` en `useAuth.ts`.
   - Añadir pantalla/formulario "Olvidé mi contraseña" en `PanelAcceso.tsx` que llame a esa función.
   - Añadir pantalla de actualización de contraseña (`updateUser`) accesible desde el enlace del correo.
3. Probar en entorno preview de Vercel: registro → confirmación de correo → login → olvido de contraseña → restablecimiento.

### Riesgo
La configuración de SMTP y las URLs de redirección se hacen en paneles externos (Supabase Dashboard, Vercel). No ejecutar sin aprobación explícita del usuario.

## 2. Variables de entorno de Vercel

Configurar solo claves públicas del lado del cliente:

| Variable | Origen | Nota |
|----------|--------|------|
| `VITE_SUPABASE_URL` | Supabase Dashboard → Settings → API | URL pública del proyecto |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Supabase Dashboard → Settings → API | Anon / publishable key, segura para exponer en el navegador |

**Nunca** subir `VITE_SUPABASE_SERVICE_ROLE_KEY` ni secretos al frontend ni al repositorio. Los secretos se gestionan en `.env.local` local (no se sube) y en la configuración de Vercel.

## 3. Cabeceras de seguridad (vercel.json)

`vercel.json` ya existe con:
- Rewrite SPA: `/(.*)` → `/index.html` (necesario para enrutamiento por URL/hash y recarga en pantallas internas).
- `X-Content-Type-Options: nosniff`
- `X-Frame-Options: DENY`
- `Referrer-Policy: strict-origin-when-cross-origin`
- `Permissions-Policy` restrictiva (cámara, micrófono, geolocalización, pago, USB desactivados).
- `Strict-Transport-Security: max-age=63072000; includeSubDomains; preload`
- `Content-Security-Policy` que permite:
  - `connect-src`: `'self'`, `https://api.binance.com`, `https://*.supabase.co`, `wss://stream.binance.com:9443`, `wss://fstream.binance.com`
  - `script-src 'self'`, `style-src 'self' 'unsafe-inline'`, `img-src 'self' data:`, `font-src 'self' data:`
  - `frame-ancestors 'none'`, `base-uri 'self'`, `form-action 'self'`, `object-src 'none'`

### Si se agregan nuevos orígenes externos
Actualizar la CSP de `vercel.json` y probar en preview antes de publicar en main para no bloquear WebSockets de Binance ni llamadas a Supabase.

## 4. Publicación
Cada `git push` a `main` se publica automáticamente en Vercel. Antes de push:
1. `npm test` debe pasar.
2. `npm run build` debe pasar.
3. `npm run lint` debe pasar (0 errores).
4. No ejecutar commit ni push sin aprobación del usuario.

## 5. Archivos retirados en esta revisión (sin impacto en datos)
- `src/data/useCarteraSpot.ts` (restos de Spot v1, sin importadores)
- `src/ui/TarjetaPrecio.tsx` (sin importadores)
- `src/App.css` (sin importadores desde src)
- `src/assets/vite.svg`, `src/assets/react.svg`, `src/assets/hero.png` (assets de plantilla Vite sin uso)

No se tocaron las claves `crypto-demo:...` de localStorage ni los nombres de tablas de Supabase.
