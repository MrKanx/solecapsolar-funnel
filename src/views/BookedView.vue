<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { trackMeta } from '@/utils/capi'

const contactName = computed(() => {
  try {
    const stored = localStorage.getItem('os_contact')
    if (!stored) return ''
    return JSON.parse(stored).nombre ?? ''
  } catch { return '' }
})

const RETURNING_THRESHOLD_MS = 10 * 60 * 1000
const isReturningVisitor = computed(() => {
  const ts = Number(localStorage.getItem('os_booked_at') ?? 0)
  if (!ts) return false
  return Date.now() - ts > RETURNING_THRESHOLD_MS
})

// ── 24h countdown until the user can register again ───────────────────────────
const BOOKED_COOLDOWN_MS = 24 * 60 * 60 * 1000
const bookedAt = computed(() => {
  const raw = localStorage.getItem('os_booked_at')
  if (!raw) return 0
  const n = Number(raw)
  return Number.isFinite(n) && n > 0 ? n : 0
})

const cooldownHours = ref('00')
const cooldownMinutes = ref('00')
const cooldownSeconds = ref('00')
let cooldownInterval: ReturnType<typeof setInterval> | null = null

const updateCooldown = () => {
  const end = bookedAt.value + BOOKED_COOLDOWN_MS
  const remaining = Math.max(0, end - Date.now())
  const totalSeconds = Math.floor(remaining / 1000)
  cooldownHours.value = String(Math.floor(totalSeconds / 3600)).padStart(2, '0')
  cooldownMinutes.value = String(Math.floor((totalSeconds % 3600) / 60)).padStart(2, '0')
  cooldownSeconds.value = String(totalSeconds % 60).padStart(2, '0')
}

const canRegisterAgain = computed(() => {
  if (!bookedAt.value) return true
  return Date.now() - bookedAt.value >= BOOKED_COOLDOWN_MS
})

onMounted(() => {
  updateCooldown()
  cooldownInterval = setInterval(updateCooldown, 1000)

  const alreadyFired = sessionStorage.getItem('os_complete_fired')
  if (!alreadyFired) {
    const contact = (() => {
      try {
        const raw = localStorage.getItem('os_contact')
        return raw ? JSON.parse(raw) : {}
      } catch { return {} }
    })()
    trackMeta('CompleteRegistration', { content_name: 'valoracion-agendada' }, {
      userData: {
        email: contact.email,
        phone: contact.telefono,
        firstName: contact.nombre,
        lastName: contact.apellido,
        country: 'ec',
      },
    })
    sessionStorage.setItem('os_complete_fired', '1')
  }
})

onUnmounted(() => {
  if (cooldownInterval) clearInterval(cooldownInterval)
})

const nextSteps = [
  {
    icon: 'fa-solid fa-envelope',
    title: 'Revisa tu email',
    body: 'Te enviamos la confirmación con todos los detalles de tu sesión de valoración técnica solar.',
  },
  {
    icon: 'fa-brands fa-whatsapp',
    title: 'Te contactamos por WhatsApp',
    body: 'El equipo de Solecap Solar te escribirá para confirmar la cita y conocer tu consumo real.',
  },
  {
    icon: 'fa-solid fa-file-invoice',
    title: 'Prepara tu información',
    body: 'Ten a mano tus últimas planillas de luz, tipo de propiedad y cualquier duda sobre respaldo energético.',
  },
]
</script>

<template>
  <div class="booked">

    <header class="booked__topbar">
      <h2 class="booked__logo-text">SOLECAP SOLAR</h2>
    </header>

    <main class="booked__main">

      <section class="booked__hero">
        <div class="booked__hero-icon" aria-hidden="true">
          <i class="fa-solid fa-circle-check"></i>
        </div>

        <template v-if="isReturningVisitor">
          <p class="booked__hero-eyebrow">
            <i class="fa-solid fa-calendar-check" aria-hidden="true"></i>
            Ya tienes una cita agendada
          </p>
          <h1 class="booked__hero-title">
            <template v-if="contactName">
              {{ contactName }}, ya tenemos tu valoración agendada
            </template>
            <template v-else>
              Ya tenemos tu valoración agendada
            </template>
          </h1>
          <p class="booked__hero-subtitle">
            Tu sesión de valoración técnica con Solecap Solar está confirmada. Revisa tu correo
            o WhatsApp para todos los detalles. Si necesitas reagendar, escríbenos.
          </p>
        </template>

        <template v-else>
          <h1 class="booked__hero-title">
            <template v-if="contactName">
              ¡Listo, {{ contactName }}!
            </template>
            <template v-else>
              ¡Tu valoración está confirmada!
            </template>
          </h1>
          <p class="booked__hero-subtitle">
            Tu sesión de valoración técnica con Solecap Solar ha sido agendada correctamente.
            En breve recibirás todos los detalles.
          </p>
        </template>
      </section>

      <section class="booked__cooldown" aria-labelledby="cooldown-heading" v-if="bookedAt && !canRegisterAgain">
        <div class="booked__cooldown-icon" aria-hidden="true">
          <i class="fa-solid fa-clock"></i>
        </div>
        <div class="booked__cooldown-body">
          <p id="cooldown-heading" class="booked__cooldown-label">Podrás agendar una nueva valoración en</p>
          <div class="booked__cooldown-timer" aria-live="polite">
            <span class="booked__cooldown-block"><strong>{{ cooldownHours }}</strong><small>h</small></span>
            <span class="booked__cooldown-sep" aria-hidden="true">:</span>
            <span class="booked__cooldown-block"><strong>{{ cooldownMinutes }}</strong><small>m</small></span>
            <span class="booked__cooldown-sep" aria-hidden="true">:</span>
            <span class="booked__cooldown-block"><strong>{{ cooldownSeconds }}</strong><small>s</small></span>
          </div>
          <p class="booked__cooldown-hint">Mientras tanto, revisa tu email y prepara tus planillas de luz.</p>
        </div>
      </section>

      <section class="booked__steps" aria-labelledby="steps-heading">
        <p id="steps-heading" class="booked__steps-label">Próximos pasos</p>
        <div class="booked__steps-grid">
          <div v-for="(step, i) in nextSteps" :key="i" class="booked__step">
            <div class="booked__step-num" aria-hidden="true">{{ String(i + 1).padStart(2, '0') }}</div>
            <div class="booked__step-icon" aria-hidden="true">
              <i :class="step.icon"></i>
            </div>
            <h3 class="booked__step-title">{{ step.title }}</h3>
            <p class="booked__step-body">{{ step.body }}</p>
          </div>
        </div>
      </section>

      <section class="booked__team" aria-labelledby="team-heading">
        <p id="team-heading" class="booked__team-label">Tu equipo</p>
        <div class="booked__team-card">
          <div class="booked__team-avatar" aria-hidden="true">
            <i class="fa-solid fa-helmet-safety"></i>
          </div>
          <div class="booked__team-info">
            <strong class="booked__team-name">Osvaldo Alvarado</strong>
            <span class="booked__team-role">Fundador — Ingeniería Fotovoltaica de Alto Rendimiento</span>
            <p class="booked__team-note">
              "No necesitas un kit solar de suerte. Necesitas un sistema blindado de ingeniería que convierta el sol en un activo financiero real para tu empresa o tu hogar."
            </p>
          </div>
        </div>
      </section>

      <p class="booked__disclaimer">
        <i class="fa-solid fa-circle-info" aria-hidden="true"></i>
        Los ahorros mencionados en el video corresponden a casos reales. Cada instalación fotovoltaica
        es única y los resultados dependen del consumo, orientación del techo, regulación local y
        condiciones específicas de cada propiedad.
      </p>

    </main>

    <footer class="booked__footer">
      <nav class="booked__footer-links" aria-label="Legal">
        <RouterLink to="/politicas-privacidad">Política de Privacidad</RouterLink>
        <RouterLink to="/aviso-legal">Aviso Legal</RouterLink>
      </nav>
      <p class="booked__footer-copy">© {{ new Date().getFullYear() }} Solecap Solar. Todos los derechos reservados.</p>
    </footer>

  </div>
</template>

<style lang="scss" scoped>
@use '@/styles/fonts.modules.scss' as fonts;
@use '@/styles/colorVariables.module.scss' as colors;

.booked {
  min-height: 100vh;
  background: #ffffff;
  color: colors.$OS-DARK;
  display: flex;
  flex-direction: column;
}

.booked__topbar {
  background: #ffffff;
  border-bottom: 1px solid #E8EDF5;
  padding: 0.9rem 1.5rem;
  display: flex;
  justify-content: center;
  position: sticky;
  top: 0;
  z-index: 100;
  box-shadow: 0 1px 8px rgba(0, 0, 0, 0.05);
}

.booked__logo-text {
  font-family: fonts.$font-principal;
  font-weight: 800;
  font-size: 1.25rem;
  letter-spacing: 0.05em;
  color: colors.$OS-NAVY;
  margin: 0;
}

.booked__main {
  flex: 1;
  max-width: 680px;
  margin: 0 auto;
  padding: 2.5rem 1.5rem 3.5rem;
  width: 100%;
  display: flex;
  flex-direction: column;
  gap: 2.5rem;
}

.booked__hero {
  text-align: center;
  padding: 2rem;
  background: linear-gradient(135deg, #EEF4FF 0%, #F9FBFF 100%);
  border: 1px solid #E4EDF7;
  border-radius: 20px;
}

.booked__hero-icon { font-size: 3.5rem; color: colors.$OS-BLUE; margin-bottom: 1rem; line-height: 1; }

.booked__hero-eyebrow {
  display: inline-flex; align-items: center; gap: 0.5rem;
  background: rgba(colors.$OS-BLUE, 0.14); color: colors.$OS-BLUE;
  border: 1px solid rgba(colors.$OS-BLUE, 0.3); border-radius: 999px;
  padding: 0.4rem 0.95rem; margin: 0 0 0.85rem;
  font-family: fonts.$font-interface; font-size: 0.74rem; font-weight: 700;
  letter-spacing: 0.08em; text-transform: uppercase;
  i { font-size: 0.78rem; }
}

.booked__hero-title {
  @include fonts.heading-font(800);
  font-size: clamp(1.75rem, 4vw, 2.5rem);
  color: colors.$OS-DARK;
  margin: 0 0 0.75rem;
  letter-spacing: -0.025em;
}

.booked__hero-subtitle {
  font-size: 0.95rem;
  color: #4A5F7A;
  line-height: 1.65;
  margin: 0 auto;
  max-width: 460px;
}

.booked__cooldown {
  display: flex;
  align-items: center;
  gap: 1rem;
  background: linear-gradient(135deg, #FFF8F0 0%, #FFF0E8 100%);
  border: 1px solid rgba(colors.$SS-ORANGE, 0.2);
  border-radius: 16px;
  padding: 1.25rem 1.5rem;
  box-shadow: 0 4px 16px rgba(colors.$SS-ORANGE, 0.08);
}

.booked__cooldown-icon {
  width: 44px;
  height: 44px;
  border-radius: 50%;
  background: rgba(colors.$SS-ORANGE, 0.12);
  color: colors.$SS-ORANGE;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 1.2rem;
  flex-shrink: 0;
}

.booked__cooldown-body { flex: 1; }

.booked__cooldown-label {
  font-family: fonts.$font-interface;
  font-size: 0.76rem;
  font-weight: 700;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: colors.$SS-DARK;
  margin: 0 0 0.35rem;
}

.booked__cooldown-timer {
  display: flex;
  align-items: baseline;
  gap: 0.35rem;
  margin-bottom: 0.35rem;
}

.booked__cooldown-block {
  display: flex;
  align-items: baseline;
  gap: 2px;
  strong {
    font-family: fonts.$font-principal;
    font-size: 1.8rem;
    font-weight: 800;
    color: colors.$SS-RED;
    line-height: 1;
    font-variant-numeric: tabular-nums;
  }
  small {
    font-size: 0.72rem;
    font-weight: 700;
    text-transform: uppercase;
    color: colors.$SS-DARK;
  }
}

.booked__cooldown-sep {
  font-size: 1.4rem;
  font-weight: 800;
  color: colors.$SS-ORANGE;
  line-height: 1;
}

.booked__cooldown-hint {
  font-size: 0.82rem;
  color: #8A7E75;
  margin: 0;
  line-height: 1.45;
}

@media (max-width: 480px) {
  .booked__cooldown {
    flex-direction: column;
    text-align: center;
    padding: 1.25rem;
  }
  .booked__cooldown-timer { justify-content: center; }
}

.booked__steps-label,
.booked__team-label {
  font-family: fonts.$font-interface;
  font-size: 0.76rem;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: colors.$OS-NAVY;
  margin: 0 0 1.25rem;
}

.booked__steps-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 1.25rem;
  @media (max-width: 620px) { grid-template-columns: 1fr; }
}

.booked__step {
  background: #F9FBFF;
  border: 1px solid #E4EDF7;
  border-radius: 14px;
  padding: 1.5rem 1.25rem;
  position: relative;
  box-shadow: 0 2px 10px rgba(0, 82, 165, 0.04);
}

.booked__step-num {
  position: absolute;
  top: 0.9rem;
  right: 1rem;
  @include fonts.heading-font(800);
  font-size: 2rem;
  color: rgba(colors.$OS-NAVY, 0.07);
  line-height: 1;
  user-select: none;
}

.booked__step-icon {
  width: 40px;
  height: 40px;
  border-radius: 10px;
  background: colors.$OS-NAVY;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 0.85rem;
  i { color: #ffffff; font-size: 1rem; }
}

.booked__step-title {
  @include fonts.heading-font(700);
  font-size: 0.93rem;
  color: colors.$OS-DARK;
  margin: 0 0 0.4rem;
}

.booked__step-body {
  font-size: 0.83rem;
  color: #4A5F7A;
  line-height: 1.5;
  margin: 0;
}

.booked__team-card {
  display: flex;
  gap: 1.25rem;
  align-items: flex-start;
  background: #F5F8FF;
  border: 1px solid rgba(colors.$OS-NAVY, 0.1);
  border-radius: 16px;
  padding: 1.5rem;
  @media (max-width: 480px) { flex-direction: column; align-items: center; text-align: center; }
}

.booked__team-avatar {
  width: 68px;
  height: 68px;
  border-radius: 50%;
  background: colors.$OS-NAVY;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  border: 3px solid #ffffff;
  box-shadow: 0 3px 12px rgba(0, 82, 165, 0.15);
  i { color: rgba(#ffffff, 0.85); font-size: 2rem; }
}

.booked__team-info {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 0.2rem;
}

.booked__team-name {
  @include fonts.heading-font(700);
  font-size: 1.05rem;
  color: colors.$OS-DARK;
}

.booked__team-role {
  font-size: 0.8rem;
  color: #8A9BB5;
}

.booked__team-note {
  margin: 0.5rem 0 0;
  font-size: 0.86rem;
  color: #3A4F6A;
  font-style: italic;
  line-height: 1.55;
}

.booked__disclaimer {
  display: flex;
  gap: 0.6rem;
  align-items: flex-start;
  font-size: 0.76rem;
  color: #A0B0C5;
  line-height: 1.55;
  margin: 0;
  i { font-size: 0.8rem; flex-shrink: 0; margin-top: 1px; color: #C0D0E0; }
}

.booked__footer {
  padding: 1.5rem;
  border-top: 1px solid #F0F4FB;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.5rem;
  text-align: center;

  &-links { display: flex; gap: 1.5rem; a { font-size: 0.76rem; color: #B0C0D5; text-decoration: none; &:hover { color: colors.$OS-NAVY; } } }
  &-copy { font-size: 0.72rem; color: #C8D8ED; margin: 0; }
}
</style>
