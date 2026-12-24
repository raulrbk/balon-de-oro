# Plan de implementación: platform

Estado: **terminado** (2026-12-24)
Spec de origen: [spec/SPEC-platform.md](../spec/SPEC-platform.md)
Detalle de cada tarea: [todo.md](todo.md)

## Resumen

Dejar la base lista para el resto de módulos: una app mínima que arranca, controles de
calidad automáticos, Supabase en local, CI y un primer despliegue. No hay funcionalidad
de producto.

## Cambios respecto al spec aprobado

El spec fijó versiones sin consultarlas. Las reales (npm y winget, 2026-12-23) son otras.
Al aprobar este plan se aprueban estos cambios, y la tarea 1 los pasa al spec.

| Pieza | Spec | Propuesta | Motivo |
|---|---|---|---|
| Node.js | 22 | **24** | Node 22 deja de tener soporte en abril de 2027 y Node 24 en abril de 2028. El comando del spec (`OpenJS.NodeJS.LTS`) instalaría hoy la 26, no la 22 |
| Vite | 7 | **8** | Versión actual. `@vitejs/plugin-react` 6 exige Vite 8 |
| TypeScript | 5.9 | **6.0** | La última es la 7.1, pero `typescript-eslint` solo admite versiones anteriores a la 6.1 |
| ESLint | 9 | **10** | Versión actual, compatible con todos los plugins elegidos |
| Vitest | 3 | **5** | Versión actual. `jest-dom` 8 exige Vitest 5 |
| Paquetes de apoyo | no citados | `@testing-library/dom`, `@types/react`, `@types/react-dom`, `@types/node`, `globals` | Los necesitan las herramientas ya aprobadas. Solo se usan en desarrollo |

## Decisiones técnicas

- **Rama `feat/platform`**, con un commit por tarea. `main` no se toca hasta el merge.
- **Finales de línea LF** con `.gitattributes`. En Windows git puede convertirlos a CRLF, y
  entonces `format:check` daría un resultado en tu PC y otro en CI.
- **Lo arriesgado va pronto.** Supabase en local depende de Docker, así que se prueba antes
  que Playwright y CI.
- **La CI ejecuta los mismos comandos npm que tú en local.** Si `npm run check` pasa aquí,
  debería pasar allí.

## Orden y dependencias

```
T1 Node 24 y rama
 └─ T2 App mínima
     ├─ T3 Vitest y pantalla de bienvenida
     │   └─ T4 ESLint, Prettier y `check`
     │       └─ T6 Playwright
     │           └─ T7 Workflow de CI
     └─ T5 Supabase en local
T7 + T5 ─ T8 README y .env.example ─ T9 Push y PR ─ T10 Vercel
```

## Lista de tareas

### Fase 1: Base
- [x] T1: Actualizar Node y preparar la rama
- [x] T2: App mínima con Vite, React y TypeScript
- [x] T3: Vitest y pantalla de bienvenida con Tailwind

**Control A:** la app se ve en el navegador, y los tests y el build pasan.

### Fase 2: Calidad y base de datos
- [x] T4: ESLint, Prettier y comando `check`
- [x] T5: Supabase en local
- [x] T6: Playwright en viewport móvil

**Control B:** `npm ci`, `check` y E2E pasan en un clon limpio, y Studio abre.

### Fase 3: Publicación
- [x] T7: Workflow de CI
- [x] T8: README y `.env.example`
- [x] T9: Push y PR (**pide permiso**)
- [x] T10: Vercel (**pide permiso** y tu login)

**Control final:** se cumplen todos los criterios de éxito del spec.

## Riesgos

| Riesgo | Impacto | Mitigación |
|---|---|---|
| Node 24 sustituye al Node 20 de todo el PC | Medio | Comprobar antes si tienes otros proyectos que necesiten Node 20. Se puede volver con `winget install -e --id OpenJS.NodeJS.20` |
| Docker está instalado, pero el motor está parado | Medio | Arrancar Docker Desktop antes de T5. La primera descarga de imágenes es grande |
| La CLI de Supabase va por la versión 3 y sus comandos pueden haber cambiado | Bajo | Comprobar `--help` en T5 y corregir el spec si difieren |
| CI falla por diferencias entre Windows y Linux | Bajo | LF forzado, `npm ci` con lock y la misma versión de Node (`.nvmrc`) |
| Subir algo privado al repo | Alto | Revisar el diff completo antes de T9. `.env` está ignorado |

## Lo que tendrás que hacer tú

- Aceptar el aviso de permisos de Windows al instalar Node.
- Abrir Docker Desktop si pide aceptar condiciones.
- Iniciar sesión en Vercel en el navegador.
- Dar permiso para el push y para el despliegue cuando lleguen.
