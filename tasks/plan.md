# Plan de implementación: groups

Estado: **aprobado, fases 1 y 2 hechas** (2026-12-28)
Spec de origen: [spec/SPEC-groups.md](../spec/SPEC-groups.md)
Detalle de cada tarea: [todo.md](todo.md)

## Resumen

Crear un grupo, invitar por WhatsApp, unirse y administrarlo, sin que un grupo vea nada de otro. Es
el primer módulo con tablas: la seguridad se construye y se prueba antes que las pantallas.

## Cambios respecto al spec aprobado

| Tema | Spec | Propuesta | Motivo |
|---|---|---|---|
| Readmitir | Dice que a un expulsado lo readmite un admin, pero falta la función | Se añade `readmit_member(ficha)`, solo para admins | Sin ella, una expulsión por error no tendría arreglo desde la app |
| Expulsarse | No lo aclara | Nadie puede expulsarse a sí mismo | Salirse de un grupo está fuera de esta versión, y así siempre queda un admin |

## Decisiones técnicas

- **Rama `feat/groups`**, con un commit por tarea.
- **De extremo a extremo.** Cada tarea de la fase 2 trae su función, sus tests y su pantalla, así que
  al terminarla hay algo que se puede usar.
- **Primero el aislamiento.** T1 crea las tablas junto con los tests que intentan cruzar de un grupo a
  otro. Todo lo demás se apoya en eso.
- **Nada se publica solo.** La migración retira los permisos por defecto: una tabla o función nueva
  no se puede usar desde fuera hasta darle permiso a propósito.
- **El grupo abierto va en la dirección** (`/g/:grupo`), no en una variable oculta. Los enlaces, el
  botón "atrás" y dos pestañas con grupos distintos funcionan sin sorpresas.
- **Los errores de la base de datos son claves** (`invite_invalid`, `name_taken`), y la app las
  traduce. Un cambio de texto no toca la base de datos.
- **Las migraciones van a la nube antes que el código.** Solo añaden tablas, así que la web actual
  sigue funcionando mientras tanto.

## Orden y dependencias

```
T1 Tablas y aislamiento ─ T2 Tipos, consultas y CI ─ T3 Crear un grupo
                                                      ├─ T4 Invitar ─ T5 Unirse
                                                      │                 ├─ T6 Administrar
                                                      │                 └─ T7 Cambiar de grupo
                                                      └─ T8 Vista previa y privacidad
T5 + T6 + T7 + T8 ─ T9 E2E ─ T10 PR ─ T11 Tablas en la nube ─ T12 Prueba real y merge
```

## Lista de tareas

### Fase 1: Base
- [x] T1: Tablas, permisos y aislamiento
- [x] T2: Tipos generados, consultas y tests de base de datos en CI

**Control A:** los tests intentan leer y escribir en otro grupo de todas las formas y no pueden.

### Fase 2: Pantallas
- [x] T3: Crear un grupo
- [x] T4: Invitar por WhatsApp
- [x] T5: Unirse con el enlace
- [x] T6: Administrar el grupo
- [x] T7: Cambiar de grupo
- [x] T8: Vista previa del enlace y privacidad
- [x] T9: E2E con varias personas

**Control B:** todo pasa en un clon limpio y pruebas la app en local antes de publicar nada.

### Fase 3: Publicación
- [x] T10: Push y PR (pide permiso)
- [ ] T11: Tablas en la nube (pide permiso y tu login en Supabase)
- [ ] T12: Prueba con WhatsApp y merge (pide permiso)

## Qué necesito de ti

| Cuándo | Qué |
|---|---|
| Antes de T1 | Docker Desktop abierto |
| Control B | Probar el recorrido en local y decir si te gusta |
| T11 | Iniciar sesión en la herramienta de Supabase desde la terminal. No pide la contraseña de la base de datos |
| T12 | Un Android, un iPhone y un par de amigos |

## Riesgos

| Riesgo | Impacto | Mitigación |
|---|---|---|
| Un fallo en las reglas deja ver datos de otro grupo | Alto | Tests de aislamiento desde T1, por cada tipo de usuario, y revisión de seguridad antes de la PR |
| Una función con permisos elevados se salta las reglas sin querer | Alto | Cada una comprueba quién llama, fija su `search_path` y tiene tests de quien no debe poder |
| La web de prueba y la real comparten la misma base de datos | Medio | Los grupos de prueba saldrán en la nube. Se crean con un nombre claro y se borran con tu permiso |
| Dos admins se quitan el cargo a la vez y el grupo se queda sin ninguno | Medio | La función bloquea el grupo mientras lo comprueba |
| El enlace se reenvía fuera del grupo | Medio | Caduca a los 7 días, se anula y se puede expulsar |
| WhatsApp guarda la vista previa y no enseña los cambios | Bajo | Probarla antes de repartir el enlace |

## Preguntas abiertas

Ninguna.
