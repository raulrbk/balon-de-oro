# Tareas: identity

Plan: [plan.md](plan.md) · Spec: [SPEC-identity.md](../spec/SPEC-identity.md)

Cada tarea termina con `npm run check` en verde, un commit en `feat/identity` y una explicación de
qué se hizo y por qué.

## Fase 1: Base

### [ ] T1: Colores y fuentes de Pachanga (S)
Pasar los colores y la tipografía de `design.md` a la app y retirar los provisionales.

- **Aceptación:**
  - [ ] Los colores de `design.md` existen como tokens de Tailwind y no queda ninguno provisional.
  - [ ] Barlow y Barlow Condensed se sirven desde la app, sin peticiones a otros dominios.
- **Verificar:** `npm run check`, captura a tamaño móvil y peticiones de red en el navegador.
- **Depende de:** nada
- **Archivos:** `package.json`, `src/index.css`, `src/main.tsx`, `src/app/App.tsx`

### [ ] T2: Cliente de Supabase y email con código en local (M)
- **Aceptación:**
  - [ ] Pedir acceso en local envía un email en español con 6 cifras y sin enlace, tanto la primera
        vez como las siguientes.
  - [ ] Si faltan las variables, la app lo dice al arrancar en lugar de fallar más tarde.
  - [ ] `.env.example` usa `VITE_SUPABASE_PUBLISHABLE_KEY`.
- **Verificar:** test del cliente, `npm run db:start` y leer los dos emails en Mailpit.
- **Depende de:** Docker Desktop abierto
- **Archivos:** `src/shared/lib/supabase.ts`, `supabase/config.jsonc`, `supabase/templates/codigo.html`, `.env.example`, `package.json`

### [ ] T3: Sesión, rutas protegidas y destino (M)
- **Aceptación:**
  - [ ] Sin sesión, una ruta interior lleva a "Entrar" y recuerda el destino.
  - [ ] Mientras se comprueba la sesión no parpadea la pantalla de entrar.
  - [ ] Un destino hacia otra web (`https://…`, `//…`, `/\…`) se ignora.
- **Verificar:** tests escritos antes que el código.
- **Depende de:** T1 y T2
- **Archivos:** `src/app/App.tsx`, `src/features/identity/session.tsx`, `src/features/identity/destination.ts` y sus tests

### Control A
- [ ] El código llega por email en local y las rutas interiores están protegidas.

## Fase 2: Entrar

### [ ] T4: Entrar con código (M)
Pantallas "Entrar", "Código" y "Dentro, sin grupo", con cerrar sesión.

- **Aceptación:**
  - [ ] Se entra con email y código, y se vuelve al destino guardado.
  - [ ] Cada error dice qué hacer: email no válido, código incorrecto o caducado, demasiados
        intentos y sin conexión.
  - [ ] "Enviar otro" espera 60 segundos y las pantallas se manejan con teclado.
- **Verificar:** tests de cada estado y prueba manual en local a tamaño móvil.
- **Depende de:** T3
- **Archivos:** `src/features/identity/` (`SignInPage`, `CodePage`, `NoGroupPage`, `errors.ts`, `auth.ts`) y sus tests

### [ ] T5: E2E del acceso y CI (M)
- **Aceptación:**
  - [ ] Un test entra leyendo el código en Mailpit, recarga y sigue dentro.
  - [ ] Otro abre una ruta interior sin sesión, entra y acaba en esa ruta.
  - [ ] Tras cerrar sesión, "atrás" no enseña una pantalla interior.
  - [ ] El job de E2E de la CI levanta Supabase antes de los tests.
- **Verificar:** `npm run test:e2e` en local. La CI se comprueba en T8.
- **Depende de:** T4
- **Archivos:** `e2e/login.spec.ts`, `e2e/home.spec.ts`, `playwright.config.ts`, `.github/workflows/ci.yml`

### [ ] T6: Entrar con Google (S)
- **Aceptación:**
  - [ ] El botón lleva a Google con el flujo PKCE y vuelve a la app.
  - [ ] Cancelar en Google vuelve a "Entrar" con un mensaje claro.
- **Verificar:** tests con Google simulado. El acceso real se prueba en T10.
- **Depende de:** T4
- **Archivos:** `src/features/identity/auth.ts`, `src/features/identity/SignInPage.tsx` y sus tests

### [ ] T7: Sin conexión (S)
- **Aceptación:**
  - [ ] Con la sesión guardada, perder la red avisa y no manda a "Entrar", aunque el token haya
        caducado.
  - [ ] Al volver la red, el aviso desaparece y la sesión se renueva sola.
- **Verificar:** E2E que corta la red y caduca el token. Abrir la app instalada sin red llega con `pwa`.
- **Depende de:** T5
- **Archivos:** `src/features/identity/session.tsx`, `src/app/OfflineNotice.tsx`, `e2e/offline.spec.ts`

### Control B
- [ ] En un clon limpio pasan `npm run check` y `npm run test:e2e`.
- [ ] Pruebas las pantallas en local y das el visto bueno.

## Fase 3: Publicación

### [ ] T8: Push y PR (S) — pide permiso
- **Aceptación:**
  - [ ] El diff está revisado y no contiene secretos.
  - [ ] README actualizado, PR abierta y CI en verde.
- **Verificar:** estado de la CI en GitHub.
- **Depende de:** T5, T6, T7 y tu permiso
- **Archivos:** `README.md`

### [ ] T9: Cuentas en la nube (M) — las creas tú, con guía
- **Aceptación:**
  - [ ] Proyecto de Supabase nuevo, en Europa, con las plantillas, códigos de 6 cifras y las
        direcciones permitidas.
  - [ ] Google Cloud y el Gmail de la app conectados. Sus claves solo están en el panel de Supabase.
  - [ ] Vercel tiene la dirección y la clave pública de Supabase.
- **Verificar:** la web de prueba de la PR deja entrar con Google y con código.
- **Depende de:** T8 y tus cuentas
- **Archivos:** ninguno

### [ ] T10: Prueba con móviles reales y merge (S) — pide permiso
- **Aceptación:**
  - [ ] Merge a `main`, con tu permiso, y web real funcionando.
  - [ ] Una persona ajena a tu equipo de Supabase entra con Google y con código, y con el mismo
        email acaba en la misma cuenta.
  - [ ] Un enlace abierto desde WhatsApp deja entrar en Android y en iPhone.
- **Verificar:** en los móviles, con la lista de criterios del spec.
- **Depende de:** T9
- **Archivos:** ninguno

### Control final
- [ ] Todos los criterios de éxito de `SPEC-identity.md` están marcados.
- [ ] El spec pasa a "implementado" y empieza el de `groups`, con la tabla de invitaciones.
