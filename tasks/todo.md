# Tareas: seasons

Plan: [plan.md](plan.md) · Spec: [SPEC-seasons.md](../spec/SPEC-seasons.md)

Cada tarea termina con `npm run check` y `npm run db:test` en verde, un commit en `feat/seasons` y una
explicación de qué se hizo y por qué.

## Fase 1: En tu PC

### [x] T1: Tabla, reglas y empezar una temporada (M)
- **Aceptación:**
  - [x] Existe `seasons`, con los límites del spec y sus valores de partida.
  - [x] Los miembros leen las temporadas de su grupo. Nadie las de otro, ni sin sesión.
  - [x] Solo un admin empieza una temporada. La primera usa los valores de partida, y las demás copian
        los de la última.
  - [x] No caben dos abiertas ni dos con el mismo nombre en un grupo.
- **Verificar:** pgTAP escritos antes que la función, y dos peticiones a la vez contra la base local.
- **Depende de:** Docker Desktop abierto
- **Archivos:** `supabase/migrations/`, `supabase/tests/seasons.test.sql`, `supabase/tests/isolation.test.sql`, `src/shared/lib/database.types.ts`

### [ ] T2: Empezarla y ver cómo se puntúa (M)
- **Aceptación:**
  - [ ] Sin temporada, el admin ve "Empezar la temporada", y el resto, que aún no ha empezado.
  - [ ] Pide solo el nombre, relleno con el año en curso.
  - [ ] Desde el grupo, un toque lleva a cómo se puntúa, con el mínimo de partidos y la fecha de inicio.
  - [ ] Un nombre repetido, o que otro admin se haya adelantado, se explica.
- **Verificar:** tests de los casos y captura a tamaño móvil.
- **Depende de:** T1
- **Archivos:** `src/features/seasons/SeasonPage.tsx`, `src/features/seasons/StartSeason.tsx`, `src/features/groups/api.ts`, `src/features/groups/GroupPage.tsx`, `src/features/groups/problems.ts`

### [ ] T3: Cambiar el nombre y los puntos (M)
- **Aceptación:**
  - [ ] Un admin cambia nombre, puntos, mínimo y plazo, dentro de los límites. Un miembro no puede.
  - [ ] El ejemplo cambia al tocar los puntos, antes de guardar.
  - [ ] Antes de guardar se avisa de que afecta a lo ya jugado.
  - [ ] Los botones de más y menos se usan con el dedo, con teclado y con lector de pantalla.
- **Verificar:** pgTAP de la función, tests del ejemplo y de la pantalla.
- **Depende de:** T2
- **Archivos:** `supabase/migrations/`, `supabase/tests/seasons.test.sql`, `src/features/seasons/EditSeasonPage.tsx`, `src/features/seasons/Stepper.tsx`, `src/features/seasons/example.ts`

### [ ] T4: Cerrar, reabrir y ver las anteriores (M)
- **Aceptación:**
  - [ ] Cerrar pide confirmación. Una cerrada ya no se puede cambiar.
  - [ ] Se puede reabrir la última, solo si no hay otra abierta.
  - [ ] Se ven las anteriores, con sus fechas y sus puntos.
  - [ ] La siguiente conserva los puntos de la anterior.
- **Verificar:** pgTAP de las dos funciones y tests de la pantalla.
- **Depende de:** T2
- **Archivos:** `supabase/migrations/`, `supabase/tests/seasons.test.sql`, `src/features/seasons/SeasonPage.tsx`, `src/features/seasons/PastSeasons.tsx`

### [ ] T5: E2E (S)
- **Aceptación:**
  - [ ] Un admin empieza la temporada y cambia un valor, y otra persona del grupo lo ve.
  - [ ] La cierra y empieza otra, con los mismos puntos.
  - [ ] Con dos grupos, cada uno enseña su temporada.
- **Verificar:** `npm run test:e2e`.
- **Depende de:** T3 y T4
- **Archivos:** `e2e/seasons.spec.ts`

### Control A
- [ ] En un clon limpio pasan `check`, `db:test` y `test:e2e`.
- [ ] Revisión de seguridad de las migraciones.
- [ ] Pruebas el recorrido en local y das el visto bueno.

## Fase 2: Publicación

### [ ] T6: Push y PR (S) — pide permiso
- **Aceptación:**
  - [ ] El diff está revisado, sin secretos, y la CI está en verde.
- **Verificar:** estado de la CI en GitHub.
- **Depende de:** Control A y tu permiso
- **Archivos:** `README.md`

### [ ] T7: Tabla en la nube (S) — pide permiso
- **Aceptación:**
  - [ ] Ves la lista de cambios antes de aplicarla.
  - [ ] La nube queda igual que tu PC, y los grupos que ya existen no cambian.
- **Verificar:** comparación de permisos y reglas, y revisor de seguridad de Supabase.
- **Depende de:** T6 y tu permiso
- **Archivos:** `docs/nube.md`

### [ ] T8: Prueba en móviles y merge (S) — pide permiso
- **Aceptación:**
  - [ ] El recorrido funciona en Android y en iPhone.
  - [ ] Merge a `main`, con tu permiso, y web real funcionando.
- **Verificar:** en los móviles, con los criterios del spec.
- **Depende de:** T7
- **Archivos:** ninguno

### Control final
- [ ] Todos los criterios de éxito de `SPEC-seasons.md` están marcados.
- [ ] El spec pasa a "implementado".
- [ ] Tienes la propuesta de copias de seguridad antes de empezar `matches`.
