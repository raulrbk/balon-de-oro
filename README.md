# Balón de Oro ⚽🏆

App para grupos de amigos que juegan al fútbol: registrar partidos, votar al MVP y llevar
el ranking anual que decide el Balón de Oro. Pensada para el móvil.

> **Estado:** en construcción. Está lista la base técnica (módulo `platform`), y todavía no
> hay funcionalidad de producto. Web: <https://balon-de-oro-two.vercel.app>

## Tecnologías

React · TypeScript · Vite · Tailwind CSS · Supabase (PostgreSQL) · Vitest · Playwright ·
GitHub Actions

## Requisitos

- [Node.js 24](https://nodejs.org)
- [Docker Desktop](https://www.docker.com/products/docker-desktop/), solo para la base de datos local

## Puesta en marcha

```bash
npm ci
npm run dev
```

La app se abre en `http://localhost:5173`.

## Comandos

| Comando | Qué hace |
|---|---|
| `npm run dev` | Servidor de desarrollo |
| `npm run check` | Lint, formato, tipos, tests y build. Se ejecuta antes de cada commit |
| `npm test` | Tests unitarios y de componentes (`npm run test:watch` los repite al guardar) |
| `npm run test:e2e` | Tests en el navegador, en formato móvil |
| `npm run format` | Da formato al código |
| `npm run db:start` / `db:stop` | Arranca o para Supabase en local. Panel en `http://localhost:54323` |
| `npm run db:reset` | Recrea la base de datos local con las migraciones y los datos de prueba |
| `npm run db:test` | Tests de la base de datos (pgTAP) |

La primera vez, `npm run test:e2e` necesita su navegador: `npx playwright install chromium`.
La primera ejecución de `npm run db:start` descarga varios GB de imágenes de Docker.

## Documentación

- [Mapa de módulos](spec/capability-map.md): qué se construye, en qué orden y con qué límites
- [Modelo de datos](spec/data-model.md): tablas, porqué de cada decisión y limitaciones
- [Guía de estilo](spec/design.md): colores, tipografía, cartas y pantallas aprobadas
- [Spec de `platform`](spec/SPEC-platform.md)
- [Plan](tasks/plan.md) y [tareas](tasks/todo.md) del módulo en curso
