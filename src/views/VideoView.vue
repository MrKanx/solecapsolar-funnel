<script setup lang="ts">
import { ref, onMounted, onBeforeUnmount, computed } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import CalendarModal from '@/components/CalendarModal.vue'
import { trackMeta } from '@/utils/capi'
import { trackStage } from '@/utils/ghl'
import { getStoredFbParams } from '@/utils/fbclid'

const router = useRouter()

const VIDEO_DURATION_SECONDS = import.meta.env.DEV ? 3 : 120
const COUNTDOWN_SECONDS = VIDEO_DURATION_SECONDS

const calendarOpen = ref(false)
const ctaUnlocked = ref(false)
const secondsLeft = ref(COUNTDOWN_SECONDS)
let countdownInterval: ReturnType<typeof setInterval> | null = null

const captureOpen = ref(false)
const captureSubmitting = ref(false)
const captureForm = ref({
  nombre: '',
  apellido: '',
  negocio: '',
  email: '',
  telefono: '',
})
const captureTouched = ref({
  nombre: false,
  apellido: false,
  negocio: false,
  email: false,
  telefono: false,
})

const captureErrors = computed(() => {
  const errors: Record<string, string> = {}
  if (!captureForm.value.nombre.trim()) errors.nombre = 'Ingresa tu nombre'
  if (!captureForm.value.apellido.trim()) errors.apellido = 'Ingresa tu apellido'
  if (!captureForm.value.negocio.trim()) errors.negocio = 'Ingresa tu negocio'
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(captureForm.value.email)) errors.email = 'Ingresa un email válido'
  if (captureForm.value.telefono.trim().length < 7) errors.telefono = 'Ingresa un teléfono válido'
  return errors
})

const formattedTime = () => {
  const m = Math.floor(secondsLeft.value / 60)
  const s = secondsLeft.value % 60
  return `${m}:${s.toString().padStart(2, '0')}`
}

const startCountdown = () => {
  if (countdownInterval) return
  countdownInterval = setInterval(() => {
    if (secondsLeft.value > 0) {
      secondsLeft.value--
    } else {
      ctaUnlocked.value = true
      if (countdownInterval) clearInterval(countdownInterval)
      countdownInterval = null
    }
  }, 1000)
}

const savedContact = localStorage.getItem('os_contact')
let parsedContact: Record<string, string> | null = null
if (savedContact) {
  try {
    parsedContact = JSON.parse(savedContact)
  } catch {
    parsedContact = null
  }
}

const requiresCapture = !parsedContact || !parsedContact.email

onMounted(() => {
  trackMeta('ViewContent', {
    content_name: 'VSL Video Page',
    content_category: 'video',
    content_ids: ['vsl-solar'],
  })

  if (requiresCapture) {
    captureOpen.value = true
  } else {
    startCountdown()
    initWistiaPlayer()
  }
})

onBeforeUnmount(() => {
  if (countdownInterval) clearInterval(countdownInterval)
})

const submitCapture = async () => {
  captureTouched.value = { nombre: true, apellido: true, negocio: true, email: true, telefono: true }
  if (Object.keys(captureErrors.value).length > 0) return

  captureSubmitting.value = true
  const payload = {
    ...captureForm.value,
    timestamp: new Date().toISOString(),
    page: 'video-capture',
    source: 'solecap-solar-funnel',
    ...getStoredFbParams(),
  }

  try {
    const webhookUrl = import.meta.env.VITE_WEBHOOK_REGISTRO ?? 'https://services.leadconnectorhq.com/hooks/dsDJIvLtfPylqdpLiZWF/webhook-trigger/p5fTyvEJOjffD9N8tFom'
    if (webhookUrl) {
      try {
        await fetch(webhookUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        })
      } catch {
        await fetch(webhookUrl, {
          method: 'POST',
          mode: 'no-cors',
          headers: { 'Content-Type': 'text/plain' },
          body: JSON.stringify(payload),
        }).catch(() => {})
      }
    }
  } catch {
    // fail silently; localStorage is the source of truth
  }

  localStorage.setItem('os_contact', JSON.stringify({
    nombre: captureForm.value.nombre,
    apellido: captureForm.value.apellido,
    negocio: captureForm.value.negocio,
    email: captureForm.value.email,
    telefono: captureForm.value.telefono,
    timestamp: Date.now(),
  }))

  trackMeta('CompleteRegistration', {
    content_name: 'Video Capture Form',
    status: true,
  })

  trackStage('video_capture', {
    email: captureForm.value.email,
    phone: captureForm.value.telefono,
    firstName: captureForm.value.nombre,
    lastName: captureForm.value.apellido,
    negocio: captureForm.value.negocio,
  })

  captureSubmitting.value = false
  captureOpen.value = false
  startCountdown()
  initWistiaPlayer()
}

// Wistia player control
const playerReady = ref(false)
const isPlaying = ref(false)
let wistiaEmbed: any = null

const initWistiaPlayer = () => {
  if (typeof window === 'undefined') return
  const wq = (window as any)._wq
  if (!wq) {
    setTimeout(initWistiaPlayer, 200)
    return
  }

  wq.push({
    id: 'mci3u9tvim',
    options: {
      autoPlay: true,
      muted: false,
      controlsVisibleOnLoad: false,
      playButton: false,
      smallPlayButton: false,
      playBar: false,
      volumeControl: false,
      fullscreenButton: false,
      settingsControl: false,
      seo: false,
      videoFoam: false,
      plugin: {
        cropFill: { src: '//fast.wistia.com/labs/crop-fill/plugin.js' },
      },
    },
    onReady: (video: any) => {
      wistiaEmbed = video
      playerReady.value = true

      video.play().catch(() => {
        // autoplay may be blocked; user can click play
      })

      video.bind('play', () => {
        isPlaying.value = true
        return video.unbind
      })

      video.bind('pause', () => {
        isPlaying.value = false
        return video.unbind
      })

      video.bind('seek', (_: any, data: any) => {
        // block manual seeking: force back to last known time or start
        const safeTime = data.lastTime || 0
        video.time(safeTime)
        return video.unbind
      })

      video.bind('end', () => {
        secondsLeft.value = 0
        ctaUnlocked.value = true
        trackMeta('ViewContent', {
          content_name: 'VSL Watched Complete',
          content_category: 'video',
          value: 1,
        })
        return video.unbind
      })
    },
  })
}

const togglePlay = () => {
  if (!wistiaEmbed) return
  if (isPlaying.value) {
    wistiaEmbed.pause()
  } else {
    wistiaEmbed.play()
  }
}
</script>

<template>
  <div class="vv-page">
    <header class="vv-topbar">
      <RouterLink to="/" class="vv-topbar__logo">
        <i class="fa-solid fa-solar-panel" aria-hidden="true"></i>
        <span>SOLECAP SOLAR</span>
      </RouterLink>
    </header>

    <main class="vv-main">
      <div class="vv-stepper">
        <div class="vv-stepper__pill">
          <span class="vv-stepper__dot"></span>
          <span class="vv-stepper__dot vv-stepper__dot--active"></span>
          <span class="vv-stepper__label">Paso 2 de 3</span>
        </div>
      </div>

      <section class="vv-headline">
        <p class="vv-eyebrow">
          <i class="fa-solid fa-sun" aria-hidden="true"></i>
          Antes de agendar
        </p>
        <h1 class="vv-h1">
          Descubre cómo las empresas líderes del Ecuador
          <span class="vv-accent">eligen Solecap Solar</span>
        </h1>
        <p class="vv-subtitle">
          Ve el video completo. Osvaldo Alvarado te explica por qué un sistema solar bien diseñado
          reduce tu factura eléctrica hasta un 95% y blinda tu empresa contra los aumentos de luz.
        </p>
      </section>

      <div class="vv-video-wrapper">
        <div class="vv-video-ratio">
          <wistia-player media-id="mci3u9tvim" aspect="1.7777777777777777"></wistia-player>

          <button
            v-if="playerReady"
            class="vv-play-pill"
            :class="{ 'vv-play-pill--playing': isPlaying }"
            type="button"
            aria-label="Pausar"
            @click="togglePlay"
          >
            <i
              class="fa-solid"
              :class="isPlaying ? 'fa-pause' : 'fa-play'"
              aria-hidden="true"
            ></i>
            <span>{{ isPlaying ? 'Pausar' : 'Reproducir' }}</span>
          </button>
        </div>
      </div>

      <div class="vv-cta-section">
        <div v-if="!ctaUnlocked" class="vv-cta-locked" aria-live="polite">
          <i class="fa-solid fa-clock vv-cta-locked__icon" aria-hidden="true"></i>
          <p class="vv-cta-locked__text">
            El botón se habilitará en <strong>{{ formattedTime() }}</strong>
          </p>
          <div class="vv-cta-locked__bar-wrap" aria-hidden="true">
            <div
              class="vv-cta-locked__bar"
              :style="{ width: ((COUNTDOWN_SECONDS - secondsLeft) / COUNTDOWN_SECONDS * 100) + '%' }"
            />
          </div>
        </div>

        <button
          v-else
          class="vv-cta-btn"
          @click="calendarOpen = true"
        >
          <i class="fa-solid fa-calendar-check" aria-hidden="true"></i>
          AGENDAR MI ASESORÍA SOLAR
        </button>

        <p class="vv-cta-sub">
          <i class="fa-solid fa-lock" aria-hidden="true"></i>
          100% gratuito &nbsp;·&nbsp; Sin compromiso &nbsp;·&nbsp; Cupos limitados
        </p>
      </div>

      <section class="vv-authority" aria-labelledby="authority-heading">
        <div class="vv-authority__inner">
          <div class="vv-authority__photo-wrap">
            <div class="vv-authority__avatar" aria-hidden="true">
              <i class="fa-solid fa-helmet-safety"></i>
            </div>
          </div>
          <div class="vv-authority__content">
            <p class="vv-authority__eyebrow">Líder y Fundador</p>
            <h2 id="authority-heading" class="vv-authority__name">Osvaldo Alvarado</h2>
            <p class="vv-authority__role">Ingeniero Fotovoltaico — Especialista en Autoconsumo Empresarial</p>
            <p class="vv-authority__bio">
              Con más de 15 años de experiencia en energía solar y proyectos de alto rendimiento,
              he diseñado sistemas que transforman la operación de empresas en Ecuador.
              Mi filosofía es simple: <strong>cada panel mal dimensionado es dinero que no
              vuelve</strong>. Por eso en Solecap diseñamos con precisión técnica, no con promesas de
              venta.
            </p>
            <ul class="vv-authority__creds" role="list">
              <li><i class="fa-solid fa-check-circle" aria-hidden="true"></i> Ingeniería fotovoltaica para empresas e industrias</li>
              <li><i class="fa-solid fa-check-circle" aria-hidden="true"></i> Diseño a medida con análisis de consumo real</li>
              <li><i class="fa-solid fa-check-circle" aria-hidden="true"></i> Acompañamiento técnico desde la auditoría hasta la puesta en marcha</li>
            </ul>
          </div>
        </div>
      </section>
    </main>

    <footer class="vv-footer">
      <nav class="vv-footer__links" aria-label="Legal">
        <RouterLink to="/politicas-privacidad">Política de Privacidad</RouterLink>
        <RouterLink to="/aviso-legal">Aviso Legal</RouterLink>
      </nav>
      <p class="vv-footer__copy">© {{ new Date().getFullYear() }} Solecap Solar. Todos los derechos reservados.</p>
    </footer>
  </div>

  <CalendarModal :open="calendarOpen" @close="calendarOpen = false" />

  <Teleport to="body">
    <Transition name="capture-fade">
      <div v-if="captureOpen" class="capture-overlay" role="dialog" aria-modal="true" aria-labelledby="capture-title">
        <div class="capture-modal">
          <div class="capture-modal__header">
            <h2 class="capture-modal__logo-text">SOLECAP SOLAR</h2>
            <h2 id="capture-title" class="capture-modal__title">
              Antes de ver el video, <span>confirma tus datos</span>
            </h2>
            <p class="capture-modal__sub">Para personalizar tu diagnóstico solar</p>
          </div>
          <form class="capture-modal__form" @submit.prevent="submitCapture" novalidate>
            <div class="capture-row">
              <div class="capture-field" :class="{ error: captureTouched.nombre && captureErrors.nombre }">
                <label>Nombre</label>
                <input v-model="captureForm.nombre" type="text" placeholder="Ej: Juan" @blur="captureTouched.nombre = true" />
                <span v-if="captureTouched.nombre && captureErrors.nombre" class="capture-field__error">{{ captureErrors.nombre }}</span>
              </div>
              <div class="capture-field" :class="{ error: captureTouched.apellido && captureErrors.apellido }">
                <label>Apellido</label>
                <input v-model="captureForm.apellido" type="text" placeholder="Ej: Pérez" @blur="captureTouched.apellido = true" />
                <span v-if="captureTouched.apellido && captureErrors.apellido" class="capture-field__error">{{ captureErrors.apellido }}</span>
              </div>
            </div>
            <div class="capture-field" :class="{ error: captureTouched.negocio && captureErrors.negocio }">
              <label>Tu negocio</label>
              <input v-model="captureForm.negocio" type="text" placeholder="Ej: Industria XYZ" @blur="captureTouched.negocio = true" />
              <span v-if="captureTouched.negocio && captureErrors.negocio" class="capture-field__error">{{ captureErrors.negocio }}</span>
            </div>
            <div class="capture-field" :class="{ error: captureTouched.email && captureErrors.email }">
              <label>Email</label>
              <input v-model="captureForm.email" type="email" placeholder="tu@empresa.com" @blur="captureTouched.email = true" />
              <span v-if="captureTouched.email && captureErrors.email" class="capture-field__error">{{ captureErrors.email }}</span>
            </div>
            <div class="capture-field" :class="{ error: captureTouched.telefono && captureErrors.telefono }">
              <label>Teléfono</label>
              <input v-model="captureForm.telefono" type="tel" placeholder="+593 98 000 0000" @blur="captureTouched.telefono = true" />
              <span v-if="captureTouched.telefono && captureErrors.telefono" class="capture-field__error">{{ captureErrors.telefono }}</span>
            </div>
            <button type="submit" class="capture-submit" :disabled="captureSubmitting">
              <span v-if="!captureSubmitting">
                <i class="fa-solid fa-play" aria-hidden="true"></i>
                Ver el video
              </span>
              <span v-else>
                <i class="fa-solid fa-spinner fa-spin" aria-hidden="true"></i>
                Cargando...
              </span>
            </button>
          </form>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<style lang="scss" scoped>
@use '@/styles/fonts.modules.scss' as fonts;
@use '@/styles/colorVariables.module.scss' as colors;

.vv-page {
  min-height: 100vh;
  background: #ffffff;
  color: colors.$OS-DARK;
  display: flex;
  flex-direction: column;
}

.vv-topbar {
  background: #ffffff;
  border-bottom: 1px solid #E8EDF5;
  padding: 0.9rem 1.5rem;
  display: flex;
  justify-content: center;
  position: sticky;
  top: 0;
  z-index: 100;
  box-shadow: 0 1px 8px rgba(0, 0, 0, 0.05);

  &__logo {
    display: inline-flex;
    align-items: center;
    gap: 0.5rem;
    font-family: fonts.$font-principal;
    font-weight: 800;
    font-size: 1.25rem;
    letter-spacing: 0.05em;
    color: colors.$OS-NAVY;
    text-decoration: none;

    i { color: colors.$OS-ORANGE; }
  }
}

.vv-main {
  flex: 1;
  max-width: 720px;
  margin: 0 auto;
  padding: 2rem 1.5rem 3rem;
  width: 100%;
}

.vv-stepper {
  display: flex;
  justify-content: center;
  margin-bottom: 1.75rem;

  &__pill {
    display: inline-flex;
    align-items: center;
    gap: 0.5rem;
    background: #F5F8FF;
    border: 1px solid #E4EDF7;
    border-radius: 999px;
    padding: 0.4rem 1rem;
  }

  &__dot {
    width: 10px;
    height: 10px;
    border-radius: 50%;
    background: #D0DBE8;
    transition: background 0.2s;
    &--active { background: colors.$OS-NAVY; }
  }

  &__label {
    font-family: fonts.$font-interface;
    font-size: 0.78rem;
    font-weight: 600;
    color: #7A8EA5;
    letter-spacing: 0.03em;
  }
}

.vv-eyebrow {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  font-family: fonts.$font-interface;
  font-size: 0.76rem;
  font-weight: 700;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: colors.$OS-NAVY;
  margin: 0 0 0.75rem;
  i { font-size: 0.75rem; }
}

.vv-headline { margin-bottom: 1.75rem; }

.vv-h1 {
  @include fonts.heading-font(800);
  font-size: clamp(1.7rem, 4vw, 2.5rem);
  color: colors.$OS-DARK;
  line-height: 1.2;
  margin: 0 0 0.75rem;
  letter-spacing: -0.025em;
}

.vv-accent { color: colors.$OS-ORANGE; }

.vv-subtitle {
  font-size: 0.95rem;
  color: #4A5F7A;
  line-height: 1.6;
  margin: 0;
}

.vv-video-wrapper { margin-bottom: 1.75rem; }

.vv-video-ratio {
  position: relative;
  aspect-ratio: 16 / 9;
  border-radius: 14px;
  overflow: hidden;
  box-shadow: 0 8px 32px rgba(0, 82, 165, 0.12);
  border: 1px solid #E4EDF7;
  background: colors.$OS-NAVY;

  wistia-player {
    display: block;
    width: 100%;
    height: 100%;

    &:not(:defined) {
      background: center / contain no-repeat url('https://fast.wistia.com/embed/medias/mci3u9tvim/swatch');
      display: block;
      filter: blur(5px);
      padding-top: 56.25%;
    }

    ::part(play-button),
    ::part(controls),
    ::part(play-bar),
    ::part(volume),
    ::part(fullscreen),
    ::part(settings) {
      display: none !important;
    }
  }
}

.vv-play-pill {
  position: absolute;
  bottom: 1rem;
  left: 50%;
  transform: translateX(-50%);
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  background: rgba(colors.$OS-DARK, 0.85);
  color: #ffffff;
  border: 1px solid rgba(255, 255, 255, 0.2);
  border-radius: 999px;
  padding: 0.55rem 1.1rem;
  font-family: fonts.$font-interface;
  font-size: 0.82rem;
  font-weight: 700;
  cursor: pointer;
  backdrop-filter: blur(6px);
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.25);
  transition: opacity 0.2s, transform 0.15s, background 0.2s;
  z-index: 20;
  opacity: 0.95;

  i { font-size: 0.75rem; }

  &:hover {
    background: rgba(colors.$OS-DARK, 0.95);
    transform: translateX(-50%) translateY(-1px);
    opacity: 1;
  }

  &:active {
    transform: translateX(-50%) translateY(0);
  }

  &--playing {
    opacity: 0.55;
    &:hover { opacity: 1; }
  }
}

.vv-cta-section {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.75rem;
}

.vv-cta-locked {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.6rem;
  width: 100%;
  max-width: 420px;

  &__icon { font-size: 1.4rem; color: #B0C0D5; }

  &__text {
    font-size: 0.88rem;
    color: #8A9BB5;
    margin: 0;
    strong { color: colors.$OS-NAVY; }
  }

  &__bar-wrap {
    width: 100%;
    height: 4px;
    background: #E8EDF5;
    border-radius: 99px;
    overflow: hidden;
  }

  &__bar {
    height: 100%;
    background: colors.$OS-BLUE;
    border-radius: 99px;
    transition: width 0.8s linear;
  }
}

.vv-cta-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.6rem;
  background: colors.$OS-ORANGE;
  color: #ffffff;
  border: none;
  border-radius: 12px;
  padding: 1.1rem 2.5rem;
  font-family: fonts.$font-accent;
  font-size: 1rem;
  font-weight: 800;
  letter-spacing: 0.05em;
  cursor: pointer;
  width: 100%;
  max-width: 420px;
  transition: background 0.2s, transform 0.15s, box-shadow 0.2s;
  box-shadow: 0 4px 20px rgba(colors.$OS-ORANGE, 0.35);
  &:hover { background: #D97706; transform: translateY(-1px); box-shadow: 0 8px 28px rgba(colors.$OS-ORANGE, 0.45); }
  &:active { transform: translateY(0); }
}

.vv-cta-sub {
  display: flex;
  align-items: center;
  gap: 0.4rem;
  font-size: 0.76rem;
  color: #B0C0D5;
  margin: 0;
  i { font-size: 0.7rem; }
}

.vv-authority {
  margin-top: 3.5rem;
  padding: 2rem;
  background: linear-gradient(135deg, #F5F8FF 0%, #ffffff 100%);
  border: 1px solid #E4EDF7;
  border-radius: 20px;
}

.vv-authority__inner {
  display: flex;
  gap: 1.5rem;
  align-items: flex-start;
  @media (max-width: 580px) { flex-direction: column; align-items: center; text-align: center; }
}

.vv-authority__avatar {
  width: 90px;
  height: 90px;
  border-radius: 50%;
  border: 3px solid #ffffff;
  box-shadow: 0 4px 16px rgba(0, 82, 165, 0.15);
  overflow: hidden;
  background: colors.$OS-NAVY;
  display: flex;
  align-items: center;
  justify-content: center;
  i { color: rgba(#ffffff, 0.7); font-size: 2.5rem; }
}

.vv-authority__eyebrow {
  font-size: 0.7rem;
  font-weight: 700;
  text-transform: uppercase;
  color: colors.$OS-BLUE;
  letter-spacing: 0.05em;
  margin: 0 0 0.25rem;
}

.vv-authority__name {
  @include fonts.heading-font(800);
  font-size: 1.5rem;
  color: colors.$OS-DARK;
  margin: 0 0 0.1rem;
}

.vv-authority__role {
  font-size: 0.8rem;
  color: #8A9BB5;
  margin: 0 0 1rem;
}

.vv-authority__bio {
  font-size: 0.88rem;
  color: #3A4F6A;
  line-height: 1.6;
  margin: 0 0 1.25rem;
  strong { color: colors.$OS-DARK; }
}

.vv-authority__creds {
  list-style: none;
  padding: 0;
  margin: 0;
  display: flex;
  flex-direction: column;
  gap: 0.4rem;

  li {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    font-size: 0.78rem;
    color: #4A5F7A;
    i { color: colors.$OS-BLUE; font-size: 0.75rem; }
    @media (max-width: 580px) { justify-content: center; }
  }
}

.vv-footer {
  padding: 1.5rem;
  border-top: 1px solid #F0F4FB;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.5rem;

  &__links {
    display: flex;
    gap: 1.5rem;
    a { font-size: 0.76rem; color: #B0C0D5; text-decoration: none; &:hover { color: colors.$OS-NAVY; } }
  }

  &__copy { font-size: 0.72rem; color: #C8D8ED; margin: 0; }
}

.capture-fade-enter-active,
.capture-fade-leave-active { transition: opacity 0.25s ease; }
.capture-fade-enter-from,
.capture-fade-leave-to { opacity: 0; }

.capture-overlay {
  position: fixed;
  inset: 0;
  z-index: 950;
  background: rgba(colors.$OS-DARK, 0.8);
  backdrop-filter: blur(6px);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 1rem;
}

.capture-modal {
  background: #ffffff;
  border-radius: 20px;
  width: 100%;
  max-width: 460px;
  overflow: hidden;
  box-shadow: 0 24px 80px rgba(0, 0, 0, 0.25);

  &__header {
    padding: 2rem 2rem 1.25rem;
    text-align: center;
    background: linear-gradient(135deg, #EEF4FF 0%, #F9FBFF 100%);
    border-bottom: 1px solid #E8EDF5;
  }

  &__logo-text {
    font-family: fonts.$font-principal;
    font-weight: 800;
    font-size: 1.25rem;
    letter-spacing: 0.05em;
    color: colors.$OS-NAVY;
    margin-bottom: 1rem;
  }

  &__title {
    @include fonts.heading-font(800);
    font-size: 1.3rem;
    color: colors.$OS-DARK;
    margin: 0 0 0.4rem;
    letter-spacing: -0.02em;
    span { color: colors.$OS-ORANGE; }
  }

  &__sub {
    font-size: 0.82rem;
    color: #8A9BB5;
    margin: 0;
  }

  &__form {
    padding: 1.5rem 1.75rem 2rem;
    display: flex;
    flex-direction: column;
    gap: 0.9rem;
  }
}

.capture-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 0.75rem;
  @media (max-width: 400px) { grid-template-columns: 1fr; }
}

.capture-field {
  display: flex;
  flex-direction: column;
  gap: 0.3rem;

  label {
    font-family: fonts.$font-interface;
    font-size: 0.78rem;
    font-weight: 700;
    color: #4A5F7A;
    letter-spacing: 0.02em;
  }

  input {
    border: 1.5px solid #E4EDF7;
    border-radius: 9px;
    padding: 0.7rem 0.85rem;
    font-family: fonts.$font-secondary;
    font-size: 0.88rem;
    color: colors.$OS-DARK;
    background: #FAFBFF;
    outline: none;
    transition: border-color 0.18s;
    &::placeholder { color: #B8CAE0; }
    &:focus { border-color: colors.$OS-BLUE; background: #F5F9FF; }
  }

  &.error input { border-color: colors.$OS-RED; }

  &__error { font-size: 0.73rem; color: colors.$OS-RED; }
}

.capture-submit {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.6rem;
  background: colors.$OS-ORANGE;
  color: #ffffff;
  border: none;
  border-radius: 11px;
  padding: 0.95rem 1.5rem;
  font-family: fonts.$font-accent;
  font-size: 0.95rem;
  font-weight: 800;
  letter-spacing: 0.04em;
  cursor: pointer;
  width: 100%;
  margin-top: 0.25rem;
  transition: background 0.2s, transform 0.15s;
  box-shadow: 0 4px 16px rgba(colors.$OS-ORANGE, 0.3);
  &:hover:not(:disabled) { background: #D97706; transform: translateY(-1px); }
  &:disabled { opacity: 0.6; cursor: not-allowed; }
}
</style>
