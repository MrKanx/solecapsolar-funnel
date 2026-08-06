import { createRouter, createWebHistory, type RouteMeta } from 'vue-router'
import FunnelView from '../views/FunnelView.vue'
import VideoView from '../views/VideoView.vue'
import PrivacyPolicyView from '../views/PrivacyPolicyView.vue'
import LegalNoticeView from '../views/LegalNoticeView.vue'
import BookingView from '../views/BookingView.vue'
import BookedView from '../views/BookedView.vue'
import NoSpaceView from '../views/NoSpaceView.vue'

import 'vue-router'
import { captureFbParams } from '../utils/fbclid'

declare module 'vue-router' {
  interface RouteMeta {
    title: string
    description: string
    canonical: string
    ogTitle: string
    ogDescription: string
    ogUrl: string
    jsonLd?: object[]
  }
}

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  scrollBehavior: () => ({ top: 0, behavior: 'instant' }),
  routes: [
    {
      path: '/',
      alias: '/registro-vsl-tr',
      name: 'funnel',
      component: FunnelView,
      meta: {
        title: 'Solecap Solar | Ingeniería Fotovoltaica de Alto Rendimiento',
        description:
          'Solecap Solar — Ingeniería fotovoltaica de alto nivel para empresas y residencias exclusivas. Reduce hasta un 90% tu planilla de luz con diseño de precisión, respaldo con baterías y legalización completa.',
        canonical: 'https://solecapsolar.ec/',
        ogTitle: 'Solecap Solar | Ingeniería Fotovoltaica de Alto Rendimiento',
        ogDescription:
          'Deja de rentarle energía a la red pública. Reduce hasta un 90% tu planilla de luz con sistemas on-grid, off-grid e híbridos diseñados a la medida.',
        ogUrl: 'https://solecapsolar.ec/',
      } satisfies RouteMeta,
    },
    {
      path: '/ver-video',
      name: 'video',
      component: VideoView,
      meta: {
        title: 'Mira el video | Solecap Solar — Paso 1 de 2',
        description: 'Descubre cómo la ingeniería fotovoltaica de Solecap Solar reduce hasta un 90% tu planilla de luz con diseño de precisión y respaldo con baterías.',
        canonical: 'https://solecapsolar.ec/ver-video',
        ogTitle: 'Mira el video | Solecap Solar',
        ogDescription: 'Ve el video y agenda tu sesión de valoración técnica gratuita con Osvaldo Alvarado.',
        ogUrl: 'https://solecapsolar.ec/ver-video',
      } satisfies RouteMeta,
    },
    {
      path: '/agendar',
      name: 'booking',
      component: BookingView,
      meta: {
        title: 'Agenda tu Valoración | Solecap Solar — Paso 2 de 2',
        description: 'Selecciona el día y hora para tu sesión de valoración técnica gratuita con el equipo de ingeniería de Solecap Solar.',
        canonical: 'https://solecapsolar.ec/agendar',
        ogTitle: 'Agenda tu Valoración | Solecap Solar',
        ogDescription: 'Elige tu horario y reserva tu valoración fotovoltaica gratuita.',
        ogUrl: 'https://solecapsolar.ec/agendar',
      } satisfies RouteMeta,
    },
    {
      path: '/cita-confirmada',
      name: 'booked',
      component: BookedView,
      meta: {
        title: 'Valoración Confirmada | Solecap Solar',
        description: 'Tu sesión de valoración técnica con Solecap Solar está confirmada. Revisa tu correo.',
        canonical: 'https://solecapsolar.ec/cita-confirmada',
        ogTitle: 'Valoración Confirmada | Solecap Solar',
        ogDescription: 'Tu valoración fotovoltaica está reservada. Te contactaremos pronto.',
        ogUrl: 'https://solecapsolar.ec/cita-confirmada',
      } satisfies RouteMeta,
    },
    {
      path: '/sin-espacio',
      name: 'no-space',
      component: NoSpaceView,
      meta: {
        title: 'Sin Cupos Disponibles | Solecap Solar',
        description: 'En este momento los cupos de valoración técnica de Solecap Solar están completos.',
        canonical: 'https://solecapsolar.ec/sin-espacio',
        ogTitle: 'Sin Cupos Disponibles | Solecap Solar',
        ogDescription: 'Los cupos de valoración están completos. Te avisaremos cuando haya disponibilidad.',
        ogUrl: 'https://solecapsolar.ec/sin-espacio',
      } satisfies RouteMeta,
    },
    {
      path: '/politicas-privacidad',
      name: 'privacy-policy',
      component: PrivacyPolicyView,
      meta: {
        title: 'Política de Privacidad | Solecap Solar',
        description: 'Política de privacidad de Solecap Solar. Información sobre el tratamiento de datos personales.',
        canonical: 'https://solecapsolar.ec/politicas-privacidad',
        ogTitle: 'Política de Privacidad | Solecap Solar',
        ogDescription: 'Política de privacidad de Solecap Solar.',
        ogUrl: 'https://solecapsolar.ec/politicas-privacidad',
      } satisfies RouteMeta,
    },
    {
      path: '/aviso-legal',
      name: 'legal-notice',
      component: LegalNoticeView,
      meta: {
        title: 'Aviso Legal | Solecap Solar',
        description: 'Aviso legal de Solecap Solar. Términos y condiciones de uso del sitio web.',
        canonical: 'https://solecapsolar.ec/aviso-legal',
        ogTitle: 'Aviso Legal | Solecap Solar',
        ogDescription: 'Aviso legal de Solecap Solar.',
        ogUrl: 'https://solecapsolar.ec/aviso-legal',
      } satisfies RouteMeta,
    },
  ],
})

// ── SEO dinámico por ruta ──────────────────────────────────────────────────────
const setMeta = (name: string, content: string) => {
  let el = document.querySelector<HTMLMetaElement>(`meta[name="${name}"]`)
  if (!el) { el = document.createElement('meta'); el.name = name; document.head.appendChild(el) }
  el.content = content
}

const setOgMeta = (property: string, content: string) => {
  let el = document.querySelector<HTMLMetaElement>(`meta[property="${property}"]`)
  if (!el) { el = document.createElement('meta'); el.setAttribute('property', property); document.head.appendChild(el) }
  el.content = content
}

const setCanonical = (href: string) => {
  let el = document.querySelector<HTMLLinkElement>('link[rel="canonical"]')
  if (!el) { el = document.createElement('link'); el.rel = 'canonical'; document.head.appendChild(el) }
  el.href = href
}

router.afterEach((to) => {
  const meta = to.meta
  document.title = meta.title ?? 'Solecap Solar'
  setMeta('description', meta.description ?? '')
  setOgMeta('og:title', meta.ogTitle ?? meta.title ?? '')
  setOgMeta('og:description', meta.ogDescription ?? meta.description ?? '')
  setOgMeta('og:url', meta.ogUrl ?? '')
  setOgMeta('twitter:title', meta.ogTitle ?? meta.title ?? '')
  setOgMeta('twitter:description', meta.ogDescription ?? meta.description ?? '')
  setCanonical(meta.canonical ?? '')
})

// ── Router Guards ──────────────────────────────────────────────────────────────
const IS_DEV = typeof window !== 'undefined' && window.location.hostname === 'localhost'
const BOOKED_TTL_MS = 24 * 60 * 60 * 1000
const DISQ_TTL_MS   = 48 * 60 * 60 * 1000

const readTimestamp = (key: string): number | null => {
  const raw = localStorage.getItem(key)
  if (!raw) return null
  const n = Number(raw)
  return Number.isFinite(n) && n > 0 ? n : null
}

const isFresh = (key: string, ttl: number): boolean => {
  const ts = readTimestamp(key)
  if (ts === null) return false
  if (Date.now() - ts <= ttl) return true
  localStorage.removeItem(key)
  return false
}

const PUBLIC_ROUTES = ['privacy-policy', 'legal-notice']

router.beforeEach((to, from, next) => {
  captureFbParams()
  const routeName = to.name as string
  if (IS_DEV) return next()
  if (PUBLIC_ROUTES.includes(routeName)) return next()

  const bookedFresh = isFresh('os_booked_at', BOOKED_TTL_MS)
  const disqFresh   = isFresh('os_disq_at',   DISQ_TTL_MS)

  if (routeName === 'booked') {
    if (!bookedFresh) return next({ name: 'funnel' })
    return next()
  }

  if (bookedFresh) {
    return next({ name: 'booked' })
  }

  if (disqFresh && ['booking', 'booked'].includes(routeName)) {
    return next({ name: 'no-space' })
  }

  if (routeName === 'no-space' && !disqFresh) {
    return next({ name: 'funnel' })
  }

  next()
})

export default router
