# Plan de implementación: roster

Estado: **aprobado, fases 1 y 2 hechas** (2026-12-30)
Spec de origen: [spec/SPEC-roster.md](../spec/SPEC-roster.md)
Detalle de cada tarea: [todo.md](todo.md)

## Resumen

La carta de cada jugador, con foto, nombre y posición, y las fichas de quienes juegan sin cuenta. Lo
incierto es el recorte de las fotos, así que se prueba antes que nada y decides con el resultado
delante.

## Decisiones técnicas

- **Rama `feat/roster`**, con un commit por tarea.
- **El recorte se prueba fuera del proyecto.** No se instala nada en el repo hasta que lo apruebes con
  las fotos delante. Las fotos de prueba no se copian al repo ni se suben a ningún sitio.
- **La foto funciona sin el recorte.** Subir y ver fotos (T5) va antes que quitar el fondo (T6). Si T6
  falla en un móvil antiguo, la persona sigue teniendo su foto.
- **El recorte también encuadra.** Sabe dónde está la persona, así que la centra en el peto sin tener
  que mover nada con los dedos.
- **Una foto nueva, un archivo nuevo.** La ruta lleva una parte al azar y la anterior se borra. Así
  ningún móvil enseña una foto antigua guardada.
- **Los enlaces de las fotos se piden aparte** y se reutilizan durante 50 minutos de la hora que
  duran. Si se pidieran con cada refresco, las fotos parpadearían y gastarían datos.
- **Solo WebP, PNG o JPEG ya reducidos.** La base de datos comprueba la carpeta, el tamaño y el tipo.

## Orden y dependencias

```
T1 Prueba del recorte ──────────────────────────────┐
T2 Tablas y almacén ─ T3 La carta y la plantilla     │
                       ├─ T4 Editar nombre y posición│
                       │    └─ T5 Poner foto ─ T6 Quitar el fondo
                       └─ T7 Invitados ─ T8 Enlace personal
T6 + T8 ─ T9 Privacidad y avisos ─ T10 E2E ─ T11 PR ─ T12 Nube ─ T13 Prueba real y merge
```

## Lista de tareas

### Fase 1: Base
- [x] T1: Prueba técnica del recorte
- [x] T2: Tablas, almacén de fotos y sus reglas

**Control A:** ves tus fotos recortadas, dentro de la carta, y decides si seguimos con la opción B.

### Fase 2: Pantallas
- [x] T3: La carta y la plantilla por líneas
- [x] T4: Editar nombre y posición
- [x] T5: Poner una foto
- [x] T6: Quitar el fondo
- [x] T7: Añadir invitados
- [x] T8: Enlace personal
- [x] T9: Privacidad y avisos
- [x] T10: E2E

**Control B:** todo pasa en un clon limpio y pruebas la app en local antes de publicar nada.

### Fase 3: Publicación
- [x] T11: Push y PR (pide permiso)
- [ ] T12: Tablas y almacén en la nube (pide permiso)
- [ ] T13: Prueba en móviles y merge (pide permiso)

## Qué necesito de ti

| Cuándo | Qué |
|---|---|
| Antes de T1 | 3 o 4 fotos reales, con permiso de quien sale, en una carpeta fuera del proyecto. Y Docker Desktop abierto |
| Control A | Decidir si el recorte convence |
| Control B | Probar el recorrido en local |
| T13 | Un Android y un iPhone, para hacer y elegir fotos |

## Riesgos

| Riesgo | Impacto | Mitigación |
|---|---|---|
| El recorte queda mal con fotos normales de amigos | Alto | T1 antes que nada. La alternativa A no cuesta nada |
| Un fallo en las reglas deja ver fotos de otro grupo | Alto | Almacén privado y tests con cada tipo de usuario, también con la dirección exacta |
| El iPhone no sabe crear imágenes WebP | Medio | Se usa PNG si hace falta, reducido hasta caber en 500 KB |
| Un móvil antiguo tarda o se queda sin memoria al recortar | Medio | Se reduce la foto antes, hay un límite de tiempo y se sigue con la foto tal cual |
| Quedan archivos huérfanos si algo falla entre subir y guardar | Bajo | Son pequeños. Se borran al cambiar de foto |
| El plan gratuito admite 1 GB de fotos | Bajo | A 500 KB como mucho, caben unas 2000 |

## Preguntas abiertas

Ninguna.
