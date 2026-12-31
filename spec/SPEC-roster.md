# Spec: roster — V1

Estado: **implementado** (2026-12-31)
Módulo: `roster` (ver [capability-map.md](capability-map.md)). Depende de: `groups`

## Objetivo

Que cada persona del grupo tenga su carta, con foto, nombre y posición, y que también la tengan los
amigos que juegan sin cuenta. Es lo que necesita `matches` para montar una alineación.

**Historias:**

- Como jugador, pongo mi foto y mi posición, y veo cómo queda mi carta.
- Como jugador, corrijo mi nombre si lo escribí mal al unirme.
- Como admin, añado a un amigo que viene a jugar pero no quiere cuenta.
- Como admin, cuando ese amigo se anima, le mando un enlace y conserva su ficha.
- Como admin, corrijo el nombre o quito la foto de alguien si hace falta.

## Lo que se simplifica respecto al modelo aprobado

La invitación por WhatsApp deja sin sentido dos campos previstos en el modelo:

| Campo | Decisión | Motivo |
|---|---|---|
| `players.email` | **No se crea** | Servía para vincular la cuenta con la ficha. Ahora lo hace el enlace. Así no se guardan emails de personas que no han entrado nunca |
| `players.nickname` | **No se crea** | Hay un solo nombre, el que ven tus amigos. Cada uno escribe su nombre o su apodo |

## Las fotos

La carta enseña la foto dentro del peto. Con una foto normal, se cuela el fondo.

| Opción | A favor | En contra |
|---|---|---|
| A. Foto tal cual, encuadrada | Lo más simple | Se ve la pared o el coche de detrás |
| **B. Quitar el fondo en el propio móvil** | Aspecto de cromo. Gratis. La foto original no sale del móvil | Se descargan unos 3,5 MB la primera vez, solo a quien pone foto. El recorte falla a veces en el pelo o con mala luz |
| C. Servicio externo que recorta | El mejor recorte | Se paga por foto y se envían fotos de tus amigos a otra empresa |

**Se elige B, con A como salida:** la app quita el fondo, enseña la carta y deja elegir entre "Sin
fondo" y "Con fondo". Si el móvil no puede recortar, se sigue con la foto tal cual.

- Se usa [MediaPipe](https://ai.google.dev/edge/mediapipe/solutions/vision/image_segmenter), de
  Google, con licencia Apache 2.0. Los archivos se sirven desde nuestra web, sin llamar a Google.
- **Lo primero es una prueba técnica** con fotos reales. Si el recorte no convence, se queda en A y
  no se añade el paquete.
- La foto se reduce en el móvil antes de subirla, a unos 600 px y menos de 500 KB. Al rehacerla se
  pierden los datos ocultos, como el lugar donde se hizo.

**Encuadre a mano** (añadido el 2026-12-31, tras usarlo con fotos reales):

- La app propone un encuadre con la frente, el pelo y los hombros dentro del hueco del peto.
- **Un dedo mueve la foto y dos la amplían,** sobre la propia carta. También hay una barra de tamaño y
  se puede mover con las flechas del teclado, para quien no pueda hacer el gesto.
- La foto se puede llevar más allá de su borde, para que quepa la cabeza si se hizo muy justa. Lo que
  falta deja ver el fondo de la carta. Sin fondo no se nota; con fondo se ve el corte.
- El recorte se repite con el encuadre final, así que se guarda lo mismo que se ve.
- **"Volver a centrarla"** recupera el encuadre de la app.
- Solo se guarda la foto ya encuadrada: para cambiar el encuadre otro día hay que elegirla otra vez.

## Cambios en el modelo de datos

Recogidos en la revisión 5 de [data-model.md](data-model.md).

**Columnas nuevas en `players`:**

| Columna | Para qué |
|---|---|
| `preferred_position` | `GK`, `DEF`, `MID` o `FWD`. Opcional |
| `photo_path` | Dónde está la foto. Vacío = iniciales |

**Tabla nueva `player_invites`,** para dar su ficha a un invitado:

| Columna | Para qué |
|---|---|
| `player_id` | Clave primaria: un solo enlace vivo por ficha |
| `token`, `expires_at`, `created_by`, `created_at` | Como en `group_invites`. 7 días de vida |

**Almacén de fotos `fotos`,** en Supabase Storage. Es **privado**: solo los miembros del grupo pueden
ver sus fotos, con enlaces que caducan. Admite imágenes de hasta 500 KB.

## Invitados y enlace personal

1. El admin añade a "Rubén" con su nombre y su posición. Ya se le puede alinear.
2. Cuando Rubén quiere cuenta, el admin toca **"Invitar a Rubén"** y se lo manda por WhatsApp.
3. Rubén toca el enlace, entra y **se queda con esa ficha**, con todo su historial.

- **El enlace personal sirve una sola vez** y solo para esa ficha.
- **Por qué no elegir tu nombre de una lista** al unirse con el enlace del grupo: cualquiera podría
  quedarse con la ficha de otro. Con el enlace personal decide el admin, que sabe a quién se lo manda.
- Si Rubén usa por error el enlace del grupo, la app ve que el nombre ya existe y le dice que pida
  el suyo.
- Si ya se había unido con otra ficha, el enlace personal la sustituye. Desde `matches`, solo si esa
  otra ficha no tiene partidos.

## Funciones de la base de datos

| Función | Quién | Qué hace |
|---|---|---|
| `update_player(ficha, nombre, posición)` | Su dueño o un admin | Cambia nombre y posición. No toca nada más |
| `set_player_photo(ficha, ruta)` | Su dueño. Un admin, en invitados | Pone la foto |
| `clear_player_photo(ficha)` | Su dueño o un admin | Quita la foto |
| `add_guest(grupo, nombre, posición)` | Admin | Crea una ficha sin cuenta |
| `renew_player_invite(ficha)` | Admin | Crea el enlace personal. Solo para fichas activas sin cuenta |
| `preview_player_invite(token)` | Quien tenga el enlace y sesión | Nombre del grupo y de la ficha |
| `claim_player(token)` | Quien tenga el enlace y sesión | Se queda con la ficha y gasta el enlace |

Dar de baja y readmitir a un invitado usa las funciones que ya existen.

## Pantallas

Siguen [design.md](design.md).

| Ruta | Qué enseña |
|---|---|
| `/g/:grupo` | La plantilla, con foto y posición, por líneas. Los invitados llevan la marca "Invitado" |
| `/g/:grupo/fichas/:ficha` | La carta en grande. Si es tuya o eres admin: editar nombre, posición y foto |
| `/g/:grupo/fichas/nueva` | Solo admin: añadir un invitado |
| `/ficha/:token` | "Tus amigos te guardan esta ficha", con la carta y "Es mía" |

- **La carta** se construye aquí como componente, con la silueta y las capas de la guía de estilo.
  `matches` la reutilizará en el campo.
- **Aviso suave** en el grupo si te falta la foto o la posición, que se puede cerrar.
- **Estados:** foto demasiado grande o que no es una imagen, recortando, subiendo, sin conexión y
  enlace que ya no sirve. Si falla la subida, la foto elegida no se pierde.

## Tech Stack

| Paquete nuevo | Para qué |
|---|---|
| `@mediapipe/tasks-vision` | Quitar el fondo en el móvil. Solo se descarga al poner una foto |

## Testing Strategy

| Nivel | Qué cubre |
|---|---|
| pgTAP | Cada función, con quien puede y con quien no. Ver, subir y borrar fotos de otro grupo falla |
| Vitest | La carta con y sin foto, los formularios y el reparto por líneas |
| Playwright | Poner una foto de prueba y verla desde otra cuenta. Añadir un invitado, mandarle su enlace y que se quede con la ficha |
| Manual | Hacer y elegir fotos en Android y en iPhone, con fondo y sin él |

En CI, el Supabase de los tests arranca también el almacén de fotos.

## Boundaries

Hereda los límites globales. Propios de este módulo:

- **Siempre:** la página de privacidad se actualiza, porque se empiezan a guardar fotos.
- **Preguntar antes:** aplicar en la nube las tablas y el almacén de fotos.
- **Nunca:** hacer público el almacén, ni enviar fotos a un servicio externo.

## Success Criteria

- [x] Poner foto y posición desde el móvil lleva menos de 1 minuto (sin cronometrar).
- [x] La carta se ve bien con foto sin fondo, con fondo y sin foto.
- [x] La foto se mueve y se amplía con los dedos, y la frente cabe entera.
- [x] Una foto no se puede abrir desde otro grupo ni sin sesión, tampoco con su dirección exacta.
- [x] La foto subida no lleva los datos ocultos de la original.
- [x] Un miembro solo cambia su ficha. Un admin, además, la de los demás, según la tabla de funciones.
- [x] Un admin añade un invitado en menos de 20 segundos (sin cronometrar).
- [x] Un invitado se queda con su ficha con el enlace personal, que después ya no sirve.
- [x] Quien no pone foto no descarga nada del recorte.
- [x] Funciona en Android y en iPhone, con foto de la cámara y de la galería.
- [x] `npm run check`, los tests pgTAP y los E2E pasan en CI.

## Out of Scope (Deferred)

- Estadísticas en la carta: van en `player-cards`, V2.
- Peto dorado del líder: necesita `standings`.
- Retocar a mano la silueta del recorte: se valora tras usarlo.
- Salirse de un grupo y borrar la cuenta: van en `player-profile`.

## Decisiones del autor (2026-12-30)

- **Fotos: opción B**, quitar el fondo en el móvil, con la foto tal cual como alternativa.
- **Enlace personal** para dar su ficha a un invitado.
- **Un solo nombre**, sin apodo aparte ni email.
