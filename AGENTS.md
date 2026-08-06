# Solecap Solar — VSL Funnel

**Brand**: Solecap Solar (ingeniería fotovoltaica de alto rendimiento).  
**Vocero**: Osvaldo Alvarado.

## Stack

- Vue 3 + Vite 7 + TypeScript + SCSS + Pinia + vue-router
- `@` → `./src` (vite alias)
- pnpm (`pnpm-workspace.yaml` desactiva builds nativos de `@parcel/watcher` y `esbuild`)
- FontAwesome 6 via CDN (`index.html`). Usar `<i class="fa-solid fa-...">`, NO emojis
- SCSS: `colorVariables.module.scss` auto-inyectado global via `vite.config.ts` `additionalData`
- Wistia player (`wistia-player` custom element, media-id: `mci3u9tvim`)
- Meta Pixel browser + CAPI server-side via `src/utils/capi.ts`

## Comandos

```sh
pnpm dev           # dev server (localhost)
pnpm build         # type-check → build (via npm-run-all2)
pnpm type-check    # vue-tsc --build
pnpm format        # prettier --write src/
pnpm preview       # vite preview
```

Prettier: sin semicolons, single quotes, printWidth 100.

## Rutas & flujo del funnel

```
/           → FunnelView   (landing + RegistrationModal)
/ver-video  → VideoView    (VSL + timer 2min prod / 3s dev + contact guard overlay)
/agendar    → BookingView  (GHL calendar iframe)
/cita-confirmada → BookedView
/sin-espacio → NoSpaceView (cooldown 48h)
/politicas-privacidad, /aviso-legal (públicas, sin guard)
```

Route alias: `/registro-vsl-tr` → `/`.

`ToolsView.vue` existe en disco pero **no está montado en el router**.

## Routing guards (centralizados en `src/router/index.ts`)

- **`os_booked_at`**: 3-day TTL. Si fresco → redirige todo a `/cita-confirmada`.
- **`os_disq_at`**: 48h TTL. Si fresco → bloquea `/agendar` y `/cita-confirmada` → `/sin-espacio`.
- `/sin-espacio` sin `os_disq_at` fresco → redirige a `/`.
- `/cita-confirmada` sin `os_booked_at` fresco → redirige a `/`.
- Rutas legales no tienen guard.

## LocalStorage / SessionStorage

| Key | Value | Escrito por |
|---|---|---|
| `os_contact` | `{ nombre, apellido, negocio, email, telefono, timestamp }` | `RegistrationModal` + `VideoView` capture |
| `os_disq_at` | timestamp ms | `CalendarModal` al no calificar (solo en producción) |
| `os_booked_at` | timestamp ms | `BookingView` al confirmar cita (`postMessage`) |
| `alu_page_entry` | timestamp ms | `FunnelView` onMounted |
| `os_complete_fired` | `'1'` | `BookedView` onMounted (una vez por sesión) |
| `os_fb` | `{ fbclid, fbc, fbp, utm_* }` | `captureFbParams()` en `FunnelView` |

## Calificación (CalendarModal)

4 preguntas solares: tipo de propiedad, consumo mensual, solución deseada, desafío energético.  
Descalifica si `consumo_mensual === 'menos200'` (consumo eléctrico bajo). Guarda `os_disq_at` (solo en producción). Redirige a `/sin-espacio`.

## GHL

- Calendar booking: `https://api.leadconnectorhq.com/widget/booking/FaFWdfpMQeN3RqhMrf4O` + `?firstName=...&email=...&phone=` desde `os_contact` (el objeto guardado usa clave `telefono`).
- Tracking webhook: configurable via `VITE_WEBHOOK_TRACKING` env var (`src/utils/ghl.ts` tiene fallback).
- Webhooks de registro y calificación: `VITE_WEBHOOK_REGISTRO`, `VITE_WEBHOOK_CALIFICACION`.
- Evento confirmación: `postMessage(['msgsndr-booking-complete', {...}])`
- Altura dinámica: `postMessage({ type: 'booking-app', height: N })`
- Script embed: `https://api.leadconnectorhq.com/js/form_embed.js`

## Meta Pixel + CAPI

- Pixel ID: `1729460291396561` (browser, en `index.html`).
- CAPI token: `VITE_META_CAPI_TOKEN` en `.env`.
- Eventos trackeados: `PageView`, `ViewContent`, `CompleteRegistration`, `Lead`.
- Usar `trackMeta()` desde `src/utils/capi.ts` para enviar browser Pixel + CAPI juntos.

## Env vars

Ver `.env` (no commiteado; `.gitignore` lo excluye):

```
VITE_WEBHOOK_REGISTRO
VITE_WEBHOOK_CALIFICACION
VITE_WEBHOOK_TRACKING
VITE_META_PIXEL_ID
VITE_META_CAPI_TOKEN
```

## Reglas de estilo

- Sin Header/Footer de navegación global (existen en disco, no importados)
- `BookedView`: padding centralizado en `.booked__main`
- Countdown de urgencia en Funnel: bloques de 6h
- Social proof toast (FOMO) en Funnel: rotación con 3s delay inicial, 5s visibles, 2s gap

## Meta

- `node`: `^20.19.0 || >=22.12.0`
- Sin tests, sin CI config
- Dev server permite host: `38828430451a.ngrok-free.app`
- SEO dinámico via router `afterEach`
- Dominio canonical: `https://solecapsolar.ec/`
