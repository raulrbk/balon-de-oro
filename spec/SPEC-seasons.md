# Spec: seasons — V1

Estado: **propuesto** (2026-12-31)
Módulo: `seasons` (ver [capability-map.md](capability-map.md)). Depende de: `groups`

## Objetivo

Que cada grupo decida cuándo empieza y cuándo acaba su competición, y cuánto vale cada cosa. Es lo
que necesita `matches` para saber a qué temporada va un partido, y `standings` para sumar los puntos.

**Historias:**

- Como admin, empiezo la temporada con un toque y con unos puntos que ya funcionan.
- Como admin, cambio cuánto vale un gol si a mi grupo no le convence.
- Como jugador, miro cómo se puntúa sin tener que preguntarlo en el chat.
- Como admin, cierro la temporada antes de la gala, y ya no cambia nada.
- Como admin, empiezo la siguiente y conserva nuestros puntos.

Este módulo **no enseña ningún ranking**: todavía no hay partidos.

## Puntos de partida

| Qué | Puntos | Quién se los lleva |
|---|---|---|
| Victoria | 3 | Todo el equipo, también los suplentes |
| Empate | 1 | Los dos equipos, también los suplentes |
| Gol | 2 | Quien lo marca |
| Asistencia | 1 | Quien la da |
| Portería a cero | 2 | El portero, si es fijo. Todo el equipo, si el portero rota |
| MVP | 3 | Quien gana la votación. Si hay empate, todos los empatados |
| Gol en propia | -1 | Quien lo marca |

- **Mínimo para optar al premio:** jugar el 50 % de los partidos de la temporada.
- **Plazo para votar al MVP:** 48 horas.

El reparto de la portería a cero y de los suplentes ya estaba aprobado en
[data-model.md](data-model.md) (D6 y S1). Este módulo solo guarda los valores: los suma `standings`.

## Reglas

- **Una sola temporada abierta por grupo.** Lo garantiza la base de datos, aunque dos admins toquen
  el botón a la vez.
- **La empieza y la cierra un admin cuando quiere.** No va atada al año natural: sirve igual para
  enero-diciembre que para septiembre-junio.
- **La siguiente copia los puntos de la anterior.** La primera usa los de la tabla.
- **Cambiar los puntos afecta a toda la temporada**, también a lo ya jugado. La app lo avisa antes
  de guardar.
- **Cerrada, no se toca:** ni el nombre ni los puntos. Así el premio no cambia después de la gala.
- **Reabrir la última** es posible mientras no haya otra abierta, por si se cerró sin querer.
- **Los grupos que ya existen no cambian solos.** Su admin verá el botón para empezar la temporada.

## Cambios en el modelo de datos

La tabla `seasons` ya estaba prevista. Cambian estas columnas porque la temporada ya no va por años:

| Previsto | Ahora | Motivo |
|---|---|---|
| `year`, único por grupo | **No se crea** | Impediría una temporada de septiembre a junio, o dos en el mismo año |
| `is_active` | `closed_at`, vacío mientras está abierta | Dice lo mismo y, además, cuándo se cerró. Un solo dato no puede contradecirse |
| — | `started_at` | Para ordenar las temporadas y enseñar desde cuándo va cada una |
| `id` numérico | `uuid` | Irá en las direcciones de la web, como los demás (D8) |
| `min_attendance` decimal | Número entero de 0 a 100 | Es un porcentaje, y así se escribe y se lee |

**Tabla `seasons`:**

| Columna | Límites | Al empezar |
|---|---|---|
| `id`, `group_id`, `started_at`, `closed_at` | Una sola sin cerrar por grupo | Ahora, y sin cerrar |
| `name` | De 1 a 30 letras, sin repetir en el grupo | El año en curso, y se puede cambiar |
| `pts_win`, `pts_draw`, `pts_goal`, `pts_assist`, `pts_clean_sheet`, `pts_mvp` | De 0 a 20 | 3, 1, 2, 1, 2 y 3 |
| `pts_own_goal` | De -20 a 0 | -1 |
| `min_attendance` | De 0 a 100 | 50 |
| `voting_hours` | De 1 a 168, una semana | 48 |

Un valor 0 significa que eso no puntúa.

## Funciones de la base de datos

| Función | Quién | Qué hace |
|---|---|---|
| `start_season(grupo, nombre)` | Admin | Abre una temporada, con los puntos de la última o los de partida |
| `update_season(temporada, nombre, puntos, mínimo, plazo)` | Admin | Cambia los valores. Solo si está abierta |
| `close_season(temporada)` | Admin | La cierra |
| `reopen_season(temporada)` | Admin | Reabre la última, si no hay otra abierta |

Todos los miembros del grupo pueden leer sus temporadas. Nadie las escribe sin pasar por estas
funciones.

## Pantallas

Siguen [design.md](design.md).

| Ruta | Qué enseña |
|---|---|
| `/g/:grupo` | El nombre de la temporada, con enlace a su pantalla. Sin temporada: "Empezar la temporada" al admin, y "Aún no ha empezado la temporada" al resto |
| `/g/:grupo/temporada` | Cómo se puntúa, el mínimo de partidos y desde cuándo va. Debajo, las anteriores |
| `/g/:grupo/temporada/editar` | Solo admin: nombre, puntos, mínimo y plazo |

- **Empezar:** pide solo el nombre, ya relleno con el año. Los puntos se cambian después, si hace falta.
- **Cambiar los puntos:** botones grandes de menos y más, sin teclado.
- **Un ejemplo que se actualiza al tocar los puntos:** "Ganas, marcas 2 goles y das 1 asistencia:
  8 puntos". Es la forma más rápida de ver si los valores tienen sentido.
- **Cerrar pide confirmación** y dice qué pasará.
- **Estados:** cargando, sin conexión, sin temporada, nombre repetido, y otro admin que la ha
  empezado o cerrado mientras tanto.

## Lo que queda para otros módulos

| Módulo | Qué añade |
|---|---|
| `matches` | Un partido va siempre a la temporada abierta. No se puede cerrar con partidos sin resultado |
| `mvp-voting` | No se puede cerrar con una votación abierta. Cambiar el plazo solo afecta a los partidos siguientes |
| `standings` | Suma los puntos y calcula quién llega al mínimo |

## Tech Stack

Sin paquetes nuevos.

## Comandos

Los de siempre: `npm run dev`, `npm run check`, `npm run db:test`, `npm run db:types` y
`npm run test:e2e`.

## Estructura y estilo

```
supabase/migrations/          → tabla, funciones, permisos y RLS
supabase/tests/               → aislamiento y cada función
src/features/seasons/         → pantallas, consultas y sus tests
```

Mismo estilo que `groups` y `roster`: errores como claves que la app traduce, consultas con React
Query, y pantallas en español con identificadores en inglés.

## Testing Strategy

| Nivel | Qué cubre |
|---|---|
| pgTAP | Cada función, con quien puede y con quien no. Un miembro de otro grupo no ve ni toca nada. No caben dos temporadas abiertas. Valores fuera de límites. Una cerrada no cambia |
| Vitest | La pantalla de puntos, el ejemplo que se actualiza y los mensajes de error |
| Playwright | Un admin empieza la temporada, cambia los puntos y otra persona del grupo los ve. La cierra y empieza otra con los mismos puntos |
| Manual | El recorrido en Android y en iPhone |

## Boundaries

Hereda los límites globales. Propios de este módulo:

- **Siempre:** la tabla nueva lleva RLS, permisos explícitos y un test de aislamiento en el mismo commit.
- **Preguntar antes:** aplicar la migración en la nube. Se enseña antes la lista de cambios.
- **Nunca:** crear temporadas por nuestra cuenta en los grupos que ya existen, porque son datos reales.

La página de privacidad no cambia: aquí no se guarda ningún dato personal.

## Success Criteria

- [ ] Un admin empieza la temporada en menos de 15 segundos.
- [ ] Cualquier miembro ve cómo se puntúa en un toque desde el grupo.
- [ ] Un miembro que no es admin no puede empezar, cambiar, cerrar ni reabrir una temporada.
- [ ] Un miembro de A no puede leer ni tocar las temporadas de B.
- [ ] Un grupo nunca tiene dos temporadas abiertas, tampoco si dos admins la empiezan a la vez.
- [ ] Una temporada cerrada no se puede cambiar.
- [ ] La temporada nueva conserva los puntos de la anterior.
- [ ] Con dos grupos, cada uno tiene su temporada y sus puntos.
- [ ] `npm run check`, los tests pgTAP y los E2E pasan en CI.

## Out of Scope (Deferred)

- Puntuar otras cosas, como paradas o tarjetas: habría que apuntarlas en cada partido.
- Guardar los puntos en cada partido, para que un cambio no afecte a lo ya jugado: complica el
  ranking y es difícil de explicar. Se valora si algún grupo lo pide.
- Cerrar sola la temporada en una fecha: el admin elige el momento de la gala.
- Borrar una temporada: se puede cambiar el nombre mientras está abierta.
- Varias competiciones a la vez en un grupo: se puede crear otro grupo.

## Decisiones del autor (2026-12-31)

- **Puntos de partida**, con el gol en propia a -1.
- **El admin abre y cierra la temporada** cuando quiere.

## Preguntas abiertas

1. **Cambiar los puntos a mitad de temporada.** Propuesta: se puede, con un aviso, y se recalcula
   todo. La alternativa es bloquearlos tras el primer partido: más justo, pero no deja corregir unos
   puntos mal pensados.
2. **Reabrir la última temporada.** Propuesta: se puede. La alternativa es que cerrar sea definitivo.
3. **Empezar la temporada a mano.** Propuesta: la empieza el admin con un toque. La alternativa es
   que cada grupo nuevo nazca con una abierta: un paso menos, pero con un nombre que nadie eligió.
