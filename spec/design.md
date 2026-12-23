# Guía de estilo: Pachanga

Estado: **aprobada** (2026-12-23)

- **Figma:** [Balón de Oro](https://www.figma.com/design/BHX7BxLNm1rRUrgIG6GlwN), página "V1 aprobada"
- **Prototipo que se puede pulsar:** [lienzo de mockups](https://claude.ai/artifact/4nf5gezxwoZzFUQL1n8yRx) (privado del autor)

## La idea

La app es el campo y cada jugador es un **peto**, el que se reparte antes de una pachanga. El
césped ocupa la pantalla, los petos dan el color y el resto de la interfaz se queda en segundo
plano. Tiene que leerse bien al sol y manejarse con una mano.

Decisiones del autor:

- Colores e interfaz de "Pachanga", con el ranking por carriles.
- Alineación con sensación de profundidad y cartas coleccionables.
- El resumen anual (`wrapped`, V2) usará el estilo "Gala", en granate y dorado.

## Colores

| Token | Valor | Uso |
|---|---|---|
| `cesped` | `#1f7a4d` | Fondo principal |
| `cesped-sombra` | `#1a7046` | Franja alterna en fondos planos |
| `cesped-luz` | `#268a58` | Franja alterna del campo con profundidad |
| `noche` | `#10492e` | Cabecera de la alineación y pestañas sin elegir |
| `banquillo` | `#0b3420` | Bandeja de cartas |
| `tinta` | `#10261b` | Texto sobre claro, naranja y dorado. Bordes de las cartas |
| `tinta-suave` | `#3f5a4b` | Texto secundario sobre `papel` |
| `papel` | `#f7faf5` | Navegación, botón principal y pestaña elegida |
| `peto-a` | `#ff7a1a` | Equipo A |
| `peto-b` | `#14365f` | Equipo B en pestañas y ranking |
| `peto-b-carta` | `#1c4a86` | Equipo B en las cartas, más claro para que se vea la malla |
| `oro` | `#ffcf33` | Primer puesto del ranking. No se usa para nada más |

**Contraste** (mínimo 4,5:1 en texto normal y 3:1 desde 24 px):

- Blanco sobre `cesped` da 5,3 y `tinta` sobre `peto-a` da 6,1: ambos valen.
- **Nunca texto blanco sobre `peto-a`**: da 2,6.
- **Nada de texto pequeño blanco sobre `cesped-luz`**: da 4,3.
- El color nunca es la única pista. El equipo también se indica con su nombre.

## Tipografía

| Fuente | Peso | Uso |
|---|---|---|
| Barlow Condensed | 700 | Títulos (32 a 44 px), nombres de jugadores, equipos y puntos |
| Barlow | 500 a 700 | Todo lo demás. 16 px por defecto y 12 px como mínimo |

- Mayúscula solo en la primera letra. Las siglas `POR`, `DEF`, `MED` y `DEL` son la excepción.
- Las fuentes se sirven desde la propia app, sin llamar a Google.

## Forma y espacio

- Esquinas de 6 px en botones y pestañas. Los petos tienen su propia silueta.
- Margen lateral de 16 px. Separación de 8 px entre elementos hermanos.
- Todo lo que se toca mide al menos 44 px de alto.
- Sin sombras en la interfaz. Solo las cartas proyectan sombra, sobre el césped.

## La carta

Forma de peto sobre un lienzo de 100 × 132. Capas, de abajo arriba: tela del equipo, malla de
puntos, foto sobre rayos claros, banda reflectante, costuras, posición, nombre y borde.

```
Silueta: M22 3H35C40 15 60 15 65 3H78L84 25C85 33 90 38 97 40V122Q97 129 90 129H64L60 125H40L36 129H10Q3 129 3 122V40C10 38 15 33 16 25Z
Foto:    M26 9H32C39 21 61 21 68 9H74L78 27C80 36 85 42 91 44V79L50 87L9 79V44C15 42 20 36 22 27Z
Banda:   M3 78L50 87L97 78V85L50 94L3 85z
```

- **Contenido en V1:** foto, nombre o apodo y posición. Las valoraciones llegan con `player-cards` (V2).
- **Elegida:** borde blanco más grueso.
- **Peto dorado:** quien va primero en el ranking, con la marca "1.º". Necesita `standings`, así
  que se añade al construir ese módulo, no en `matches`.
- **Sin foto:** iniciales sobre el fondo de rayos.
- **Identidad propia:** no se copian siluetas, texturas, marcas ni composición de cartas de
  otros juegos.

## Pantalla de alineación

- El campo se inclina con **CSS** (`perspective: 760px`, `rotateX(40deg)`). Las cartas son botones
  normales colocados encima, de pie y algo más pequeños cuanto más lejos están.
- **Sin three.js en esta pantalla.** Pesa más de lo que aporta, gasta batería y obliga a rehacer a
  mano la accesibilidad. Se valorará en `wrapped`, para un trofeo en 3D.
- **Tocar para colocar:** se toca un hueco, la bandeja ordena primero a quienes juegan ahí y la
  carta tocada salta al campo. Después se elige solo el siguiente hueco vacío.
- Al tocar a alguien ya colocado se puede cambiar por otro o quitarlo.
- **Portero rotativo:** desaparece la portería, la formación pasa a sumar 7 jugadores de campo y
  las cartas se recolocan. Es lo que define [data-model.md](data-model.md).
- La bandeja deja asomar media carta para que se vea que hay más.

## Ranking

Cada jugador avanza por su carril según sus puntos, con el primero como referencia. El puesto va
en el peto, y los puntos y partidos, a la derecha. Si alguien aún no puede optar al premio, se
dice cuántos partidos le faltan.

## Movimiento

- La carta cae al campo en 0,5 s. Las cartas se recolocan en 0,35 s. Nada se mueve por sí solo.
- Con "reducir movimiento" activado en el móvil, todo aparece ya en su sitio.

## Pendiente de decidir

- **Fotos con fondo.** Una foto normal enseña su fondo dentro del peto. Recortar a la persona queda
  mejor, pero hay que elegir cómo. Se decide en el spec de `roster`.
- **Arrastrar cartas**, como extra y nunca como única forma. Se decide en el spec de `matches`.
- **Suplentes:** el prototipo aún no enseña cómo se eligen. Se diseña en el spec de `matches`.
- **Más de un líder:** qué pasa con el peto dorado si hay empate en el primer puesto. Se decide en
  el spec de `standings`.
