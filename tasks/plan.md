# Plan de implementación: seasons

Estado: **aprobado, fase 1 hecha** (2026-12-31)
Spec de origen: [spec/SPEC-seasons.md](../spec/SPEC-seasons.md)
Detalle de cada tarea: [todo.md](todo.md)

## Resumen

Las temporadas de cada grupo y cuánto vale cada cosa. Es un módulo corto y sin piezas inciertas: una
tabla, cuatro funciones y dos pantallas, con el mismo patrón que `groups` y `roster`.

## Decisiones técnicas

- **Rama `feat/seasons`**, con un commit por tarea. Sin paquetes nuevos.
- **Las temporadas llegan con el grupo**, en la misma petición que la plantilla. Son muy pocas, y así
  el grupo se abre con una sola espera y todo se refresca a la vez.
- **Una sola abierta lo garantiza un índice**, no un `if`. Si dos admins empiezan a la vez, la base
  de datos rechaza a uno, y la app le enseña la que ya está abierta.
- **Los valores de partida viven en la tabla**, como `default`. Un solo sitio: la app no los repite.
- **La siguiente temporada copia los puntos dentro de la función**, no desde el móvil, que podría
  tener datos antiguos.
- **El cálculo del ejemplo es una función suelta y con tests.** Sirve solo para explicar los puntos.
  Los de verdad los sumará la base de datos en `standings`.
- **Los mensajes de error se suman a los de grupos**, en el mismo archivo.

## Orden y dependencias

```
T1 Tabla y empezar ─ T2 Empezar y verla ─┬─ T3 Cambiar los puntos ─┐
                                          └─ T4 Cerrar y reabrir ───┴─ T5 E2E ─ T6 PR ─ T7 Nube ─ T8 Prueba y merge
```

## Lista de tareas

### Fase 1: En tu PC
- [x] T1: Tabla, reglas y empezar una temporada
- [x] T2: Empezarla y ver cómo se puntúa
- [x] T3: Cambiar el nombre y los puntos
- [x] T4: Cerrar, reabrir y ver las anteriores
- [x] T5: E2E

**Control A:** todo pasa en un clon limpio y pruebas la app en local antes de publicar nada.

### Fase 2: Publicación
- [ ] T6: Push y PR (pide permiso)
- [ ] T7: Tabla en la nube (pide permiso)
- [ ] T8: Prueba en móviles y merge (pide permiso)

## Qué necesito de ti

| Cuándo | Qué |
|---|---|
| Antes de T1 | Docker Desktop abierto |
| Control A | Probar el recorrido en local |
| T8 | Un Android y un iPhone. La temporada que empieces en tu grupo será la de verdad |

## Riesgos

| Riesgo | Impacto | Mitigación |
|---|---|---|
| Un miembro de otro grupo ve o cambia una temporada | Alto | Tests de aislamiento con cada tipo de usuario, en el mismo commit que la tabla |
| Se publica la app antes que la tabla y no se abre ningún grupo | Alto | T7 va antes del merge, como en `roster` |
| Un admin cambia los puntos mientras otro cierra | Medio | Las funciones bloquean la fila, y una cerrada rechaza el cambio |
| Los botones de más y menos se hacen lentos con siete valores | Bajo | Se prueba en el móvil. Ya vienen con valores que sirven |
| La tabla se queda corta cuando llegue `matches` | Bajo | Solo se añadirán comprobaciones a `close_season`, sin cambiar columnas |

## Preguntas abiertas

Ninguna.
