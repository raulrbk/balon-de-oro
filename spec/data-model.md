# Modelo de datos — V1

Estado: **aprobado (revisión 6)** (2026-12-31).
Cada tabla la crea el módulo que es su "dueño", con su propia migración.

## Historial de decisiones del autor (2026-12-21)

| # | Respuesta | Efecto en el esquema |
|---|---|---|
| R2 | La app servirá a **varios grupos** y hay que poder comprobar que funciona | `groups` y `group_admins`. Cada dato pertenece a un grupo y la RLS aísla los grupos. El aislamiento se demuestra con tests pgTAP |
| R2 | Sí se apuntan **goles en propia** | `match_players.own_goals` y `seasons.pts_own_goal` |
| R2 | El voto MVP **no** se puede cambiar | No hay política `update` ni `delete` en `mvp_votes` |
| R2 | Plazo de votación de 48 h | `seasons.voting_hours` vale 48 por defecto |
| R3 | El **portero rotativo** se activa **por equipo y partido** | `match_teams.rotating_keeper` |
| R3 | El partido va en **dos fases**: antes se hace la alineación y después el resultado, que abre la votación | `matches.status` pasa de `scheduled` a `played`. El marcador y el cierre de la votación valen `null` hasta jugarse |
| R3 | Formatos de **5 y 7** (el 11 en el futuro), **7 por defecto** | `matches.format` con un `check in (5, 7)`. Para añadir el 11 basta con ampliar el `check` |
| R3 | Las formaciones son una **lista cerrada con muchas opciones**, dependen del portero rotativo y en el futuro podrán ser personalizadas | Catálogo en una **tabla** `formations`, no en un enum, preparada para formaciones de grupo más adelante |
| R3 | Posiciones **por líneas** | `position in ('GK', 'DEF', 'MID', 'FWD')` |
| R3 | Hay **suplentes** | `match_players.is_substitute`. Los suplentes no ocupan casilla |
| R3 | Los equipos tienen **nombre**, por defecto "A" y "B" | `match_teams.name` |
| R3 | Las cartas de la alineación muestran foto, nombre y posición | `players.photo_path` y `players.preferred_position`. Las cartas con medias siguen en la V2 |
| R4 | Se invita con un **enlace de WhatsApp** que caduca a los 7 días. Solo lo hacen los admins | Tabla `group_invites`, con un enlace vivo por grupo |
| R4 | Estar en un grupo es tener una ficha en él | `players` la crea `groups` con lo básico, y `roster` la amplía |
| R4 | Máximo de **5 grupos creados** por cuenta | Lo comprueba `create_group` |
| R5 | **Un solo nombre** por ficha, sin apodo ni email | `players` se queda con `display_name`. La cuenta se vincula con un enlace, no con el email |
| R5 | Un invitado recupera su ficha con un **enlace personal** | Tabla `player_invites`, de un solo uso |
| R5 | Las fotos se guardan **sin fondo** si la persona quiere, y solo las ve su grupo | `players.photo_path` y el almacén privado `fotos` |
| R6 | La temporada **la abre y la cierra un admin** cuando quiere, sin ir atada al año | `seasons.started_at` y `closed_at` sustituyen a `year` e `is_active`. Una sola sin cerrar por grupo |
| R6 | Cerrada no se toca, pero la **última se puede reabrir** | Lo comprueban `update_season` y `reopen_season` |

## Diagrama

```mermaid
erDiagram
    AUTH_USERS ||--o{ PLAYERS : "vincula (opcional, una vez por grupo)"
    AUTH_USERS ||--o{ GROUP_ADMINS : "administra"
    GROUPS ||--|{ GROUP_ADMINS : "tiene"
    GROUPS ||--o{ PLAYERS : "plantilla"
    GROUPS ||--o| GROUP_INVITES : "enlace vivo"
    PLAYERS ||--o| PLAYER_INVITES : "enlace personal"
    GROUPS ||--o{ SEASONS : "temporadas"
    SEASONS ||--o{ MATCHES : "contiene"
    MATCHES ||--|{ MATCH_TEAMS : "2 equipos"
    FORMATIONS ||--o{ MATCH_TEAMS : "usa"
    MATCH_TEAMS ||--o{ MATCH_PLAYERS : "convocados"
    PLAYERS ||--o{ MATCH_PLAYERS : "juega"
    MATCHES ||--o{ MVP_VOTES : "recibe"
    PLAYERS ||--o{ MVP_VOTES : "vota / es votado"

    GROUPS { uuid id PK
        text name
        uuid created_by FK }
    GROUP_ADMINS { uuid group_id PK,FK
        uuid user_id PK,FK }
    GROUP_INVITES {
        uuid group_id PK,FK
        text token "único, 128 bits"
        timestamptz expires_at "7 días"
        uuid created_by FK
        timestamptz created_at
    }
    PLAYERS {
        uuid id PK
        uuid group_id FK
        text display_name
        uuid user_id FK "null = invitado"
        text preferred_position "GK|DEF|MID|FWD, opcional"
        text photo_path "almacén privado fotos"
        boolean is_active
    }
    PLAYER_INVITES {
        uuid player_id PK,FK
        text token "único, un solo uso"
        timestamptz expires_at "7 días"
        uuid created_by FK
        timestamptz created_at
    }
    SEASONS {
        uuid id PK
        uuid group_id FK
        text name "único por grupo"
        timestamptz started_at
        timestamptz closed_at "null = abierta, una por grupo"
        int pts_win
        int pts_draw
        int pts_goal
        int pts_assist
        int pts_own_goal
        int pts_clean_sheet
        int pts_mvp
        int min_attendance "0 a 100 %"
        int voting_hours "48"
    }
    FORMATIONS {
        text id PK "p.ej. f7-gk-3-2-1"
        smallint format "5 | 7"
        boolean fixed_keeper
        smallint def
        smallint mid
        smallint fwd
        text label "3-2-1"
    }
    MATCHES {
        uuid id PK
        uuid group_id FK
        uuid season_id FK
        date played_on
        smallint format "5 | 7"
        text status "scheduled | played"
        int score_a "null hasta jugarse"
        int score_b "null hasta jugarse"
        timestamptz voting_closes_at "null hasta jugarse"
        text notes
        uuid created_by FK
    }
    MATCH_TEAMS {
        uuid match_id PK,FK
        char team PK "A | B"
        text name "por defecto A / B"
        boolean rotating_keeper
        text formation_id FK
    }
    MATCH_PLAYERS {
        uuid match_id PK,FK
        uuid player_id PK,FK
        char team FK "A | B"
        boolean is_substitute
        text position "GK|DEF|MID|FWD; null si suplente"
        smallint slot "orden dentro de la línea"
        int goals
        int assists
        int own_goals
    }
    MVP_VOTES {
        uuid match_id PK,FK
        uuid voter_id PK,FK
        uuid voted_id FK
        timestamptz created_at
    }
```

**Lo derivado son vistas, no tablas:** `season_standings`, `mvp_results`, `top_scorers`
(Pichichi), `best_keepers` (Zamora) y `player_stats`.

## Flujo del partido y estados

```
  [crear]                        [registrar resultado]          [plazo vence]
 ─────────►  scheduled  ──────────────────────────────►  played ─────────────► votación cerrada
             · equipos, nombres, formación              · marcador, goles,      · el MVP puntúa
             · portero rotativo sí/no                     asistencias, propia
             · alineación + suplentes                   · voting_closes_at =
             · editable                                   now() + voting_hours
             · NO cuenta en el ranking                  · se abre la votación
             · se puede borrar                          · cuenta en el ranking
```

| Acción (solo admin del grupo) | RPC | Reglas que comprueba la base de datos |
|---|---|---|
| Crear el partido y la alineación | `create_match(...)` | Exactamente 2 equipos. Formación del mismo formato que el partido. `fixed_keeper` coherente con `rotating_keeper`. Casillas por línea ≤ las que tiene la formación. Todos los jugadores son del grupo y están activos |
| Editar la alineación | `update_lineup(...)` | Solo mientras el partido esté `scheduled`. Mismas reglas que al crearlo |
| Registrar el resultado | `record_result(...)` | Solo desde `scheduled`. Marcadores ≥ 0. Fija `voting_closes_at` y pasa a `played` |
| Corregir un resultado ya jugado | `record_result(...)` | Permitido para el admin. **No reabre** la votación. Ver limitaciones |
| Votar MVP (cualquier miembro) | `cast_vote(...)` | Partido `played` y votación abierta. Votante y votado convocados, incluidos los suplentes. No te puedes votar a ti mismo. Un voto definitivo |

## Formaciones (catálogo inicial)

Es una tabla de datos cargada por una migración. **Cambiar o añadir formaciones es un
`insert`, no un cambio de código.**

- **Con portero fijo:** las líneas suman `formato − 1` y la casilla `GK` se muestra.
- **Con portero rotativo:** las líneas suman el `formato` completo y la casilla `GK` no se muestra.

| Formato | Portero fijo (DEF-MED-DEL) | Portero rotativo (DEF-MED-DEL) |
|---|---|---|
| 7 | 3-2-1 · 2-3-1 · 3-1-2 · 2-2-2 · 1-3-2 · 2-1-3 · 3-3-0 · 1-4-1 | 3-3-1 · 3-2-2 · 2-3-2 · 4-2-1 · 2-4-1 · 3-1-3 · 2-2-3 |
| 5 | 2-1-1 · 1-2-1 · 2-2-0 · 1-1-2 · 3-1-0 | 2-1-2 · 2-2-1 · 1-2-2 · 3-1-1 · 1-3-1 |

Un `check` sobre `def + mid + fwd = format − (fixed_keeper ? 1 : 0)` impide cargar
formaciones imposibles.

**Formaciones personalizadas en el futuro:** se añade a la tabla `formations` una columna
`group_id` (null = catálogo global; con valor = formación propia del grupo). No hay que
migrar los partidos existentes.

## Tablas, dueño y porqué

| Tabla | Módulo | Decisión | Porqué |
|---|---|---|---|
| `auth.users` | identity | La gestiona Supabase | El login, las sesiones y los tokens ya están resueltos y auditados |
| `groups` | groups | Es el "inquilino" del que cuelga todo | Varios grupos en la misma app sin verse entre sí |
| `group_admins` | groups | Tabla aparte, no una columna `role` en `players` | Un jugador edita su propio perfil. Con el rol en su fila podría hacerse admin él mismo |
| `group_invites` | groups | Una fila por grupo, no un historial | Renovar sustituye y anular borra: no queda un enlace antiguo vivo por descuido. Solo la leen los admins |
| `players` | groups (base) y roster (resto) | Una fila por **persona y grupo**, con `user_id` opcional | Permite invitados sin cuenta. Una cuenta puede estar en varios grupos con estadísticas separadas |
| `player_invites` | roster | Un enlace por ficha sin cuenta, de un solo uso | Decide el admin, que sabe a quién se lo manda. Elegir de una lista dejaría quedarse con la ficha de otro |
| `players.photo_path` | roster | La ruta, no una dirección pública | El almacén es privado: la foto se pide con un enlace que caduca |
| `players.preferred_position` | roster | Opcional, por líneas | En la alineación se sugiere colocar al jugador en su posición natural |
| `players.is_active` | roster | Dar de baja en lugar de borrar | Borrar rompería el historial. La baja lo oculta de las alineaciones nuevas |
| `seasons` | seasons | Pesos de puntuación como columnas, por grupo y temporada | Columnas con tipo, con `check` y fáciles de leer. Cada grupo tiene su fórmula |
| `seasons.closed_at` | seasons | Una fecha, no un booleano ni un año | Vacía es abierta. Dice también cuándo se cerró, y permite temporadas que cruzan el año |
| `formations` | matches | **Tabla de catálogo**, no un enum ni una lista en el código | La lista se amplía sin desplegar código y queda preparada para formaciones de grupo |
| `matches.status` | matches | Dos estados, `scheduled` y `played` | Es el flujo real: alineación antes y resultado después. Un partido sin jugar no cuenta en el ranking ni se vota |
| `matches.format` | matches | `check in (5, 7)` | Añadir el 11 es ampliar el `check` y cargar sus formaciones |
| `matches` (marcador) | matches | El marcador **se guarda**, no se suma | Puede haber goles no atribuidos. La UI avisa si no cuadra con goles + goles en propia del rival |
| `match_teams` | matches | Tabla propia (2 filas por partido), no columnas en `matches` | Nombre, formación y portero rotativo son datos **de cada equipo**. Con columnas `team_a_*` / `team_b_*` se duplicaría todo |
| `match_players.team` | matches | Clave foránea compuesta `(match_id, team) → match_teams` | Un jugador solo puede estar en un equipo que exista en ese partido |
| `match_players.position` + `slot` | matches | La línea más el orden dentro de ella. `null` si es suplente | Basta para dibujar la alineación como cartas en el campo. Un índice único impide dos titulares en la misma casilla |
| `match_players.is_substitute` | matches | Booleano | Un suplente está convocado: suma estadísticas y puede votar y ser votado |
| `mvp_votes` | mvp-voting | La clave primaria `(match_id, voter_id)`, sin `update` ni `delete` | Un voto por persona y partido, definitivo, garantizado por la base de datos |

## Decisiones transversales

- **D1. Se deriva, no se almacena.** Ranking, Pichichi y Zamora salen de vistas, con una sola
  fuente de verdad. Solo cuentan los partidos `played`.
- **D2. Aislamiento entre grupos con RLS**, con `is_group_member(group_id)` e
  `is_group_admin(group_id)`. Se demuestra con tests (ver más abajo).
- **D3. `group_id` también en `matches`**, aunque se podría deducir de la temporada. Así las
  políticas son más simples. Una clave foránea compuesta impide apuntar a una temporada de otro grupo.
- **D4. Las RPC comprueban la coherencia:** mismo grupo, formato y formación compatibles, y
  transiciones de estado válidas. La UI ayuda, pero quien decide es la base de datos.
- **D5. Las escrituras de varias tablas son transaccionales.** `create_match` guarda el
  partido, sus dos equipos y la alineación de golpe, o no guarda nada.
- **D6. La portería a cero depende de cada equipo y partido:**
  - **Portero fijo:** solo se la lleva el titular en `GK`, que además cuenta para el **Zamora**.
  - **Portero rotativo:** se la llevan todos los convocados del equipo. No cuenta para el
    Zamora, porque no había un portero concreto.
  - **Zamora** es el portero fijo con menos goles encajados por partido, con un mínimo de partidos en `GK`.
- **D7. Anonimato del voto:** solo ves tu propio voto, los resultados son recuentos, con empate
  hay varios MVP y el MVP solo puntúa con la votación cerrada.
- **D8. Identificadores:** `uuid` en lo que se expone por URL. `text` legible en `formations`,
  porque es un catálogo estable.
- **D9. Borrados:**
  - Un partido `scheduled` se puede borrar (no se jugó).
  - Un partido `played` no se borra en V1, solo se corrige.
  - Un jugador con historial se da de baja, no se borra.
- **D10. Cada jugador edita solo su nombre, su foto y su posición natural.** La RLS decide qué
  *filas* se pueden tocar, pero no qué *columnas*. Con una política de "edita tu fila", un
  jugador podría cambiar también su `group_id` o su `user_id`. Por eso la edición pasa por
  funciones que no aceptan nada más.
- **D11. No se guardan emails en las tablas de la app.** Solo los tiene `auth.users`, que no se
  puede consultar desde fuera.
- **D12. Las escrituras pasan por funciones**, sin `insert`, `update` ni `delete` directo desde la
  app. Cada función comprueba quién la llama. Las tablas solo se leen, con RLS.
- **D13. Una persona expulsada conserva su ficha de baja.** Deja de ver el grupo y no puede volver
  con el enlace: la readmite un admin. Así no se rompe el historial.

## Supuestos confirmados por el autor (2026-12-23)

- **S1. Un suplente cuenta como partido jugado.** Cuenta para la asistencia y para las
  victorias, empates y derrotas de su equipo, y puede votar y ser votado.
- **S2. Se permiten equipos descompensados y casillas vacías.** Con 6 jugadores en una
  formación de 7 queda una casilla vacía. La UI avisa, pero se puede guardar.
- **S3. La alineación no se puede editar después del partido.** Si alguien jugó en otro
  puesto, se queda como se planificó. Lo que se corrige después es el resultado y las
  estadísticas, no la formación.

## Cómo se comprueba que varios grupos funcionan (tests pgTAP)

El seed de pruebas crea **dos grupos** con admin, miembros, un invitado, un partido
`scheduled` y otro `played` con votos, además de un usuario sin grupo.

| Usuario | Debe poder | No debe poder |
|---|---|---|
| Miembro de A | Leer A y votar en los partidos `played` de A en los que estuvo convocado | Ver **cualquier** fila de B, votar en un partido `scheduled`, escribir partidos |
| Admin de A | Crear y editar partidos, plantilla y temporadas de A | Escribir en B, convocar a un jugador de B, usar una formación de otro formato, editar la alineación de un partido `played` |
| Miembro de A y B | Ver los dos grupos por separado | Que las estadísticas se mezclen entre grupos |
| Sin grupo | Crear su propio grupo y ser su admin | Ver nada de A ni de B |
| Anónimo | — | Leer o escribir cualquier cosa |
| Cualquier miembro | Ver su voto y los recuentos, y editar su nombre, foto y posición natural | Cambiar su `group_id` o `user_id`, abrir fotos de otro grupo, ver quién votó a quién, cambiar su voto, votar fuera de plazo o sin estar convocado |

## Limitaciones conocidas

| Limitación | Impacto | Cómo se ampliaría |
|---|---|---|
| Solo **dos equipos** por partido | No sirve para partidos de 3 equipos | Quitar el `check` de `team` y repensar las victorias. Coste medio |
| Solo **fútbol 5 y 7** | El 11 no está disponible | Ampliar el `check` y cargar sus formaciones. Coste bajo |
| Solo **formaciones del catálogo** | Nadie puede crear la suya | Columna `group_id` en `formations` y una UI para crearlas. Coste bajo |
| Posiciones **por líneas** | No se distingue un lateral de un central | Subposiciones dentro de cada línea. Coste medio |
| **Sin cambios de minuto** | No se sabe quién entró ni cuándo. Un suplente cuenta como jugado | Tabla `substitutions`. Coste medio |
| **Portero fijo sustituido** | La portería a cero va al titular en `GK` aunque lo cambiaran | Se arreglaría con los cambios de minuto |
| El anonimato es **a nivel de app** | Quien tenga acceso al panel de Supabase puede ver los votos | Criptografía. No compensa para grupos de amigos |
| Cambiar los pesos es **retroactivo** | Se recalcula toda la temporada abierta. La app avisa antes | Guardar los pesos en cada partido |
| **Sin historial de correcciones** | Corregir un resultado no deja rastro ni reabre la votación | `audit_log` con un trigger |
| **No hay superadmin** y **cualquiera crea grupos**, hasta 5 por cuenta | Hay que moderar desde el panel de Supabase | Rol de plataforma |
| Quien tenga el **enlace de invitación** puede entrar | Si se reenvía fuera del grupo, entra un desconocido | Caduca, se anula y se expulsa. Se podría exigir la aprobación de un admin |
| El voto MVP **no se corrige** | Un voto equivocado se queda así. Es una decisión del autor | Una política `update` mientras la votación esté abierta |
