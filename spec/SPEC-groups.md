# Spec: groups — V1

Estado: **implementado** (2026-12-30)
Módulo: `groups` (ver [capability-map.md](capability-map.md)). Depende de: `identity`

## Objetivo

Que una persona cree su grupo en menos de un minuto y meta dentro a sus amigos con un solo mensaje
de WhatsApp, sin pedirle el email a nadie. Y que ningún grupo vea nada de otro.

**Historias:**

- Como organizador, creo un grupo y quedo como admin.
- Como admin, envío una invitación al chat de WhatsApp y la anulo si se escapa a quien no debe.
- Como amigo, toco el enlace, entro, escribo mi nombre y ya estoy en el grupo.
- Como admin, nombro a otro admin y saco a quien no debería estar.
- Como persona con dos grupos, cambio de uno a otro sin que se mezclen.

## Cambios en el modelo de datos

Es el primer módulo con tablas. Están recogidos en la revisión 4 de [data-model.md](data-model.md).

### Tabla nueva: `group_invites`

| Columna | Tipo | Para qué |
|---|---|---|
| `group_id` | `uuid`, clave primaria y foránea | Un solo enlace vivo por grupo. Crear otro sustituye al anterior |
| `token` | `text`, único | Lo que va en el enlace. 128 bits al azar, imposible de adivinar |
| `expires_at` | `timestamptz` | 7 días desde que se crea |
| `created_by` | `uuid` | Quién lo creó |
| `created_at` | `timestamptz` | Cuándo |

- **Una fila por grupo**, y no un historial: anular es borrarla y renovar es sustituirla. Así no puede
  quedar un enlace antiguo vivo por descuido.
- **El token se guarda tal cual**, no cifrado, para que el admin pueda volver a enviar el mismo
  enlace. Solo lo leen los admins del grupo, caduca y se puede anular.

### `players` la crea este módulo, y no `roster`

Estar en un grupo **es** tener una ficha en él. Sin fichas, el enlace no podría meter a nadie y este
módulo no se podría probar entero.

| Módulo | Qué aporta a `players` |
|---|---|
| `groups` | `id`, `group_id`, `display_name`, `user_id`, `is_active`, `created_at` |
| `roster` | `nickname`, `email`, `preferred_position`, `avatar_url`, invitados sin cuenta y elegir una ficha que ya existía |

Reglas de la base de datos:

- Una cuenta tiene como mucho una ficha por grupo.
- No hay dos nombres iguales entre los activos de un grupo, sin distinguir mayúsculas. Con dos
  "Dani" nadie sabría a quién votar.

### Las demás tablas, como estaban aprobadas

`groups` (`id`, `name`, `created_by`, `created_at`) y `group_admins` (`group_id`, `user_id`).

## Funciones de la base de datos

Las escrituras pasan por funciones que comprueban los permisos. Desde la app no hay `insert`,
`update` ni `delete` directo sobre ninguna tabla.

| Función | Quién | Qué hace |
|---|---|---|
| `create_group(nombre, tu_nombre)` | Cualquiera con sesión | Crea el grupo, te hace admin y crea tu ficha, todo o nada. Máximo 5 grupos creados por cuenta |
| `rename_group(grupo, nombre)` | Admin | Cambia el nombre |
| `renew_invite(grupo)` | Admin | Crea un enlace de 7 días y anula el anterior |
| `revoke_invite(grupo)` | Admin | Anula el enlace |
| `preview_invite(token)` | Cualquiera con sesión y el enlace | Devuelve **solo** el nombre del grupo y si ya estás dentro |
| `join_group(token, tu_nombre)` | Cualquiera con sesión y el enlace | Crea tu ficha. Repetirlo no duplica nada |
| `set_group_admin(ficha, sí/no)` | Admin | Nombra o quita un admin. El grupo nunca se queda sin ninguno |
| `remove_member(ficha)` | Admin | Quita el acceso a esa persona. La ficha se da de baja, no se borra, para no romper el historial |
| `readmit_member(ficha)` | Admin | Devuelve el acceso a una persona expulsada |

- **Un enlace inválido, caducado o anulado da la misma respuesta**, para no dar pistas.
- **Quien fue expulsado no vuelve con el enlace** por su cuenta: lo tiene que readmitir un admin.
- `is_group_member` e `is_group_admin` viven en un esquema `private`, que la API no publica.
- **Permisos explícitos** en cada migración: `anon` no puede leer ni ejecutar nada. No se confía en
  los permisos por defecto de Supabase, que [están cambiando](https://supabase.com/docs/guides/api/securing-your-api).

## Pantallas

Siguen [design.md](design.md).

| Ruta | Qué enseña |
|---|---|
| `/` | Lleva al último grupo que abriste. Sin grupos: "Crear un grupo" y cómo entrar con una invitación |
| `/grupos/nuevo` | Nombre del grupo y tu nombre |
| `/g/:grupo` | Nombre, lista de miembros y, si eres admin, "Invitar por WhatsApp" |
| `/g/:grupo/ajustes` | Solo admin: cambiar nombre, enlace, admins y expulsar |
| `/unirse/:token` | "Te han invitado a **Los del jueves**", tu nombre y "Unirme" |

- **Invitar por WhatsApp:** crea el enlace si no hay uno vivo y abre WhatsApp con el mensaje escrito.
  Tú eliges el chat y lo envías. Al lado, "Copiar enlace" para cualquier otra app.
- **Mensaje:** `Únete a Los del jueves en Balón de Oro: https://…/unirse/…`
- **Vista previa del enlace** en WhatsApp: título, frase e imagen de la app. Es igual para todos los
  grupos y no enseña el nombre.
- **Tu nombre** viene relleno con el de Google, si entraste así, y se puede cambiar.
- **Cambiar de grupo:** un selector en la cabecera, solo si tienes más de uno.
- **Antes de expulsar, anular el enlace o quitar un admin**, la app pide confirmación y dice qué pasará.
- **Estados:** cargando, sin conexión, enlace que ya no sirve, ya estás dentro, nombre repetido,
  grupo que no existe o no es tuyo (misma respuesta en los dos casos).

## Tech Stack

| Paquete nuevo | Para qué |
|---|---|
| `@tanstack/react-query` | Pedir datos, guardarlos en memoria y refrescarlos. Muy demandado en ofertas de React |

Los tipos de TypeScript de la base de datos se generan con la CLI de Supabase, sin paquetes nuevos.

## Comandos nuevos

| Comando | Qué hace |
|---|---|
| `npm run db:types` | Genera los tipos de TypeScript a partir de la base de datos local |

## Estructura

```
supabase/migrations/          → tablas, funciones, permisos y RLS
supabase/tests/               → tests pgTAP de aislamiento y de cada función
supabase/seed.sql             → dos grupos de prueba, solo en local
src/shared/lib/database.types.ts → tipos generados, no se editan a mano
src/features/groups/          → pantallas, consultas y mensajes de error
```

## Testing Strategy

| Nivel | Qué cubre |
|---|---|
| pgTAP | Aislamiento: miembro de A, admin de A, miembro de A y B, sin grupo y anónimo, cada uno contra los datos del otro grupo. Cada función, con quien puede y con quien no |
| Vitest | Pantallas, mensajes de error y el enlace de WhatsApp bien escrito |
| Playwright | Un admin crea un grupo e invita, otra persona entra con el enlace y aparece en la lista. Otra más, sin invitación, no ve nada |
| Manual | Enviar el enlace por WhatsApp y ver la vista previa en Android y en iPhone |

En CI, el job que ya levanta Supabase ejecuta también los tests pgTAP y comprueba que los tipos
generados están al día.

## Boundaries

Hereda los límites globales. Propios de este módulo:

- **Siempre:** cada tabla nueva lleva RLS, permisos explícitos y un test de aislamiento en el mismo commit.
- **Siempre:** la página de privacidad se actualiza en este módulo, porque se empiezan a guardar
  nombres y a qué grupo pertenece cada persona.
- **Preguntar antes:** aplicar las migraciones al Supabase de la nube. Se enseña antes la lista de
  cambios con `--dry-run`.
- **Nunca:** escribir el token de una invitación en registros ni en mensajes de error.

## Success Criteria

- [x] Crear un grupo desde el móvil lleva menos de 1 minuto.
- [x] Desde el enlace hasta estar dentro del grupo, con Google, lleva menos de 1 minuto.
- [x] Un miembro de A no puede leer ni escribir ninguna fila de B, tampoco llamando a la API a mano.
- [x] Sin sesión no se puede leer ni ejecutar nada.
- [x] Un miembro que no es admin no puede invitar, expulsar, nombrar admins ni ver el token.
- [x] Un enlace caducado, anulado o inventado no deja entrar y no revela si el grupo existe.
- [x] Quien ya está dentro y vuelve a tocar el enlace va a su grupo, sin duplicarse.
- [x] Una persona expulsada deja de ver el grupo y no puede volver con el mismo enlace.
- [x] Un grupo nunca se queda sin admin.
- [x] Con dos grupos, se puede cambiar de uno a otro y la app recuerda el último.
- [x] La vista previa del enlace se ve bien en WhatsApp, en Android y en iPhone.
- [x] `npm run check`, los tests pgTAP y los E2E pasan en CI.

## Out of Scope (Deferred)

- Invitados sin cuenta y quedarse con una ficha que ya tenía partidos: van en `roster`.
- Borrar un grupo y salirse de uno: se piden por email. Se valora con `player-profile`.
- Que el admin apruebe cada entrada: el enlace ya caduca, se anula y se puede expulsar.
- Enlaces personales o con número máximo de usos: más complejidad sin una necesidad clara.
- Envío automático de WhatsApp: exige una cuenta de empresa y se paga por mensaje.

## Decisiones del autor (2026-12-28)

- **Solo los admins invitan**, porque el enlace da acceso al grupo.
- **Máximo de 5 grupos creados por cuenta.** No limita a cuántos te puedes unir.
- **`players` se crea en este módulo**, con lo básico.
