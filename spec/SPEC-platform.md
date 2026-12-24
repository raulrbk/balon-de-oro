# Spec: platform — V1

Estado: **implementado** (2026-12-24)
Módulo: `platform` (ver [capability-map.md](capability-map.md)). Depende de: —

## Objetivo

Dejar el proyecto listo para que cada módulo siguiente se pueda construir, probar
y desplegar sin preparar nada más. Debe quedar así:

- La app arranca y muestra una pantalla de bienvenida "Balón de Oro".
- La calidad se comprueba sola, en local y en CI.
- Hay un Supabase local funcionando para trabajar sin tocar los datos reales.
- Las herramientas elegidas son las más útiles para el perfil profesional del autor
  (mercado español y suizo).

Este módulo **no** contiene funcionalidad de producto: ni login, ni tablas, ni pantallas reales.

## Tech Stack

| Pieza | Herramienta | Versión |
|---|---|---|
| Runtime | Node.js LTS | 24.x (fijado en `.nvmrc`) |
| UI | React + React DOM | 19.x |
| Lenguaje | TypeScript, modo `strict` | 6.0.x (`typescript-eslint` aún no admite la 7) |
| Build/dev | Vite + `@vitejs/plugin-react` | 8.x |
| Estilos | Tailwind CSS + `@tailwindcss/vite` | 4.x |
| Lint | ESLint (flat config) + `typescript-eslint` + `eslint-plugin-react-hooks` + `eslint-plugin-react-refresh` | 10.x |
| Formato | Prettier + `eslint-config-prettier` | 3.x |
| Tests unitarios | Vitest + jsdom + Testing Library (`react`, `jest-dom`, `user-event`) | 5.x |
| Tests E2E | Playwright (Chromium, viewport móvil) | 1.x |
| Base de datos | Supabase CLI (dependencia de desarrollo de npm) + Docker Desktop | última |
| CI | GitHub Actions | — |
| Hosting | Vercel (ya existe `vercel.json` con rewrite SPA) | — |

Más adelante, cada módulo añade sus propias dependencias y las justifica en su spec
(`@supabase/supabase-js` en `identity`, el router y React Query cuando hagan falta).

## Commands

```
Instalar:        npm ci
Dev:             npm run dev              # vite, http://localhost:5173
Build:           npm run build            # tsc -b && vite build
Preview:         npm run preview          # sirve dist/ en :4173
Typecheck:       npm run typecheck        # tsc -b (los tsconfig llevan noEmit)
Lint:            npm run lint             # eslint .
Lint (arreglar): npm run lint -- --fix
Formato:         npm run format           # prettier --write .
Formato (CI):    npm run format:check     # prettier --check .
Tests:           npm test                 # vitest run
Tests (watch):   npm run test:watch       # vitest
E2E:             npm run test:e2e         # playwright test (levanta preview solo)
DB arrancar:     npm run db:start         # supabase start (requiere Docker)
DB parar:        npm run db:stop          # supabase stop
DB reset:        npm run db:reset         # supabase db reset (re-aplica migraciones + seed)
DB tests:        npm run db:test          # supabase test db (pgTAP)
Todo:            npm run check            # lint + format:check + typecheck + test + build
```

## Project Structure

```
.github/workflows/ci.yml   → CI: check + e2e en cada push y PR
e2e/                       → Tests Playwright (*.spec.ts)
public/                    → Estáticos (favicon; los iconos PWA llegan en `pwa`)
spec/                      → Mapa de módulos y specs por módulo
tasks/                     → plan.md y todo.md de cada módulo
supabase/
  config.jsonc             → Configuración del Supabase local
  migrations/              → Migraciones SQL (vacía en este módulo)
  tests/                   → Tests pgTAP (*.test.sql)
  seed.sql                 → Datos de prueba locales (nunca datos reales)
src/
  main.tsx                 → Punto de entrada
  app/                     → App raíz, providers y routing
  features/<module-id>/    → Código de cada módulo (componentes, hooks, api, tests)
  shared/ui/               → Componentes reutilizables
  shared/lib/              → Utilidades puras
  test/setup.ts            → Setup de Vitest (jest-dom)
  index.css                → Tailwind + tokens de tema
```

Los tests unitarios van **junto al código** (`Foo.tsx` → `Foo.test.tsx`). Los E2E van en `e2e/`.

## Code Style

- Componentes de función con export default por archivo de página o componente.
  Helpers con export con nombre.
- Archivos de componentes en `PascalCase.tsx`; hooks y utilidades en `camelCase.ts`.
- Nada de `any`. Tampoco `@ts-ignore` ni `eslint-disable` sin un comentario que explique por qué.
- La UI va en español. El código (nombres de variables y funciones) va en inglés.
  Los comentarios van en español y solo explican el porqué.
- Prettier: sin punto y coma, comillas simples, `printWidth` 100, trailing commas.
- Tailwind para estilos, sin CSS por componente. Los colores de marca se definen
  como tokens en `index.css` (`--color-gold`, etc.).

```tsx
// src/features/standings/PointsBadge.tsx
type Props = { points: number; eligible: boolean }

export default function PointsBadge({ points, eligible }: Props) {
  return (
    <span
      className={eligible ? 'font-bold text-gold' : 'text-muted'}
      aria-label={`${points} puntos${eligible ? '' : ', no elegible'}`}
    >
      {points}
    </span>
  )
}
```

## Testing Strategy

| Nivel | Herramienta | Dónde | Qué cubre |
|---|---|---|---|
| Unitario y componente | Vitest + Testing Library (jsdom) | `src/**/*.test.ts(x)` | Lógica pura y componentes. Se consulta por rol o texto, como lo haría un usuario |
| E2E | Playwright, Chromium con viewport móvil (Pixel 7) | `e2e/*.spec.ts` | Flujos completos contra `vite preview` |
| Base de datos | pgTAP vía `supabase test db` | `supabase/tests/*.test.sql` | RLS, RPCs y vistas. Empieza a usarse en `identity` |

En este módulo:

- Un test unitario de la pantalla de bienvenida: se ve el título "Balón de Oro".
- Un test E2E de humo: la home carga en el viewport móvil sin errores de consola.
- No hay umbral de cobertura en V1. Cada módulo define sus tests en su spec.

## Boundaries

Hereda los límites globales de [capability-map.md](capability-map.md). Propios de este módulo:

- **Preguntar antes:**
  - Actualizar Node a 24 LTS.
  - Instalar la lista de dependencias de arriba, que se aprueba con este spec.
  - Crear el workflow de CI.
  - Conectar o desplegar en Vercel.
- **Nunca:**
  - Conectar el Supabase local al proyecto real (`supabase link`) en este módulo.
  - Meter claves reales en `.env.example`.

## Success Criteria

- [x] `node --version` da 24.x.
- [x] `npm ci && npm run check` termina sin errores en un clon limpio.
- [x] `npm run dev` muestra "Balón de Oro" en `localhost:5173`, con Tailwind aplicado.
- [x] `npm test` ejecuta y pasa al menos 1 test unitario.
- [x] `npm run test:e2e` pasa el test de humo en viewport móvil.
- [x] `npm run lint` falla si se introduce un `any` o se rompe una regla de hooks
      (comprobado a mano una vez).
- [x] `npm run db:start` levanta Supabase local y el panel Studio abre en `localhost:54323`.
- [x] `npm run db:test` se ejecuta. Puede ser con 0 tests o con un test trivial `select plan(1)`.
- [x] El workflow de CI se ejecuta en un push o PR a GitHub y queda en verde.
- [x] `.env.example` documenta `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY` con valores
      de ejemplo. `.env` sigue ignorado por git.
- [x] El README se reescribe: qué es, requisitos (Node 24, Docker) y comandos.
- [x] Hay un deploy de Vercel con la pantalla de bienvenida, previa aprobación.

## Out of Scope (Deferred)

- Login, tablas y cualquier pantalla de producto: llegan desde `identity` en adelante.
- Job de tests de base de datos en CI: se añade en `identity`, cuando haya esquema.
- Umbral de cobertura: se decide cuando haya código real que medir.
- Manifest, iconos y service worker: llegan en `pwa`.
- Husky / lint-staged (hooks de git): son útiles, pero añaden dependencias. Quedan para V2.

## Decisiones (antes preguntas abiertas)

1. **Node 24 LTS** (al planificar se cambió la 22, que pierde soporte en abril de 2027). Lo instala Claude con
   `winget install -e --id OpenJS.NodeJS.24`.
2. **Vercel no está conectado.** Lo conecta Claude con la CLI de Vercel (`npx vercel`). El
   login en Vercel lo hace el autor en el navegador, porque Claude no introduce credenciales.
   El primer deploy sigue necesitando aprobación.
3. **El README se reescribe** en este módulo.

## Open Questions

- Ninguna propia de este módulo. El esquema de base de datos se decide en [data-model.md](data-model.md).
