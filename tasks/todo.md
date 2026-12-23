# Tareas: platform

Plan: [plan.md](plan.md) · Spec: [SPEC-platform.md](../spec/SPEC-platform.md)

Cada tarea termina con un commit en `feat/platform` y una explicación de qué se hizo y por qué.

## Fase 1: Base

### [x] T1: Actualizar Node y preparar la rama (S)
Instalar Node 24, crear la rama y guardar en git los specs y el borrado del proyecto anterior.

- **Aceptación:**
  - [x] `node --version` da 24.x y `.nvmrc` fija esa versión.
  - [x] Existe la rama `feat/platform` con los documentos y el borrado en commits separados.
  - [x] El spec refleja las versiones aprobadas en el plan.
- **Verificar:** `node --version`, `git log --oneline` y `git status`.
- **Depende de:** nada
- **Archivos:** `.nvmrc`, `.gitattributes`, `spec/SPEC-platform.md`

### [x] T2: App mínima con Vite, React y TypeScript (M)
Crear a mano la configuración mínima, sin plantilla, para que cada archivo tenga una explicación.

- **Aceptación:**
  - [x] `npm run dev` sirve la app en `localhost:5173`.
  - [x] TypeScript está en modo `strict`, y `typecheck` falla con un error de tipos provocado.
  - [x] `npm run build` genera `dist/`.
- **Verificar:** `npm run typecheck`, `npm run build` y abrir la app en el navegador.
- **Depende de:** T1
- **Archivos:** `package.json`, `vite.config.ts`, `tsconfig.json`, `index.html`, `src/main.tsx`, `src/app/App.tsx`

### [x] T3: Vitest y pantalla de bienvenida con Tailwind (M)
Primer ciclo de TDD: escribir el test, verlo fallar y hacer la pantalla.

- **Aceptación:**
  - [x] El test busca el título "Balón de Oro" por su rol y falla antes de crear la pantalla.
  - [x] La pantalla se ve bien a 375 px de ancho y usa el token `--color-gold`.
- **Verificar:** `npm test` y captura en el navegador a tamaño móvil.
- **Depende de:** T2
- **Archivos:** `src/app/App.test.tsx`, `src/app/App.tsx`, `src/test/setup.ts`, `src/index.css`, `vite.config.ts`

### Control A
- [x] `npm test`, `npm run typecheck` y `npm run build` pasan.
- [x] La pantalla de bienvenida se ve en el navegador sin errores de consola.

## Fase 2: Calidad y base de datos

### [x] T4: ESLint, Prettier y comando `check` (M)
- **Aceptación:**
  - [x] `npm run lint` falla con un `any` y con un hook mal usado, y pasa al quitarlos.
  - [x] `npm run format:check` pasa en Windows con archivos LF.
  - [x] `npm run check` encadena lint, formato, tipos, tests y build.
- **Verificar:** provocar los dos errores de lint, deshacerlos y ejecutar `npm run check`.
- **Depende de:** T3
- **Archivos:** `eslint.config.js`, `.prettierrc.json`, `.prettierignore`, `package.json`

### [x] T5: Supabase en local (M)
Sin `supabase link`: no hay conexión con el proyecto real.

- **Aceptación:**
  - [x] `npm run db:start` arranca y Studio abre en `localhost:54323`.
  - [x] `npm run db:reset` termina sin errores.
  - [x] `npm run db:test` ejecuta y pasa un test pgTAP trivial.
- **Verificar:** los tres comandos, abrir Studio y parar con `npm run db:stop`.
- **Depende de:** T2 y Docker Desktop arrancado
- **Archivos:** `supabase/config.jsonc`, `supabase/seed.sql`, `supabase/tests/smoke.test.sql`, `package.json`

### [x] T6: Playwright en viewport móvil (S)
- **Aceptación:**
  - [x] `npm run test:e2e` levanta la preview solo y comprueba el título en un viewport de móvil.
  - [x] El test falla si hay errores en la consola del navegador (comprobado provocando uno).
- **Verificar:** `npm run test:e2e`.
- **Depende de:** T4
- **Archivos:** `playwright.config.ts`, `e2e/home.spec.ts`, `.gitignore`, `package.json`

### Control B
- [x] En un clon limpio, `npm ci`, `npm run check` y `npm run test:e2e` pasan.
- [x] Revisión contigo antes de publicar nada.

## Fase 3: Publicación

### [x] T7: Workflow de CI (S)
- **Aceptación:**
  - [x] Se ejecuta en cada PR y en cada push a `main`, con la versión de Node de `.nvmrc`.
  - [x] Tiene dos jobs en paralelo: `check` y `e2e`.
  - [x] El token del workflow solo tiene permiso de lectura.
- **Verificar:** revisar el YAML. La ejecución real se comprueba en T9.
- **Depende de:** T6
- **Archivos:** `.github/workflows/ci.yml`

### [x] T8: README y `.env.example` (S)
- **Aceptación:**
  - [x] El README explica qué es, los requisitos y los comandos, sin restos del proyecto anterior.
  - [x] `.env.example` tiene solo valores de ejemplo y `git check-ignore .env` confirma que `.env` se ignora.
- **Verificar:** seguir el README paso a paso en un clon limpio.
- **Depende de:** T5 y T7
- **Archivos:** `README.md`, `.env.example`

### [ ] T9: Push y PR (S) — pide permiso
- **Aceptación:**
  - [ ] El diff completo está revisado y no contiene secretos.
  - [ ] La PR está abierta y la CI en verde.
- **Verificar:** estado de la CI en GitHub.
- **Depende de:** T8 y tu permiso
- **Archivos:** ninguno

### [ ] T10: Vercel (S) — pide permiso y tu login
- **Aceptación:**
  - [ ] El proyecto de Vercel está conectado al repo de GitHub.
  - [ ] La URL desplegada muestra la pantalla de bienvenida, y una ruta inventada no da 404.
- **Verificar:** abrir la URL en el navegador y desde tu móvil.
- **Depende de:** T9, tu login en Vercel y tu permiso
- **Archivos:** `vercel.json`, solo si hace falta

### Control final
- [ ] Todos los criterios de éxito de `SPEC-platform.md` están marcados.
- [ ] Merge a `main`, con tu permiso.
- [ ] El spec pasa a estado "implementado" y empieza el spec de `identity`.
