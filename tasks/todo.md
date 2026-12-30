# Tareas: roster

Plan: [plan.md](plan.md) · Spec: [SPEC-roster.md](../spec/SPEC-roster.md)

Cada tarea termina con `npm run check` y `npm run db:test` en verde, un commit en `feat/roster` y una
explicación de qué se hizo y por qué.

## Fase 1: Base

### [x] T1: Prueba técnica del recorte (S)
- **Aceptación:**
  - [x] Cada foto se ve en la carta con fondo y sin él, una al lado de la otra.
  - [x] Se conoce el tiempo que tarda y lo que se descarga.
  - [x] Nada de la prueba queda en el repo.
- **Verificar:** lo ves tú y decides.
- **Depende de:** tus fotos
- **Archivos:** ninguno

### [x] T2: Tablas, almacén de fotos y sus reglas (M)
- **Aceptación:**
  - [x] Existen `preferred_position`, `photo_path`, `player_invites` y el almacén privado `fotos`.
  - [x] Solo los miembros ven las fotos de su grupo. Fuera de él no se abren ni con la dirección exacta.
  - [x] Cada persona solo sube a la carpeta de su ficha. Un admin, también a las de invitados.
  - [x] Se rechaza lo que no sea una imagen o pase de 500 KB.
- **Verificar:** pgTAP escritos antes que las reglas, y peticiones a mano al almacén local.
- **Depende de:** Docker Desktop abierto
- **Archivos:** `supabase/migrations/`, `supabase/tests/photos.test.sql`, `supabase/tests/util/fixtures.psql`

### Control A
- [ ] Decisión sobre el recorte, con las fotos delante.

## Fase 2: Pantallas

### [ ] T3: La carta y la plantilla por líneas (M)
- **Aceptación:**
  - [ ] La carta sigue la silueta y las capas de `design.md`, con foto y sin ella.
  - [ ] El grupo se ve por líneas, con "Sin posición" al final. Los invitados llevan su marca.
  - [ ] Un nombre de 30 letras cabe sin romper la carta.
- **Verificar:** tests de los casos y captura a tamaño móvil.
- **Depende de:** T2
- **Archivos:** `src/shared/ui/PlayerCard.tsx`, `src/features/groups/GroupPage.tsx`, `src/features/groups/api.ts`

### [ ] T4: Editar nombre y posición (M)
- **Aceptación:**
  - [ ] Cada persona edita lo suyo, y un admin lo de cualquiera de su grupo.
  - [ ] La carta cambia mientras se edita, antes de guardar.
  - [ ] Un nombre repetido se explica.
- **Verificar:** pgTAP de la función y tests de la pantalla.
- **Depende de:** T3
- **Archivos:** `supabase/migrations/`, `supabase/tests/players.test.sql`, `src/features/roster/PlayerPage.tsx`

### [ ] T5: Poner una foto (M)
- **Aceptación:**
  - [ ] Se elige de la galería o se hace con la cámara, y se ve en la carta antes de guardarla.
  - [ ] Se sube reducida, con menos de 500 KB y sin los datos ocultos de la original.
  - [ ] Si falla la subida, se puede reintentar sin volver a elegirla.
  - [ ] Se puede quitar. Un admin puede quitar la de cualquiera.
- **Verificar:** test con una foto que lleva ubicación y tests de cada estado.
- **Depende de:** T4
- **Archivos:** `src/features/roster/PhotoPicker.tsx`, `src/features/roster/preparePhoto.ts`, `src/features/roster/photos.ts`

### [ ] T6: Quitar el fondo (M) — solo si se aprueba en el Control A
- **Aceptación:**
  - [ ] Se elige entre "Sin fondo" y "Con fondo" viendo la carta.
  - [ ] Quien no pone foto no descarga nada del recorte.
  - [ ] Si falla o tarda demasiado, se sigue con la foto tal cual.
- **Verificar:** peticiones de red en el navegador y test del fallo.
- **Depende de:** T1 y T5
- **Archivos:** `package.json`, `src/features/roster/removeBackground.ts`, `public/recorte/`

### [ ] T7: Añadir invitados (S)
- **Aceptación:**
  - [ ] Un admin añade a alguien con su nombre y, si quiere, su posición y su foto.
  - [ ] Se puede dar de baja y readmitir.
- **Verificar:** pgTAP de la función y tests de la pantalla.
- **Depende de:** T4
- **Archivos:** `supabase/migrations/`, `src/features/roster/NewGuestPage.tsx`

### [ ] T8: Enlace personal (M)
- **Aceptación:**
  - [ ] "Invitar a Rubén" abre WhatsApp con su enlace.
  - [ ] Quien lo toca ve la carta, entra y se queda con la ficha. El enlace deja de servir.
  - [ ] Si ya tenía otra ficha en el grupo, se sustituye.
  - [ ] Con el enlace del grupo y un nombre ya usado, se le dice que pida el suyo.
- **Verificar:** pgTAP de las tres funciones, también con dos personas a la vez, y tests de cada estado.
- **Depende de:** T7
- **Archivos:** `supabase/migrations/`, `supabase/tests/player_invites.test.sql`, `src/features/roster/ClaimPage.tsx`

### [ ] T9: Privacidad y avisos (S)
- **Aceptación:**
  - [ ] La página de privacidad explica las fotos: quién las ve, dónde están y cómo quitarlas.
  - [ ] Si te falta la foto o la posición, el grupo te lo recuerda, y se puede cerrar.
- **Verificar:** tests y lectura del texto.
- **Depende de:** T5
- **Archivos:** `src/app/PrivacyPage.tsx`, `src/features/groups/GroupPage.tsx`

### [ ] T10: E2E (S)
- **Aceptación:**
  - [ ] Una persona pone su foto y otra del grupo la ve. Alguien de fuera no puede abrirla.
  - [ ] Un admin añade un invitado, le manda su enlace y esa persona se queda con la ficha.
  - [ ] El Supabase de la CI arranca con el almacén de fotos.
- **Verificar:** `npm run test:e2e`.
- **Depende de:** T6, T8 y T9
- **Archivos:** `e2e/roster.spec.ts`, `.github/workflows/ci.yml`

### Control B
- [ ] En un clon limpio pasan `check`, `db:test` y `test:e2e`.
- [ ] Revisión de seguridad de las migraciones y del almacén.
- [ ] Pruebas el recorrido en local y das el visto bueno.

## Fase 3: Publicación

### [ ] T11: Push y PR (S) — pide permiso
- **Aceptación:**
  - [ ] El diff está revisado, sin secretos ni fotos de nadie, y la CI está en verde.
- **Verificar:** estado de la CI en GitHub.
- **Depende de:** Control B y tu permiso
- **Archivos:** `README.md`

### [ ] T12: Tablas y almacén en la nube (S) — pide permiso
- **Aceptación:**
  - [ ] Ves la lista de cambios antes de aplicarla.
  - [ ] La nube queda igual que tu PC, y el almacén es privado.
- **Verificar:** comparación de permisos y reglas, y revisor de seguridad de Supabase.
- **Depende de:** T11 y tu permiso
- **Archivos:** `docs/nube.md`

### [ ] T13: Prueba en móviles y merge (S) — pide permiso
- **Aceptación:**
  - [ ] Merge a `main`, con tu permiso, y web real funcionando.
  - [ ] Fotos de la cámara y de la galería en Android y en iPhone.
- **Verificar:** en los móviles, con los criterios del spec.
- **Depende de:** T12
- **Archivos:** ninguno

### Control final
- [ ] Todos los criterios de éxito de `SPEC-roster.md` están marcados.
- [ ] El spec pasa a "implementado" y empieza el de `seasons`.
