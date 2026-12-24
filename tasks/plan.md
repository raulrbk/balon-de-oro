# Plan de implementación: identity

Estado: **aprobado, fases 1 y 2 hechas** (2026-12-24)
Spec de origen: [spec/SPEC-identity.md](../spec/SPEC-identity.md)
Detalle de cada tarea: [todo.md](todo.md)

## Resumen

Entrar en la app con Google o con un código por email, seguir dentro al volver y no perder el
destino si se llegaba desde un enlace. Primero se construye y se prueba todo en local. La nube
llega al final, cuando el código ya funciona.

## Cambios respecto al spec aprobado

| Tema | Spec | Propuesta | Motivo |
|---|---|---|---|
| CI | Un job nuevo con Supabase | El job de E2E que ya existe levanta Supabase | La app ya no arranca sin Supabase, así que todos los E2E lo necesitan. Un segundo job repetiría la instalación |

## Decisiones técnicas

- **Rama `feat/identity`**, con un commit por tarea.
- **Los tokens no viajan en la dirección.** Se usa el flujo PKCE: Google devuelve un código de un
  solo uso que la app canjea por la sesión.
- **El destino se guarda en `sessionStorage`**, no en la dirección de vuelta. Así la lista de
  direcciones permitidas en Supabase puede ser exacta, como recomienda su documentación.
- **Las pantallas no hablan con Supabase directamente**, sino con unas pocas funciones de
  `features/identity`. Los tests las sustituyen sin tocar la red.
- **Local igual que la nube.** En la nube, quien entra por primera vez recibe la plantilla "Confirm
  sign up" y no la de "Magic link". Se activa la confirmación también en local para probar las dos.
- **El servidor comprueba, la app solo enseña.** Proteger rutas evita pantallas vacías, pero lo que
  protege los datos es la RLS, que llega con las tablas en `groups`.

## Orden y dependencias

```
T1 Colores y fuentes ─────────────┐
T2 Supabase local, cliente y email ┴─ T3 Sesión y rutas ─ T4 Entrar con código
                                                            ├─ T5 E2E y CI
                                                            ├─ T6 Entrar con Google
                                                            └─ T7 Sin conexión
T5 + T6 + T7 ─ T8 PR ─ T9 Cuentas en la nube ─ T10 Prueba real y merge
```

## Lista de tareas

### Fase 1: Base
- [x] T1: Colores y fuentes de Pachanga
- [x] T2: Cliente de Supabase y email con código en local
- [x] T3: Sesión, rutas protegidas y destino

**Control A:** en local llega un email con 6 cifras y una ruta interior sin sesión lleva a "Entrar".

### Fase 2: Entrar
- [x] T4: Entrar con código
- [x] T5: E2E del acceso y CI
- [x] T6: Entrar con Google
- [x] T7: Sin conexión

**Control B:** todo pasa en un clon limpio y pruebas la app en local antes de publicar nada.

### Fase 3: Publicación
- [ ] T8: Push y PR (pide permiso)
- [ ] T9: Cuentas en la nube (las creas tú, con guía)
- [ ] T10: Prueba con móviles reales y merge (pide permiso)

## Qué necesito de ti

| Cuándo | Qué |
|---|---|
| Antes de T2 | Docker Desktop abierto |
| Control B | Ver las pantallas en local y decir si te gustan |
| T9 | Crear el Gmail de la app, el proyecto de Google Cloud y el de Supabase. Las contraseñas y las claves secretas las escribes tú |
| T10 | Un Android y un iPhone, y una persona que no esté en tu equipo de Supabase |

## Riesgos

| Riesgo | Impacto | Mitigación |
|---|---|---|
| Google no deja entrar dentro del navegador de WhatsApp | Alto | Se prueba en T10 con los dos móviles. La alternativa es el código |
| La web real se queda en blanco si se hace el merge sin las variables de Supabase | Alto | T9 va antes del merge, y se comprueba la web de prueba |
| La pantalla de Google enseña la dirección de Supabase, no "Balón de Oro" | Medio | Es una consecuencia de no tener dominio propio. Avisar a los amigos. Se comprueba en T10 |
| Google limita el acceso a usuarios de prueba mientras la app no esté publicada en su panel | Medio | Publicarla en T9. Solo se piden nombre y email |
| Los códigos acaban en spam | Medio | Google es el botón principal y la pantalla del código recuerda mirar en spam |
| En la nube los códigos pueden venir con 8 cifras | Bajo | Fijar 6 en T9, igual que en local |
| Levantar Supabase alarga la CI | Bajo | Arrancar solo los servicios necesarios y medir el tiempo en T5 |

## Preguntas abiertas

Ninguna.
