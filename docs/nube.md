# Cuentas y ajustes en la nube

Qué hay que configurar fuera del repo para que el acceso funcione en la web publicada. Aquí no se
apunta ninguna contraseña ni clave secreta: van solo en el panel que las pide.

| Pieza | Valor |
|---|---|
| Proyecto de Supabase | `balon-de-oro` (`xmsiyushoacwhudxqktp`), Fráncfort, plan gratuito |
| Web real | `https://balon-de-oro-two.vercel.app` |
| Vuelta desde Google | `https://xmsiyushoacwhudxqktp.supabase.co/auth/v1/callback` |

## 1. Supabase: direcciones permitidas

En [URL Configuration](https://supabase.com/dashboard/project/xmsiyushoacwhudxqktp/auth/url-configuration):

- **Site URL:** `https://balon-de-oro-two.vercel.app`
- **Redirect URLs**, las dos:
  - `https://balon-de-oro-two.vercel.app/entrar`
  - `https://*-raulcasadodev-4467.vercel.app/entrar` (webs de prueba de cada PR)

Por qué: Supabase solo devuelve a la gente a direcciones de esta lista. Así nadie puede usar el
acceso para mandarla a otra web.

## 2. Supabase: correo de la app

Antes, en el Gmail creado para la app: activar la verificación en dos pasos y crear una
[contraseña de aplicación](https://myaccount.google.com/apppasswords).

En [SMTP](https://supabase.com/dashboard/project/xmsiyushoacwhudxqktp/auth/smtp), activar el SMTP propio:

| Campo | Valor |
|---|---|
| Sender email | El Gmail de la app |
| Sender name | `Balón de Oro` |
| Host | `smtp.gmail.com` |
| Port | `465` |
| Username | El Gmail de la app |
| Password | La contraseña de aplicación, sin espacios. No la contraseña normal |

## 3. Supabase: email con el código

En [Email Templates](https://supabase.com/dashboard/project/xmsiyushoacwhudxqktp/auth/templates), cambiar
**dos** plantillas, *Confirm sign up* y *Magic link or OTP*, con lo mismo:

- **Subject:** `{{ .Token }} es tu código de Balón de Oro`
- **Body:** el contenido de [codigo.html](../supabase/templates/codigo.html)

En [Providers → Email](https://supabase.com/dashboard/project/xmsiyushoacwhudxqktp/auth/providers):

- **Email OTP length:** `6`
- **Email OTP expiration:** `3600`
- **Confirm email:** activado. Sin esto, cualquiera podría entrar con un email que no es suyo.

## 4. Google: botón de entrar

En [Google Cloud](https://console.cloud.google.com/auth/overview), con la cuenta del Gmail de la app:

1. Crear un proyecto llamado `Balon de Oro` y configurar la app, de tipo **External**.
2. En [Data Access](https://console.cloud.google.com/auth/scopes), solo `openid`, `userinfo.email` y
   `userinfo.profile`. Pedir más obligaría a pasar una revisión de Google.
3. En [Clients](https://console.cloud.google.com/auth/clients), crear uno de tipo **Web application**:
   - **Authorized JavaScript origins:** `https://balon-de-oro-two.vercel.app`
   - **Authorized redirect URIs:** `https://xmsiyushoacwhudxqktp.supabase.co/auth/v1/callback`
4. No hace falta apuntar **Test users** ni publicar para que entre la gente. Google
   [exceptúa](https://support.google.com/cloud/answer/15549945) a las apps que solo piden nombre, email
   y perfil. Si algún día se pide otro permiso, la excepción deja de valer.
5. Opcional, tras el merge: rellenar en [Branding](https://console.cloud.google.com/auth/branding) la
   página principal, `https://balon-de-oro-two.vercel.app`, y la política de privacidad,
   `https://balon-de-oro-two.vercel.app/privacidad`, y pulsar **Publish app** en
   [Audience](https://console.cloud.google.com/auth/audience).
6. Copiar el *Client ID* y el *Client Secret* en
   [Supabase → Providers → Google](https://supabase.com/dashboard/project/xmsiyushoacwhudxqktp/auth/providers) y activarlo.

## 5. Vercel: conexión con Supabase

Dos variables, en *Production* y *Preview*. Las dos son públicas:

- `VITE_SUPABASE_URL`: `https://xmsiyushoacwhudxqktp.supabase.co`
- `VITE_SUPABASE_PUBLISHABLE_KEY`: la clave `sb_publishable_…` del proyecto

Se leen al compilar, así que un cambio no se nota hasta el siguiente despliegue.
