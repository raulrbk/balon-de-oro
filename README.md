# Balón de Oro ⚽🏆

App para grupos de amigos que juegan al fútbol: registrar partidos, votar al MVP y llevar
el ranking anual que decide el Balón de Oro. Pensada para el móvil.

> **Estado:** en construcción. Ya se puede entrar con Google o con un código por email, crear
> grupos, invitar por WhatsApp, tener tu carta con foto y posición, y llevar temporadas con vuestros
> propios puntos. Los partidos llegan en los próximos módulos. Web: <https://balon-de-oro-two.vercel.app>

## Tecnologías

React · TypeScript · Vite · Tailwind CSS · Supabase (PostgreSQL y Storage) · MediaPipe · Vitest · Playwright ·
GitHub Actions

## Requisitos

- [Node.js 24](https://nodejs.org)
- [Docker Desktop](https://www.docker.com/products/docker-desktop/) abierto, para tener Supabase en tu PC

## Puesta en marcha

```bash
npm ci
cp .env.example .env
npm run db:start
npm run dev
```

La app se abre en `http://localhost:5173`. Para entrar, escribe cualquier email (o el de una
de las personas de prueba de [seed.sql](supabase/seed.sql)) y lee el código en el
buzón de pruebas, `http://localhost:54324`: ningún correo sale de tu PC. El botón de Google no
funciona en local, porque usa claves inventadas.

## Comandos

| Comando | Qué hace |
|---|---|
| `npm run dev` | Servidor de desarrollo |
| `npm run check` | Lint, formato, tipos, tests y build. Se ejecuta antes de cada commit |
| `npm test` | Tests unitarios y de componentes (`npm run test:watch` los repite al guardar) |
| `npm run test:e2e` | Tests en el navegador, en formato móvil. Necesita Supabase en local |
| `npm run format` | Da formato al código |
| `npm run db:start` / `db:stop` | Arranca o para Supabase en local. Panel en `http://localhost:54323` |
| `npm run db:reset` | Recrea la base de datos local con las migraciones y los datos de prueba |
| `npm run db:test` | Tests de la base de datos (pgTAP): permisos y aislamiento entre grupos |
| `npm run db:types` | Regenera los tipos de TypeScript tras cambiar una tabla o función |

La primera vez, `npm run test:e2e` necesita su navegador: `npx playwright install chromium`.
La primera ejecución de `npm run db:start` descarga varios GB de imágenes de Docker.

## Documentación

- [Mapa de módulos](spec/capability-map.md): qué se construye, en qué orden y con qué límites
- [Modelo de datos](spec/data-model.md): tablas, porqué de cada decisión y limitaciones
- [Guía de estilo](spec/design.md): colores, tipografía, cartas y pantallas aprobadas
- [Cuentas y ajustes en la nube](docs/nube.md)
- Specs: [`platform`](spec/SPEC-platform.md), [`identity`](spec/SPEC-identity.md),
  [`groups`](spec/SPEC-groups.md), [`roster`](spec/SPEC-roster.md) y
  [`seasons`](spec/SPEC-seasons.md)
- [Plan](tasks/plan.md) y [tareas](tasks/todo.md) del módulo en curso
