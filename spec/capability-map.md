# Capability Map: Balón de Oro — V1

Estado: **aprobado (revisión 2)** (2026-12-23). La revisión 2 añade el
módulo `groups` (multi-grupo, ver [data-model.md](data-model.md)).

App multi-grupo. El primer grupo es de ~20 amigos que juegan al fútbol: registrar partidos, votar al
MVP y llevar un ranking anual que decide el Balón de Oro en la gala de fin de año.
Uso principal desde el móvil.

## Módulos

| Module id | Responsabilidad | Depende de | Versión |
|---|---|---|---|
| `platform` | Scaffold, tooling (lint, format, tests, CI), Supabase local, deploy | — | V1 |
| `identity` | Login con Google o código por email, sesión, logout | platform | V1 |
| `groups` | Crear grupo, admins por grupo, fichas básicas de los miembros, cambiar de grupo activo, enlace de invitación por WhatsApp, aislamiento RLS entre grupos | identity | V1 |
| `roster` | Plantilla completa: foto, posición, invitados sin cuenta y enlace personal para darles su ficha | groups | V1 |
| `seasons` | Temporadas por grupo que abre y cierra el admin, con pesos de puntuación configurables | groups | V1 |
| `matches` | Registrar partido + alineaciones, historial de partidos | roster, seasons | V1 |
| `mvp-voting` | Voto MVP anónimo, solo quien jugó, cierre por plazo | matches | V1 |
| `standings` | Ranking Balón de Oro, elegibilidad por asistencia, Pichichi, Zamora | matches, mvp-voting | V1 |
| `player-profile` | Perfil y estadísticas por jugador | standings | V1 |
| `pwa` | App instalable en el móvil (manifest, iconos, service worker) | platform | V1 |
| `player-cards` | Cartas estilo FIFA generadas a partir de stats | player-profile | V2 |
| `wrapped` | Resumen anual para la gala, en estilo "Gala" (ver [design.md](design.md)) | standings, mvp-voting | V2 |

Orden de construcción:
`platform → identity → groups → roster, seasons → matches → mvp-voting → standings → player-profile → pwa`

Los ids son estables: no se renombran durante la iniciativa. Cada módulo tiene su
spec en `spec/SPEC-<module-id>.md`, y este mapa es el índice.

## Criterios de éxito de la V1 (globales)

- Un admin registra un partido completo desde el móvil en < 2 minutos.
- ≥ 15 de 20 jugadores votan el MVP en al menos un partido de prueba.
- Ningún usuario puede ver quién votó a quién (verificado por tests de RLS).
- Un email que no está en la plantilla ni tiene una invitación válida no ve ningún dato.
- Un miembro de un grupo no puede ver ni escribir datos de otro grupo (verificado por tests de RLS).
- El grupo usa la app en 2–3 partidos reales y da el "listo".

## Límites globales (heredados por todos los módulos)

**Siempre**
- Pasar lint, typecheck y tests antes de cada commit.
- Commits pequeños, uno por tarea, con Conventional Commits (`feat:`, `fix:`, `test:`…).
- Explicar cada cambio y su porqué (el objetivo del proyecto incluye aprender).
- Validar toda entrada de formularios, en cliente y en base de datos (constraints/RLS).
- Cambios de esquema solo como migraciones nuevas en `supabase/migrations/`.

**Preguntar antes**
- Cambios de esquema, de RLS o de seguridad.
- Añadir dependencias.
- Desplegar, `git push`, merge a `main`.
- Cambiar la configuración de CI.
- Instalar herramientas en el sistema.

**Nunca**
- Subir secretos al repo (`.env` está en `.gitignore`).
- Tocar datos reales de Supabase (todo se prueba en local).
- Usar la clave `service_role` en el frontend.
- Desactivar RLS en ninguna tabla.
- Borrar o saltarse tests que fallan sin permiso.
- `git push --force`.

## Fuera de alcance (V2)
- `player-cards`: necesitan una temporada de datos para ser interesantes.
- `wrapped`: solo tiene sentido en la gala de final de 2027.
