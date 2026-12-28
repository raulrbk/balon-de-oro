# Tareas: groups

Plan: [plan.md](plan.md) · Spec: [SPEC-groups.md](../spec/SPEC-groups.md)

Cada tarea termina con `npm run check` y `npm run db:test` en verde, un commit en `feat/groups` y una
explicación de qué se hizo y por qué.

## Fase 1: Base

### [x] T1: Tablas, permisos y aislamiento (M)
- **Aceptación:**
  - [x] Existen `groups`, `group_admins`, `players` y `group_invites`, con RLS y sus reglas.
  - [x] Miembro de A, admin de A, miembro de A y B, sin grupo y anónimo ven solo lo suyo.
  - [x] Nadie puede escribir directamente en ninguna tabla desde la API.
  - [x] Un miembro que no es admin no puede leer el enlace.
- **Verificar:** tests pgTAP escritos antes que las reglas, y `npm run db:reset`.
- **Depende de:** Docker Desktop abierto
- **Archivos:** `supabase/migrations/*_groups.sql`, `supabase/seed.sql`, `supabase/tests/isolation.test.sql`

### [x] T2: Tipos generados, consultas y tests de base de datos en CI (M)
- **Aceptación:**
  - [x] `npm run db:types` genera los tipos, y el cliente de Supabase los usa.
  - [x] La CI falla si los tipos no están al día o si falla un test de base de datos.
  - [x] React Query está configurado y no repite sin sentido una consulta sin permiso.
- **Verificar:** `npm run check` y provocar unos tipos desactualizados.
- **Depende de:** T1
- **Archivos:** `package.json`, `src/shared/lib/database.types.ts`, `src/shared/lib/supabase.ts`, `src/main.tsx`, `.github/workflows/ci.yml`

### Control A
- [x] Los intentos de cruzar de un grupo a otro fallan, también llamando a la API a mano.

## Fase 2: Pantallas

### [x] T3: Crear un grupo (M)
- **Aceptación:**
  - [x] Se crean grupo, admin y ficha de una vez, o nada.
  - [x] El sexto grupo de una cuenta se rechaza con un mensaje claro.
  - [x] Tras crearlo se ve el grupo con sus miembros. Sin grupos, la portada explica qué hacer.
- **Verificar:** pgTAP de la función y tests de las pantallas.
- **Depende de:** T2
- **Archivos:** `supabase/migrations/`, `supabase/tests/create_group.test.sql`, `src/features/groups/` (`NewGroupPage`, `GroupPage`, `api.ts`), `src/app/App.tsx`

### [x] T4: Invitar por WhatsApp (M)
- **Aceptación:**
  - [x] El botón abre WhatsApp con el mensaje y el enlace. "Copiar enlace" también funciona.
  - [x] Renovar anula el enlace anterior, y anular lo deja sin efecto.
  - [x] Solo un admin puede hacerlo.
- **Verificar:** pgTAP de las dos funciones y test del enlace bien escrito, con tildes y `&`.
- **Depende de:** T3
- **Archivos:** `supabase/migrations/`, `supabase/tests/invites.test.sql`, `src/features/groups/InviteButtons.tsx`

### [x] T5: Unirse con el enlace (M)
- **Aceptación:**
  - [x] La pantalla dice a qué grupo te invitan y trae tu nombre de Google, si lo hay.
  - [x] Un enlace caducado, anulado o inventado da el mismo mensaje.
  - [x] Si ya estás dentro, vas al grupo. Si el nombre está cogido, se explica.
- **Verificar:** pgTAP de las dos funciones y tests de cada estado.
- **Depende de:** T4
- **Archivos:** `supabase/migrations/`, `supabase/tests/join.test.sql`, `src/features/groups/JoinPage.tsx`, `src/features/identity/auth.ts`

### [x] T6: Administrar el grupo (M)
- **Aceptación:**
  - [x] Un admin cambia el nombre, nombra y quita admins, expulsa y readmite.
  - [x] El grupo nunca se queda sin admin y nadie se expulsa a sí mismo.
  - [x] Una persona expulsada deja de ver el grupo al momento y no vuelve con el enlace.
  - [x] Expulsar, anular el enlace y quitar un admin piden confirmación.
- **Verificar:** pgTAP de cada función, con quien puede y con quien no, y tests de la pantalla.
- **Depende de:** T5
- **Archivos:** `supabase/migrations/`, `supabase/tests/admin.test.sql`, `src/features/groups/SettingsPage.tsx`

### [x] T7: Cambiar de grupo (S)
- **Aceptación:**
  - [x] Con dos grupos hay un selector en la cabecera. Con uno, no aparece.
  - [x] La portada abre el último grupo usado. Si ya no estás en él, abre otro.
- **Verificar:** tests de los tres casos.
- **Depende de:** T5
- **Archivos:** `src/features/groups/GroupSwitcher.tsx`, `src/features/groups/lastGroup.ts`, `src/app/App.tsx`

### [x] T8: Vista previa del enlace y privacidad (S)
- **Aceptación:**
  - [x] El enlace enseña título, frase e imagen de la app, sin el nombre del grupo.
  - [x] La página de privacidad explica que se guardan el nombre y los grupos, y quién los ve.
- **Verificar:** etiquetas en el HTML publicado y lectura del texto.
- **Depende de:** T3
- **Archivos:** `index.html`, `public/vista-previa.png`, `src/app/PrivacyPage.tsx`

### [x] T9: E2E con varias personas (S)
- **Aceptación:**
  - [x] Un admin crea un grupo e invita. Otra persona entra con el enlace y aparece en la lista.
  - [x] Una tercera, sin invitación, no ve el grupo ni con la dirección exacta.
  - [x] Una persona expulsada pierde el acceso.
- **Verificar:** `npm run test:e2e`.
- **Depende de:** T5, T6, T7 y T8
- **Archivos:** `e2e/groups.spec.ts`, `e2e/helpers.ts`

### Control B
- [x] En un clon limpio pasan `check`, `db:test` y `test:e2e`.
- [x] Revisión de seguridad de las migraciones.
- [ ] Pruebas el recorrido en local y das el visto bueno.

## Fase 3: Publicación

### [x] T10: Push y PR (S) — pide permiso
- **Aceptación:**
  - [x] El diff está revisado, sin secretos, y la CI está en verde.
- **Verificar:** estado de la CI en GitHub.
- **Depende de:** Control B y tu permiso
- **Archivos:** `README.md`

### [ ] T11: Tablas en la nube (S) — pide permiso y tu login
- **Aceptación:**
  - [x] Ves la lista de cambios antes de aplicarla, con `--dry-run`.
  - [x] Las tablas y funciones están en el proyecto `balon-de-oro`. `Balon_de_lata` no se toca.
  - [x] El revisor de seguridad de Supabase no da avisos sin explicar.
- **Verificar:** la web de prueba permite crear un grupo.
- **Depende de:** T10 y tu permiso
- **Archivos:** `docs/nube.md`

### [ ] T12: Prueba con WhatsApp y merge (S) — pide permiso
- **Aceptación:**
  - [ ] Merge a `main`, con tu permiso, y web real funcionando.
  - [ ] Un par de amigos se unen desde el chat, en Android y en iPhone.
  - [ ] La vista previa del enlace se ve bien en los dos.
- **Verificar:** en los móviles, con los criterios del spec.
- **Depende de:** T11
- **Archivos:** ninguno

### Control final
- [ ] Todos los criterios de éxito de `SPEC-groups.md` están marcados.
- [ ] El spec pasa a "implementado" y empieza el de `roster`.
