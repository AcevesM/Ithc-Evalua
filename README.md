# ITCH//EVALÚA

Evaluación de profesores del **Instituto Tecnológico de Chihuahua**, organizada por carrera y materia.
Diseño estrictamente blanco y negro, con animaciones. **Created by Kaiser.**

Stack: Next.js 14 (App Router) · TypeScript · Tailwind CSS · Framer Motion · Supabase (Auth + Postgres + RLS) · Vercel.

---

## 1. Arquitectura

### Movimiento en blanco y negro
| Capa | Qué hace |
|---|---|
| `MotionConfig reducedMotion="user"` | Desactiva todas las transformaciones de Framer cuando el sistema operativo pide `prefers-reduced-motion`. Las animaciones CSS (ondas, marquee, ping) se apagan con una media query. |
| Cambio de vista | `AnimatePresence mode="wait"` con resorte y desenfoque entre **Explorar / Evaluar / Mi cuenta**. Las pestañas activas se deslizan con `layoutId`. |
| Expediente del profesor | Panel lateral con resorte (`Sheet`), medidor radial animado (`ScoreGauge`), barras con resorte (`MetricBar`; la carga de trabajo usa relleno rayado para no leerse como "mejor"), forma de onda tipo telemetría con semilla (`Waveform`) y números que cuentan hacia arriba (`CountUp`). |
| Microinteracciones | Las tarjetas se elevan al pasar el cursor y muestran un barrido tipo escáner; las pastillas de filtro deslizan su fondo; los botones se hunden al presionarlos (`whileTap`); la lista de validación del formulario se marca en vivo. |
| Fondo | Cuadrícula técnica de 1px, viñeta y líneas de escaneo fijas, todo en escala de grises. |

### Estructura de carpetas
```
app/
  layout.tsx            fuentes (Space Grotesk + JetBrains Mono), fondos, providers
  page.tsx              → <AppShell/>
  login/page.tsx        contraseña · registro · enlace mágico
  auth/callback/route.ts  intercambio de código PKCE (enlace mágico y confirmación de correo)
components/
  AppShell.tsx          estado de vistas, filtros, expediente, drawer "Acerca de"
  Header.tsx            reloj/telemetría, pestañas, crédito
  ExploreView.tsx       filtros en cascada (Carrera → Materia → búsqueda/orden) + cuadrícula
  ProfessorCard.tsx     tarjeta con métricas en vivo
  Dossier.tsx           expediente: promedios, filtro por materia, reseñas, votos, reportes
  ReviewCard.tsx        reseña con insignia de cuenta verificada, voto útil y reporte
  Composer.tsx          formulario por pasos con validación en vivo + modo edición
  ProposePanel.tsx      proponer profesor o materia faltante
  AccountView.tsx       guardados, mis reseñas (editar/eliminar), propuestas
  AboutDrawer.tsx       crédito "Created by Kaiser" + protocolo anti-troll
  ui/Telemetry.tsx      CountUp, MetricBar, Waveform, PulseDot, ScoreGauge, TagChip
  ui/Sheet.tsx          panel lateral animado
  providers/            Auth, Toast, MotionConfig
hooks/                  useCatalog (catálogo completo en memoria → filtros instantáneos), useSaved
lib/                    cliente Supabase (navegador/servidor), constantes, tipos, validación
middleware.ts           refresca la sesión de Supabase
supabase/
  schema.sql            tablas, índices, triggers, vistas, RLS
  seed.sql              carreras y materias
  seed_professors.sql   plantilla de profesores (generada desde data/profesores_itch_limpio.csv)
  seed_reticulas.sql    materias oficiales de 10 carreras (generada desde data/reticulas/materias.tsv)
  seed_grupos.sql       quién imparte qué (lista oficial de grupos, data/grupos/)
data/
  raw/                  lista original (solo nombre + departamento)
  profesores_itch_limpio.csv  lista limpia y revisable (estado: ok / revisar / descartado)
scripts/
  clean-professors.mjs  limpia la lista cruda → CSV
  professors-to-sql.mjs CSV (filas "ok") → seed_professors.sql
  reticulas-to-sql.mjs  materias.tsv (retículas TecNM) → seed_reticulas.sql
```

### Esquema SQL (resumen)
| Tabla / vista | Propósito |
|---|---|
| `profiles` | Alias público `EST-XXXXXX` y la bandera `is_institutional`. Lo crea un trigger sobre `auth.users`. El correo **nunca** sale de `auth`. |
| `majors`, `subjects`, `major_subjects` | Carreras y materias, relación N:M con semestre (una materia de tronco común pertenece a todas las carreras). |
| `professors`, `professor_subjects` | Quién imparte qué. |
| `reviews` | 4 criterios (1–5), recomendación, hasta 5 etiquetas de una lista cerrada, semestre cursado y comentario de 40 a 1200 caracteres. `UNIQUE (user_id, professor_id, subject_id)`. |
| `review_votes` | Votos de "útil". No puedes votar tu propia reseña. |
| `saved_professors` | Marcadores privados. |
| `review_reports` | Un reporte por cuenta por reseña. Con 3 reportes la reseña se oculta automáticamente. |
| `proposals` | Profesores o materias que faltan, en espera de aprobación. |
| `professor_stats`, `professor_subject_stats` | Promedios en vivo (vistas con `security_invoker`). |
| `review_feed` | Reseñas públicas con alias, votos, `is_mine`. Sin `user_id` ni correo. |

**Capas anti-troll (las aplica la base de datos, no solo el cliente):**
1. RLS: solo usuarios autenticados escriben, y solo sus propias filas.
2. Privilegios por columna: los clientes no pueden modificar `hidden`, `report_count`, las fechas ni mover una reseña a otro profesor.
3. El trigger `reviews_guard` bloquea groserías, enlaces y menciones, spam de caracteres repetidos y textos en MAYÚSCULAS. También impone 60 s entre reseñas, 8 por día y 30 s entre ediciones.
4. Reportes que ocultan automáticamente, sin autorreportes y con límite diario. Propuestas limitadas a 5 por día.
5. El cliente repite las mismas validaciones (`lib/validation.ts`) para dar retroalimentación inmediata.

---

## 2. Supabase
1. Crea un proyecto en <https://supabase.com>.
2. **SQL Editor** → ejecuta en orden: `supabase/schema.sql`, `supabase/seed.sql`, `supabase/seed_professors.sql`, `supabase/seed_reticulas.sql` y `supabase/seed_grupos.sql`.
3. **Authentication → Providers → Email**: activado, con **Confirm email** apagado (los correos de Supabase no llegaban bien a Outlook del Tec). En su lugar hay anti-bots:
   - **CAPTCHA (Cloudflare Turnstile)**: crea un widget en <https://dash.cloudflare.com> → Turnstile (modo *Managed*, hostnames `itch-evalua.vercel.app` y `localhost`). La **Site Key** va en `NEXT_PUBLIC_TURNSTILE_SITE_KEY` (`.env.local` y Vercel). La **Secret Key** va en **Authentication → Attack Protection → CAPTCHA protection** (provider *Turnstile*). Agrega primero la Site Key y publica; después activa el CAPTCHA en Supabase.
   - **Cuentas nuevas** (trigger `reviews_guard`): 10 min antes de la primera reseña y máximo 3 al día durante la primera semana.
4. **Authentication → URL Configuration**:
   - Site URL: `http://localhost:3000` (cámbiala por tu dominio de Vercel cuando despliegues).
   - Redirect URLs: `http://localhost:3000/auth/callback` y `https://TU-APP.vercel.app/auth/callback`.
5. **Project Settings → API**: copia la *Project URL* y la llave *anon / publishable*.
6. Opcional: para aceptar solo correos `@chihuahua.tecnm.mx`, descomenta el bloque marcado en `handle_new_user()` dentro de `schema.sql` y vuelve a ejecutarlo.

**Moderación:** revisa `review_reports` y `proposals` en el Table Editor. Para aprobar una propuesta, inserta en `professors` / `subjects` / `professor_subjects` y cambia `status` a `approved`. Como administrador (rol postgres) no te afectan los límites de los triggers.

**Quién da qué materia:** no se precarga. Al evaluar, el estudiante elige profesor y materia libremente; la primera reseña de esa combinación la registra en `professor_subjects` (trigger `reviews_link_subject_trg`). Mientras tanto, los filtros por carrera/materia también sugieren a los profesores del departamento afín (`MAJOR_DEPARTMENTS` en `lib/constants.ts`). Si una combinación es incorrecta, bórrala de `professor_subjects` en el Table Editor.

**Actualizar la plantilla de profesores:** edita `data/profesores_itch_limpio.csv` (cambia `estado` a `ok` para incluir a alguien, o corrige nombres/departamentos) y ejecuta:
```powershell
node scripts/professors-to-sql.mjs
```
Luego corre `supabase/seed_professors.sql` en el SQL Editor (es idempotente). Para dar de baja a un profesor sin perder sus reseñas: `update professors set is_active = false where full_name = '...';`

> Las claves de materia (`CB-01`, `SC-01`…) son internas; verifica nombres contra la retícula oficial del TecNM.

## 3. Correr en local
Requisitos: Node.js 18.18 o superior (se recomienda la versión 20 LTS).
```powershell
Copy-Item .env.example .env.local   # luego pega tus llaves de Supabase
npm install
npm run dev
```
Abre <http://localhost:3000>.

## 4. GitHub
```powershell
git init
git add .
git commit -m "ITCH Evalúa: versión inicial"
git branch -M main
git remote add origin https://github.com/TU-USUARIO/itch-evalua.git
git push -u origin main
```
`.env.local` está en `.gitignore`, así que nunca subas tus llaves.

## 5. Vercel
1. <https://vercel.com/new> → importa el repositorio (Vercel detecta Next.js automáticamente).
2. **Environment Variables** (Production + Preview + Development):
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
3. Haz clic en Deploy. Después agrega `https://TU-APP.vercel.app/auth/callback` a las Redirect URLs de Supabase y actualiza la Site URL.

## 6. Cómo extenderlo
- **Nueva carrera:** agrega una fila en `majors` y sus filas en `major_subjects`.
- **Nueva etiqueta:** agrégala en `public.allowed_tags()` (SQL) **y** en `TAGS` (`lib/constants.ts`).
- **Palabras bloqueadas:** edita `public.abuse_reason()` y `lib/validation.ts`.
