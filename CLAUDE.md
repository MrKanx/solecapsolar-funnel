# Solecap Solar — VSL Funnel Landing

## Proyecto
Este repositorio es la landing page / funnel de **Solecap Solar** (solecapsolar.ec).
Ingeniería fotovoltaica de alto rendimiento. Líder: Osvaldo Alvarado.

## Stack
- **Vue 3** + Vite 7 + TypeScript
- **SCSS** con variables en `src/styles/colorVariables.module.scss`
- **GSAP** instalado (en uso en ToolsView.vue)
- **pnpm** como package manager
- **vue-router** (rutas del funnel + legales)
- **FontAwesome 6** (CDN en index.html) — usar `<i class="fa-solid fa-...">`, NO emojis

## Flujo del Funnel (multi-paso)
```
/ (FunnelView)
  ↓ [form submit → router.push('/ver-video')]
/ver-video (VideoView)            ← VSL Wistia; CTA bloqueado 2 min prod / 3s dev; guard de contacto
  ↓ [popup CalendarModal → cualifica]
/agendar (BookingView)            ← GHL calendar iframe (pre-llenado con datos del contacto)
  ↓ [msgsndr-booking-complete]
/cita-confirmada (BookedView)     ← Confirmación final con nombre personalizado
  ↓ [no cualifica en CalendarModal]
/sin-espacio (NoSpaceView)        ← Rechazo empático + cooldown 48h
```

## LocalStorage — claves en uso
| Clave | Contenido | Quién lo escribe |
|---|---|---|
| `os_contact` | `{ nombre, apellido, negocio, email, telefono, timestamp }` | RegistrationModal + VideoView guard |
| `os_disq_at` | timestamp (ms) | CalendarModal al disqualificar (consumo < $200/mes) |
| `os_booked_at` | timestamp (ms) | BookingView al confirmar cita |

## Guards de seguridad
- **Router global** (src/router/index.ts): 3-day TTL para booking, 48h para disqualificación.
- **FunnelView**: si `os_disq_at` < 48h → redirige a `/sin-espacio` (desactivado en `localhost`)
- **CalendarModal**: `consumo_mensual === 'menos200'` → `/sin-espacio` + guarda `os_disq_at`

## GHL Calendar
- URL: `https://api.leadconnectorhq.com/widget/booking/FaFWdfpMQeN3RqhMrf4O`
- Pre-fill params: `?firstName=...&email=...&phone=` (leídos de `os_contact` clave `telefono`)
- Evento de confirmación: `postMessage(['msgsndr-booking-complete', {...}])`
- Altura dinámica: `postMessage({ type: 'booking-app', height: N })`

## Estructura clave
```
src/
  views/
    FunnelView.vue          ← / — PÁGINA PRINCIPAL (funnel VSL + RegistrationModal)
    VideoView.vue           ← /ver-video — VSL Wistia + timer 2 min + contact guard
    BookingView.vue         ← /agendar — GHL calendar iframe pre-llenado
    BookedView.vue          ← /cita-confirmada — orquestador de subcomponentes
    NoSpaceView.vue         ← /sin-espacio — rechazo + cooldown 48h
    PrivacyPolicyView.vue   ← /politicas-privacidad
    LegalNoticeView.vue     ← /aviso-legal
  components/
    RegistrationModal.vue   ← Modal de captura (nombre, apellido, email, teléfono, empresa)
    CalendarModal.vue       ← Modal de calificación 4 preguntas solares → routing
    booked/                 ← Subcomponentes de BookedView
  assets/
    logos/                  ← (pendiente: logo Solecap Solar)
  utils/
    ghl.ts                  ← Tracking webhook
    capi.ts                 ← Meta Pixel browser + CAPI server-side
    fbclid.ts               ← Atribución Meta Ads
```

## Videos
- **Wistia media-id `mci3u9tvim`** — VSL Solecap Solar

## Funnel — Contenido Solecap Solar
- **Headline**: "Deja de rentarle energía a la red pública y reduce hasta un 90% tu planilla de luz con ingeniería fotovoltaica de alto rendimiento"
- **Especialista**: Osvaldo Alvarado
- **Marca**: Solecap Solar
- **Metodología**: Sistema de Optimización Energética Integral
- **Segmentos**: Dueños de negocio, gerentes de operaciones y residencias de alto consumo
- **CTA principal**: "AGENDAR VALORACIÓN TÉCNICA GRATIS" → abre `RegistrationModal`

## Colores de marca (Solecap Solar)
```scss
$SS-NAVY:    #0A1628   // Deep navy — brand principal
$SS-BLUE:    #0077B6   // Energy blue — secundario
$SS-SUN:     #F5A623   // Sun gold — acento premium
$SS-ORANGE:  #F27D14   // Solar orange — energía
$SS-RED:     #E85D04   // CTAs / urgencia
$SS-DARK:    #0A1628   // Texto oscuro
$SS-LIGHT:   #FFF8F0   // Fondo claro
$SS-SURFACE: #FFFCF8   // Superficies/cards
```

## Fuentes
- Headings: **Outfit** (800)
- Body: **Plus Jakarta Sans**
- Accent/CTAs: **Space Grotesk**
- UI: **Manrope**

## Comandos
```bash
pnpm dev        # desarrollo local
pnpm build      # build de producción (type-check primero)
pnpm type-check # TypeScript check
pnpm format     # prettier --write src/
```

## No hacer
- No agregar Header/Footer de navegación al funnel (la app ya no los monta)
- No usar emojis — usar íconos FontAwesome (`<i class="fa-solid fa-...">`)
- HomeView y ThankYouView no existen (reemplazados por FunnelView/VideoView/BookingView)
