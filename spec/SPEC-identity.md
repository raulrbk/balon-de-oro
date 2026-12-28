# Spec: identity — V1

Estado: **implementado** (2026-12-28)
Módulo: `identity` (ver [capability-map.md](capability-map.md)). Depende de: `platform`

## Objetivo

Que una persona del grupo entre en la app desde el móvil en menos de un minuto, sin inventarse
una contraseña, y siga dentro la próxima vez que la abra.

**Historias:**

- Como jugador, entro con mi email o con Google y no tengo que recordar ninguna contraseña.
- Como jugador, abro la app al día siguiente y sigo dentro.
- Como cualquiera, puedo cerrar sesión, por ejemplo en un móvil prestado.
- Como persona que entra por primera vez, veo qué tengo que hacer aunque aún no esté en un grupo.

Este módulo **no crea tablas**. Los grupos y los admins llegan en `groups`, y la vinculación con
la ficha de jugador, en `roster`.

## Lo que condiciona el diseño

Comprobado en la documentación de Supabase el 2026-12-24:

1. **El correo incluido en Supabase no sirve para tus amigos.** Solo envía a miembros del equipo
   del proyecto y con un límite muy bajo por hora. Para enviar a otras personas hace falta un
   servicio de correo propio ([documentación](https://supabase.com/docs/guides/auth/auth-smtp)).
2. **Las claves `anon` se retiran a principios de 2027.** Se usan ya las nuevas
   `sb_publishable_…` ([documentación](https://supabase.com/docs/guides/getting-started/api-keys)).
3. **El mismo email puede llevar un enlace o un código de 6 cifras**
   ([documentación](https://supabase.com/docs/guides/auth/auth-email-passwordless)).

## Propuesta de acceso

| Opción | A favor | En contra |
|---|---|---|
| Enlace mágico (lo previsto en el mapa) | Un toque | El enlace se abre en el navegador, no en la app instalada, así que la sesión puede quedar en otro sitio. Algunos correos abren los enlaces solos y los gastan |
| **Código de 6 cifras por email** | Funciona igual en el navegador y en la app instalada | Hay que copiar 6 cifras. Necesita servicio de correo |
| **Entrar con Google** | Un toque, gratis y sin enviar correos | Requiere cuenta de Google y configurar un proyecto en Google Cloud |

**Se propone Google como botón principal y el código por email como alternativa.** Las dos dan un
email verificado, que es lo que `roster` necesita para vincular la ficha. Si una persona usa las
dos con el mismo email, debe acabar en la misma cuenta.

**Correo sin dominio propio** (decisión del autor, 2026-12-24: el dominio llega si la app se abre al
público). Los códigos se envían con una cuenta de Gmail creada solo para la app, usando una
contraseña de aplicación. Vale para ~20 personas que entran una vez, pero tiene un tope diario de
envíos y algún código puede acabar en spam. Google como botón principal reduce los envíos.

## Sin conexión

El modo offline **no depende de cómo se entra**. Entrar siempre necesita internet, con cualquier
método. Después, la sesión queda guardada en el móvil. Reparto:

| Qué | Dónde |
|---|---|
| Abrir la app sin conexión no cierra la sesión: avisa y se recupera sola al volver la red | `identity` |
| Abrir la app instalada y ver los últimos datos cargados (ranking, partidos, alineación) | `pwa`, V1 |
| No perder un resultado a medio rellenar si se va la cobertura | `matches`, V1 |
| Crear partidos o votar sin conexión y sincronizar después | V2: hay que resolver conflictos entre dos admins, y el plazo del voto lo decide el servidor |

## Enlaces de invitación

La invitación por WhatsApp se diseña en `groups` y `roster` (aprobada; la tabla
nueva se enseña antes de `groups`). Lo que toca aquí es que el acceso **no pierda el destino**: quien abre un enlace de
invitación sin sesión entra con Google o con código y vuelve a esa invitación, no a la portada.

- El destino solo puede ser una ruta de la propia app. Un enlace manipulado no puede mandar a otra web.
- Google bloquea su acceso dentro de navegadores incrustados en otras apps
  ([documentación](https://developers.googleblog.com/2021/06/upcoming-security-changes-to-googles-oauth-2.0-authorization-endpoint.html)).
  Hay que probar el enlace desde WhatsApp en Android y en iPhone. El código por email es la alternativa.

## Pantallas

Siguen [design.md](design.md).

1. **Entrar:** nombre de la app, botón "Entrar con Google", campo de email y botón "Enviar código".
2. **Código:** a qué email se envió, campo de 6 cifras, "Entrar", "Enviar otro" (con cuenta atrás)
   y "Cambiar email".
3. **Dentro, sin grupo:** saluda, explica que hay que pedir al admin que añada ese email y enseña
   con qué email se ha entrado. Lleva "Cerrar sesión". El módulo `groups` la sustituirá.
4. **Privacidad** (`/privacidad`): se lee sin entrar. Explica qué se guarda y cómo borrarlo, y Google la
   pide para publicar la app en su panel. Cada módulo que guarde datos nuevos la actualiza.

**Estados que deben existir:** cargando la sesión, enviando, código incorrecto, código caducado,
demasiados intentos, sin conexión y ventana de Google cerrada. Cada mensaje dice qué hacer.

El campo del código usa `autocomplete="one-time-code"` y teclado numérico.

## Tech Stack

Dependencias nuevas, que se aprueban con este spec:

| Paquete | Para qué |
|---|---|
| `@supabase/supabase-js` | Cliente de Supabase: acceso y sesión |
| `react-router` | Rutas y pantallas protegidas |
| `@fontsource/barlow` y `@fontsource/barlow-condensed` | Fuentes servidas desde la propia app |

React Query se añade en `groups`, cuando haya datos que consultar.

## Estructura

```
src/app/                    → rutas, y qué se enseña con y sin sesión
src/features/identity/      → pantallas de acceso, sesión y mensajes de error
src/shared/lib/supabase.ts  → cliente único. Falla al arrancar si faltan las variables
src/index.css               → colores y tipografía definitivos de design.md
supabase/config.jsonc       → acceso por email y Google, y plantillas
supabase/templates/         → email con el código, en español
```

## Cambios en lo que ya existe

- `VITE_SUPABASE_ANON_KEY` pasa a llamarse `VITE_SUPABASE_PUBLISHABLE_KEY` en `.env.example`.
- La pantalla de bienvenida se sustituye por la de entrar.
- El job de tests de base de datos en CI, previsto aquí, pasa a `groups`, que crea las primeras tablas.

## Testing Strategy

| Nivel | Qué cubre |
|---|---|
| Vitest | Validación del email y del código, traducción de errores y qué pantalla toca con cada estado de sesión |
| Playwright | Acceso completo con código contra el Supabase local, leyendo el correo de prueba en Mailpit. La sesión sobrevive a una recarga. Cerrar sesión protege las rutas |
| Manual | Google, en la web publicada. Su pantalla no se automatiza |

En CI, el job de E2E levanta Supabase antes de los tests.

## Boundaries

Hereda los límites globales. Propios de este módulo:

- **Siempre:** decir lo mismo exista o no el email, para no revelar quién usa la app.
- **Preguntar antes:** crear el proyecto de Supabase en la nube, el de Google Cloud y la cuenta de
  correo. Las cuentas y las contraseñas las crea y las escribe el autor.
- **Nunca:** guardar la clave de Google o la del correo en el repo ni en una variable `VITE_*`,
  porque esas acaban en el navegador. Van en el panel de Supabase.

## Success Criteria

- [x] Con un email cualquiera, en local, se entra con el código en menos de 1 minuto.
- [x] Un código incorrecto o caducado explica qué hacer y deja pedir otro.
- [x] La sesión sigue activa tras recargar y tras cerrar y abrir el navegador.
- [x] Abrir la app sin conexión con la sesión iniciada no obliga a volver a entrar, aunque haya pasado
      más de una hora.
- [x] Quien abre una ruta interior sin sesión vuelve a esa ruta tras entrar, con Google y con código.
- [x] Un destino que apunta a otra web se ignora.
- [x] Un enlace a la app abierto desde WhatsApp permite entrar, en Android y en iPhone.
- [x] Sin sesión no se llega a ninguna pantalla interior, ni escribiendo la dirección a mano.
- [x] Cerrar sesión funciona y el botón "atrás" no devuelve a una pantalla interior.
- [x] En la web publicada, entra con Google una persona que no es del equipo de Supabase.
- [x] En la web publicada, esa persona también entra con el código por email.
- [x] Entrar con Google y con código usando el mismo email lleva a la misma cuenta.
- [x] Las pantallas se manejan con teclado y cumplen el contraste de `design.md`.
- [x] La política de privacidad se lee sin entrar y está enlazada desde el acceso.
- [x] `npm run check` y los E2E pasan en CI.

## Out of Scope (Deferred)

- Contraseñas, Apple y otros proveedores: más mantenimiento sin una necesidad clara.
- Límite de abusos con CAPTCHA: se valora si la app se abre a desconocidos.
- Borrar la cuenta desde la app: de momento se pide por email. Se especifica con `player-profile`.

## Decisiones del autor (2026-12-24)

- **Google y código por email.** Los códigos se envían con una cuenta de Gmail solo para la app.
- **Sin dominio propio en esta versión.** Se añadirá si la app se lanza al público.
- **Proyecto de Supabase nuevo y vacío.** El anterior, `Balon_de_lata`, no se toca. El plan gratuito
  permite dos proyectos activos y pausa los que tienen poca actividad durante 7 días
  ([documentación](https://supabase.com/docs/guides/platform/free-project-pausing)).
- **Invitación por enlace de WhatsApp.** `data-model.md` se revisa, con la tabla nueva, antes de
  empezar `groups`.
- **Página de privacidad adelantada** (2026-12-28), con el Gmail de la app como contacto.
