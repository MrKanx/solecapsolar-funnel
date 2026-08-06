<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'
import { useRouter } from 'vue-router'
import RegistrationModal from '@/components/RegistrationModal.vue'
import { captureFbParams } from '@/utils/fbclid'

const router = useRouter()
const modalOpen = ref(false)
const IS_DEV = window.location.hostname === 'localhost'

const openModal = () => {
  if (!IS_DEV) {
    const disqAt = localStorage.getItem('os_disq_at')
    if (disqAt && Date.now() - Number(disqAt) < 48 * 60 * 60 * 1000) {
      router.push('/sin-espacio')
      return
    }
  }
  modalOpen.value = true
}

const stats = [
  {
    icon: 'fa-solid fa-solar-panel',
    number: '90%',
    text: 'Reducción máxima en el costo de energía eléctrica con diseño fotovoltaico a medida',
  },
  {
    icon: 'fa-solid fa-bolt',
    number: '15+',
    text: 'Años de experiencia en ingeniería eléctrica, fotovoltaica y sistemas de respaldo',
  },
  {
    icon: 'fa-solid fa-file-shield',
    number: '100%',
    text: 'Legalización ante la distribuidora eléctrica con medidor bidireccional',
  },
]

const before = [
  'Facturas eléctricas de 3 y 4 cifras — un "impuesto invisible" que pagas mes a mes por depender de un monopolio inestable y caro.',
  'Apagones y racionamientos que paralizan tu producción — cada hora sin luz representa pérdidas, reprocesos y clientes insatisfechos.',
  'Kits solares genéricos que fallan cuando falla la red — no te dan respaldo real ni te desconectan del riesgo del apagón.',
  'Instaladores informales con materiales sin certificación — riesgo eléctrico, fallas prematuras y nadie responde cuando surge un problema.',
  'Sistemas que nunca se legalizan ante la distribuidora — no puedes inyectar excedentes y terminas pagando multas o sanciones.',
]

const pillars = [
  {
    num: '01',
    icon: 'fa-solid fa-chart-line',
    title: 'Análisis de consumo y diseño fotovoltaico de alta precisión',
    body: 'Auditoría rigurosa del perfil de consumo, diseño personalizado de plantas solares residenciales, comerciales e industriales, dimensionamiento correcto (sin sobre ni sub-dimensionamiento) y servicios eléctricos especializados en baja, media y alta tensión.',
  },
  {
    num: '02',
    icon: 'fa-solid fa-battery-full',
    title: 'Sistemas off-grid e híbridos para independencia y respaldo',
    body: 'Bancos de baterías para desconexión total de la red pública o sistemas híbridos que cambian a energía solar almacenada en milisegundos durante cortes. Tu operación sigue encendida aunque la ciudad se apague.',
  },
  {
    num: '03',
    icon: 'fa-solid fa-scale-balanced',
    title: 'Sistemas on-grid y sincronización legal bidireccional',
    body: 'Planta solar conectada a la red, net metering y medidor bidireccional legalizado ante la distribuidora eléctrica. Inyecta tus excedentes de forma regulada y reduce tu factura hasta en un 90%.',
  },
]

const testimonials = [
  {
    quote: 'En la planta creíamos que poner paneles solares era solo comprar equipos e instalarlos. Solecap nos demostró que se trata de ingeniería de datos: analizaron nuestro consumo por hora, diseñaron el sistema correcto y superó las expectativas. Hoy la operación sigue estable aunque haya racionamiento y el costo energético cayó drásticamente.',
    author: 'Ing. Roberto Vásquez',
    role: 'Gerente de Planta — Industria Alimentaria del Norte',
  },
  {
    quote: 'Pensé que la energía solar era un gasto sin retorno. Solecap diseñó un sistema on-grid con medidor bidireccional legalizado y hoy la factura de la planta se redujo casi un 80%. Cuando se fue la luz, el respaldo híbrido mantuvo nuestras líneas de producción encendidas sin perder un solo lote.',
    author: 'María Fernanda León',
    role: 'Directora de Operaciones — Textiles Andinos',
  },
  {
    quote: 'Tenía un kit solar instalado por un tercero que nunca me legalizaron. La distribuidora me multó y en los apagones el sistema no servía. Osvaldo y su equipo rehicieron el diseño, instalaron respaldo con baterías y hoy tengo energía 24/7 con una factura mínima y todo en regla.',
    author: 'Carlos Maldonado',
    role: 'Propietario — Centro Comercial Plaza Norte',
  },
]

const activeTestimonial = ref(0)

const BLOCK_HOURS = 6
const hours = ref('00')
const minutes = ref('00')
const seconds = ref('00')
let interval: ReturnType<typeof setInterval>

const computeRemaining = () => {
  const now = new Date()
  const blockStartHour = Math.floor(now.getHours() / BLOCK_HOURS) * BLOCK_HOURS
  const blockStart = new Date(now)
  blockStart.setHours(blockStartHour, 0, 0, 0)
  const blockEndMs = blockStart.getTime() + BLOCK_HOURS * 3600 * 1000
  return Math.max(0, Math.floor((blockEndMs - now.getTime()) / 1000))
}

const tick = () => {
  const total = computeRemaining()
  hours.value   = String(Math.floor(total / 3600)).padStart(2, '0')
  minutes.value = String(Math.floor((total % 3600) / 60)).padStart(2, '0')
  seconds.value = String(total % 60).padStart(2, '0')
}

onMounted(() => {
  captureFbParams()
  sessionStorage.setItem('alu_page_entry', String(Date.now()))
  tick()
  interval = setInterval(tick, 1000)
  startProofRotation()
})

onUnmounted(() => {
  clearInterval(interval)
  stopProofRotation()
})

type Proof = { who: string; where: string; minutesAgo: number }

const PROOFS: Proof[] = [
  { who: 'Industria Alimentaria del Norte', where: 'Guayaquil',     minutesAgo: 3 },
  { who: 'Textiles Andinos',                where: 'Quito',         minutesAgo: 8 },
  { who: 'Centro Comercial Plaza Norte',    where: 'Manta',         minutesAgo: 14 },
  { who: 'Hotel Libertador',                where: 'Guayaquil',     minutesAgo: 19 },
  { who: 'Constructora Pacífico',           where: 'Cuenca',        minutesAgo: 25 },
  { who: 'Cadena de Frío Polar',            where: 'Quito',         minutesAgo: 31 },
  { who: 'Plásticos del Ecuador',           where: 'Esmeraldas',    minutesAgo: 38 },
  { who: 'Clínica del Sol',                 where: 'Guayaquil',     minutesAgo: 44 },
  { who: 'Agroexportadora San Pablo',       where: 'Quito',         minutesAgo: 50 },
  { who: 'Inmobiliaria Torres del Río',     where: 'Guayaquil',     minutesAgo: 57 },
]

const proofVisible = ref(false)
const proofIndex = ref(0)
const currentProof = ref<Proof | null>(null)
let proofShowTimer: ReturnType<typeof setTimeout> | null = null
let proofHideTimer: ReturnType<typeof setTimeout> | null = null
let proofDismissed = false

const SHOW_AFTER_MS = 3000
const VISIBLE_FOR_MS = 5000
const GAP_BETWEEN_MS = 2000

const showNextProof = () => {
  if (proofDismissed) return
  currentProof.value = PROOFS[proofIndex.value % PROOFS.length]
  proofIndex.value++
  proofVisible.value = true
  proofHideTimer = setTimeout(() => {
    proofVisible.value = false
    proofShowTimer = setTimeout(showNextProof, GAP_BETWEEN_MS)
  }, VISIBLE_FOR_MS)
}

const startProofRotation = () => {
  proofShowTimer = setTimeout(showNextProof, SHOW_AFTER_MS)
}

const stopProofRotation = () => {
  if (proofShowTimer) clearTimeout(proofShowTimer)
  if (proofHideTimer) clearTimeout(proofHideTimer)
  proofShowTimer = null
  proofHideTimer = null
}

const dismissProof = () => {
  proofDismissed = true
  proofVisible.value = false
  stopProofRotation()
}
</script>

<template>
  <div class="funnel">

    <header class="funnel__topbar">
      <h2 class="funnel__logo-text">SOLECAP SOLAR</h2>
      <p class="funnel__logo-sub">Ingeniería Fotovoltaica de Alto Rendimiento</p>
    </header>

    <div class="funnel__urgency" role="banner">
      <div class="funnel__urgency-info">
        <span class="funnel__urgency-dot" aria-hidden="true" />
        <i class="fa-solid fa-bolt funnel__urgency-icon" aria-hidden="true"></i>
        <span class="funnel__urgency-text">CUPOS PARA <strong>VALORACIÓN TÉCNICA GRATIS</strong> — Cierran en:</span>
        <div class="funnel__timer" aria-live="polite" aria-label="Tiempo restante">
          <span class="funnel__timer-block"><strong>{{ hours }}</strong><small>h</small></span>
          <span class="funnel__timer-sep" aria-hidden="true">:</span>
          <span class="funnel__timer-block"><strong>{{ minutes }}</strong><small>m</small></span>
          <span class="funnel__timer-sep" aria-hidden="true">:</span>
          <span class="funnel__timer-block"><strong>{{ seconds }}</strong><small>s</small></span>
        </div>
      </div>
      <button
        type="button"
        class="funnel__urgency-cta"
        aria-label="Agendar valoración técnica solar"
        @click="openModal()"
      >
        AGENDAR MI VALORACIÓN
        <span aria-hidden="true">→</span>
      </button>
    </div>

    <Transition name="proof-fade">
      <div v-if="proofVisible && currentProof" class="funnel__proof" role="status" aria-live="polite">
        <div class="funnel__proof-icon" aria-hidden="true">
          <i class="fa-solid fa-circle-check"></i>
        </div>
        <div class="funnel__proof-body">
          <p class="funnel__proof-title">
            <strong>{{ currentProof.who }}</strong>
            <span>{{ currentProof.where }}</span>
          </p>
          <p class="funnel__proof-text">
            Acaba de agendar una <strong>valoración técnica solar</strong>
          </p>
          <p class="funnel__proof-meta">
            <i class="fa-solid fa-clock" aria-hidden="true"></i>
            Hace {{ currentProof.minutesAgo }} min
          </p>
        </div>
        <button
          type="button"
          class="funnel__proof-close"
          aria-label="Cerrar notificación"
          @click="dismissProof"
        >
          <i class="fa-solid fa-xmark" aria-hidden="true"></i>
        </button>
      </div>
    </Transition>

    <section class="funnel__hero" aria-labelledby="funnel-headline">
      <div class="funnel__container">

        <p class="funnel__eyebrow">
          <i class="fa-solid fa-sun" aria-hidden="true"></i>
          Ingeniería Fotovoltaica de Alto Rendimiento
        </p>

        <h1 id="funnel-headline" class="funnel__headline">
          Elimina hasta el 90% de tu factura eléctrica y deja de pagar el
          <span class="funnel__headline-accent">impuesto invisible del monopolio energético</span>
        </h1>

        <p class="funnel__hero-sub">
          Descubre cómo Solecap Solar rompe la dependencia de la red pública con ingeniería
          fotovoltaica de precisión para empresas, industrias y residencias de alto consumo en
          Ecuador. Diseño a medida, materiales certificados y legalización completa ante la
          distribuidora eléctrica.
        </p>

        <ul class="funnel__benefits" role="list">
          <li class="funnel__benefit">
            <i class="fa-solid fa-check-circle" aria-hidden="true"></i>
            Diseño fotovoltaico basado en tu consumo real, sin sobre- ni sub-dimensionamiento
          </li>
          <li class="funnel__benefit">
            <i class="fa-solid fa-check-circle" aria-hidden="true"></i>
            Sistemas on-grid legalizados con medidor bidireccional ante la distribuidora
          </li>
          <li class="funnel__benefit">
            <i class="fa-solid fa-check-circle" aria-hidden="true"></i>
            Respaldos híbridos y off-grid que mantienen tu operación encendida en los apagones
          </li>
          <li class="funnel__benefit">
            <i class="fa-solid fa-check-circle" aria-hidden="true"></i>
            Instalación por ingenieros eléctricos con materiales certificados y garantía real
          </li>
        </ul>

        <div class="funnel__urgency-callout" role="note">
          <i class="fa-solid fa-fire" aria-hidden="true"></i>
          <span>Para <strong>tomadores de decisiones</strong> que entienden la energía como una <strong>palanca financiera estratégica</strong> — no para quienes buscan el instalador más barato.</span>
        </div>

        <div class="funnel__vsl-wrap">
          <div class="funnel__vsl" role="button" aria-label="Ver video" tabindex="0" @keydown.enter="openModal()">
            <div class="funnel__vsl-bg">
              <wistia-player media-id="mci3u9tvim" aspect="1.7777777777777777"></wistia-player>
            </div>
            <div class="funnel__vsl-overlay" @click="openModal()">
              <div class="funnel__vsl-play">
                <i class="fa-solid fa-play" aria-hidden="true"></i>
              </div>
              <p class="funnel__vsl-caption">Mira el video y descubre cómo la ingeniería fotovoltaica reduce tu factura eléctrica</p>
            </div>
          </div>
        </div>

        <div class="funnel__cta-wrap">
          <button class="funnel__cta-btn" @click="openModal()">
            <i class="fa-solid fa-calendar-check" aria-hidden="true"></i>
            AGENDAR MI VALORACIÓN TÉCNICA GRATIS
          </button>
          <p class="funnel__cta-sub">
            <i class="fa-solid fa-lock" aria-hidden="true"></i>
            100% gratuito &nbsp;·&nbsp; Sin compromiso &nbsp;·&nbsp; Cupos limitados
          </p>
        </div>

      </div>
    </section>

    <section class="funnel__stats" aria-label="Resultados comprobados">
      <div class="funnel__container">
        <p class="funnel__section-label funnel__section-label--light">Resultados reales — clientes reales</p>
        <div class="funnel__stats-grid">
          <div v-for="stat in stats" :key="stat.number" class="funnel__stat">
            <div class="funnel__stat-icon" aria-hidden="true">
              <i :class="stat.icon"></i>
            </div>
            <strong class="funnel__stat-number">{{ stat.number }}</strong>
            <p class="funnel__stat-text">{{ stat.text }}</p>
          </div>
        </div>
      </div>
    </section>

    <section class="funnel__problem" aria-labelledby="problem-heading">
      <div class="funnel__container">
        <p class="funnel__section-label">¿Te identificas con esto?</p>
        <h2 id="problem-heading" class="funnel__section-title">
          El mito de que pagar facturas altas y sufrir apagones es "normal"
        </h2>
        <p class="funnel__problem-intro">
          Comprar un kit solar genérico o contratar a un instalador informal no es un ahorro — es un
          pasivo que pagas en facturas elevadas, multas, fallas y energía que se va cuando más la
          necesitas. Esto es lo que realmente estás pagando:
        </p>
        <div class="funnel__problem-grid">
          <div v-for="(item, i) in before" :key="i" class="funnel__problem-item">
            <i class="fa-solid fa-triangle-exclamation funnel__problem-icon" aria-hidden="true"></i>
            <div>
              <strong>{{ item.split(' — ')[0] || item }}</strong>
              <p>{{ item.includes(' — ') ? item.split(' — ')[1] : '' }}</p>
            </div>
          </div>
        </div>
      </div>
    </section>

    <section class="funnel__method" aria-labelledby="method-heading">
      <div class="funnel__container">
        <p class="funnel__section-label">Metodología Solecap Solar</p>
        <h2 id="method-heading" class="funnel__section-title">
          Tres pilares de ingeniería fotovoltaica de alto rendimiento
        </h2>

        <div class="funnel__pillar-card">
          <div class="funnel__pillar-num" aria-hidden="true">01</div>
          <div class="funnel__pillar-content">
            <div class="funnel__pillar-icon" aria-hidden="true">
              <i class="fa-solid fa-chart-line"></i>
            </div>
            <h3 class="funnel__pillar-title">Análisis de consumo y diseño fotovoltaico de alta precisión</h3>
            <p class="funnel__pillar-body">
              No instalamos paneles a ojo. Analizamos tu histórico de consumo, picos de demanda,
              horarios de uso y estructura eléctrica para diseñar una planta solar a medida,
              correctamente dimensionada y compatible con servicios en baja, media y alta tensión.
            </p>
          </div>
        </div>

        <div class="funnel__pillar-card">
          <div class="funnel__pillar-num" aria-hidden="true">02</div>
          <div class="funnel__pillar-content">
            <div class="funnel__pillar-icon" aria-hidden="true">
              <i class="fa-solid fa-battery-full"></i>
            </div>
            <h3 class="funnel__pillar-title">Sistemas off-grid e híbridos para independencia y respaldo</h3>
            <p class="funnel__pillar-body">
              Diseñamos bancos de baterías que te permiten desconectarte por completo de la red
              pública, o sistemas híbridos que cambian automáticamente a energía solar almacenada
              en milisegundos durante cortes y racionamientos.
            </p>
          </div>
        </div>

        <div class="funnel__pillar-card">
          <div class="funnel__pillar-num" aria-hidden="true">03</div>
          <div class="funnel__pillar-content">
            <div class="funnel__pillar-icon" aria-hidden="true">
              <i class="fa-solid fa-scale-balanced"></i>
            </div>
            <h3 class="funnel__pillar-title">Sistemas on-grid y sincronización legal bidireccional</h3>
            <p class="funnel__pillar-body">
              Conectamos tu planta a la red con net metering y medidor bidireccional, gestionando
              toda la legalización ante la distribuidora eléctrica. Inyecta tus excedentes de forma
              regulada y convierte tu techo o terreno en un activo rentable.
            </p>
          </div>
        </div>
      </div>
    </section>

    <section class="funnel__testimonials" aria-labelledby="testimonials-heading">
      <div class="funnel__container">
        <p class="funnel__section-label">Casos de éxito</p>
        <h2 id="testimonials-heading" class="funnel__section-title">
          Lo que dicen quienes ya confiaron en Solecap Solar
        </h2>

        <div class="funnel__test-carousel">
          <div
            v-for="(t, i) in testimonials"
            :key="i"
            class="funnel__test-card"
            :class="{ active: activeTestimonial === i }"
          >
            <i class="fa-solid fa-quote-left funnel__test-quote" aria-hidden="true"></i>
            <blockquote class="funnel__test-text">{{ t.quote }}</blockquote>
            <footer class="funnel__test-author">
              <div class="funnel__test-avatar" aria-hidden="true">
                <i class="fa-solid fa-user-tie"></i>
              </div>
              <div>
                <strong>{{ t.author }}</strong>
                <span>{{ t.role }}</span>
              </div>
            </footer>
          </div>
        </div>

        <div class="funnel__test-dots" role="tablist" aria-label="Navegar testimonios">
          <button
            v-for="(_, i) in testimonials"
            :key="i"
            type="button"
            class="funnel__test-dot"
            :class="{ active: activeTestimonial === i }"
            :aria-label="`Testimonio ${i + 1}`"
            :aria-selected="activeTestimonial === i"
            role="tab"
            @click="activeTestimonial = i"
          />
        </div>
      </div>
    </section>

    <section class="funnel__authority" aria-labelledby="authority-heading">
      <div class="funnel__container funnel__authority-inner">
        <div class="funnel__authority-photo-wrap">
          <div class="funnel__authority-avatar" aria-hidden="true">
            <i class="fa-solid fa-helmet-safety"></i>
          </div>
        </div>
        <div class="funnel__authority-content">
          <p class="funnel__authority-eyebrow">Líder y Fundador</p>
          <h2 id="authority-heading" class="funnel__authority-name">Osvaldo Alvarado</h2>
          <p class="funnel__authority-role">Ingeniero Fotovoltaico — Especialista en sistemas on-grid, off-grid e híbridos</p>
          <p class="funnel__authority-bio">
            Durante años trabajé en el sector eléctrico convencional. El punto de inflexión llegó
            cuando vi a un cliente invertir su capital en un kit solar barato y genérico: falló
            durante el racionamiento, no tenía respaldo real y, para colmo, la distribuidora lo
            multó porque el sistema nunca fue legalizado. Esa experiencia creó la metodología
            Solecap Solar: diseño con datos, instalación por ingenieros calificados y
            <strong>entrega "llave en mano" con legalización ante la distribuidora incluida</strong>.
          </p>
          <ul class="funnel__authority-creds" role="list">
            <li><i class="fa-solid fa-check-circle" aria-hidden="true"></i> Ingeniería eléctrica con especialización en fotovoltaica y sistemas de respaldo</li>
            <li><i class="fa-solid fa-check-circle" aria-hidden="true"></i> Diseño y legalización de plantas solares on-grid con medidor bidireccional</li>
            <li><i class="fa-solid fa-check-circle" aria-hidden="true"></i> Metodología "llave en mano": del análisis de consumo a la operación legalizada</li>
            <li><i class="fa-solid fa-check-circle" aria-hidden="true"></i> Solo acepto 5 nuevos proyectos al mes para garantizar calidad de ingeniería</li>
          </ul>
        </div>
      </div>
    </section>

    <section class="funnel__scarcity" aria-labelledby="scarcity-heading">
      <div class="funnel__container">
        <div class="funnel__scarcity-badge">
          <i class="fa-solid fa-gem" aria-hidden="true"></i>
          Atención personalizada de Osvaldo Alvarado
        </div>
        <h2 id="scarcity-heading" class="funnel__scarcity-title">
          Solo aceptamos <span class="funnel__scarcity-accent">5 nuevos proyectos al mes</span>
        </h2>
        <p class="funnel__scarcity-sub">
          Para garantizar el nivel de análisis, diseño y supervisión que nos distingue, cada proyecto
          pasa por revisión directa de nuestro equipo de ingeniería. Cuando se llenan los 5 cupos,
          el resto espera al siguiente mes.
        </p>
        <p class="funnel__scarcity-cta-text">
          Agenda hoy tu <strong>Valoración Técnica Solar Gratis</strong>
          sin costo — 30 minutos en los que analizaremos tu consumo, tu espacio y tu situación
          eléctrica para diseñar una propuesta clara de ahorro y respaldo.
        </p>
        <button class="funnel__cta-btn funnel__cta-btn--final" @click="openModal()">
          <i class="fa-solid fa-calendar-check" aria-hidden="true"></i>
          AGENDAR MI VALORACIÓN TÉCNICA GRATIS
        </button>
        <p class="funnel__cta-sub">
          <i class="fa-solid fa-lock" aria-hidden="true"></i>
          100% gratuito &nbsp;·&nbsp; Sin compromiso &nbsp;·&nbsp; Cupos limitados
        </p>
      </div>
    </section>

    <footer class="funnel__footer">
      <div class="funnel__container funnel__footer-inner">
        <h2 class="funnel__footer-logo-text">SOLECAP SOLAR</h2>
        <p class="funnel__footer-desc">Ingeniería Fotovoltaica de Alto Rendimiento</p>
        <nav class="funnel__footer-links" aria-label="Legal">
          <RouterLink to="/politicas-privacidad">Política de Privacidad</RouterLink>
          <RouterLink to="/aviso-legal">Aviso Legal</RouterLink>
        </nav>
        <p class="funnel__footer-copy">
          © {{ new Date().getFullYear() }} Solecap Solar. Todos los derechos reservados.
        </p>
      </div>
    </footer>

  </div>

  <RegistrationModal :open="modalOpen" @close="modalOpen = false" />
</template>

<style lang="scss" scoped>
@use '@/styles/fonts.modules.scss' as fonts;
@use '@/styles/colorVariables.module.scss' as colors;

.funnel {
  background: #ffffff;
  color: colors.$OS-DARK;
  min-height: 100vh;
  font-family: fonts.$font-secondary;

  &__container {
    max-width: 900px;
    margin: 0 auto;
    padding: 0 1.5rem;
    @media (min-width: 768px) { padding: 0 2rem; }
  }
}

.funnel__topbar {
  background: #ffffff;
  border-bottom: 1px solid #E8EDF5;
  padding: 0.9rem 1.5rem;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.1rem;
  box-shadow: 0 1px 12px rgba(0, 0, 0, 0.06);
}

.funnel__logo-text {
  @include fonts.heading-font(800);
  font-size: 1.3rem;
  letter-spacing: 0.1em;
  color: colors.$OS-NAVY;
  margin: 0;
}

.funnel__logo-sub {
  font-size: 0.68rem;
  color: #8A9BB5;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  margin: 0;
}

.funnel__urgency {
  position: sticky;
  top: 0;
  z-index: 50;
  background: linear-gradient(90deg, colors.$QS-URGENT 0%, colors.$QS-URGENT-DARK 100%);
  color: #ffffff;
  padding: 0.65rem 0.85rem;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.6rem;
  flex-wrap: wrap;
  font-family: fonts.$font-interface;
  font-size: 0.82rem;
  font-weight: 700;
  letter-spacing: 0.03em;
  border-bottom: 2px solid colors.$QS-URGENT-LIGHT;
  box-shadow: 0 2px 12px rgba(colors.$QS-URGENT, 0.35);
  text-transform: uppercase;

  @media (min-width: 768px) {
    padding: 0.85rem 1.5rem;
    font-size: 0.95rem;
    justify-content: space-between;
    flex-wrap: nowrap;
  }
}

.funnel__urgency-info {
  display: flex;
  align-items: center;
  gap: 0.6rem;
  flex-wrap: wrap;
  justify-content: center;
  @media (min-width: 768px) { flex-wrap: nowrap; }
}

.funnel__urgency-cta {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  background: #ffffff;
  color: colors.$QS-URGENT-DARK;
  border: 2px solid colors.$QS-URGENT-LIGHT;
  border-radius: 999px;
  padding: 0.45rem 1rem;
  font-family: fonts.$font-accent;
  font-size: 0.78rem;
  font-weight: 900;
  letter-spacing: 0.05em;
  text-transform: uppercase;
  cursor: pointer;
  white-space: nowrap;
  box-shadow: 0 4px 14px rgba(0, 0, 0, 0.25);
  animation: cta-bounce 2.4s ease-in-out infinite;
  transition: transform 0.15s ease, box-shadow 0.2s ease, background 0.2s ease;

  span { font-size: 0.95rem; transition: transform 0.18s ease; }

  &:hover {
    background: #FFF5F5;
    transform: translateY(-1px);
    box-shadow: 0 6px 18px rgba(0, 0, 0, 0.3);
    span { transform: translateX(3px); }
  }

  &:active { transform: translateY(0); }

  @media (min-width: 768px) {
    padding: 0.55rem 1.2rem;
    font-size: 0.85rem;
  }
}

@keyframes cta-bounce {
  0%, 100% { box-shadow: 0 4px 14px rgba(0, 0, 0, 0.25); transform: scale(1); }
  50%      { box-shadow: 0 6px 20px rgba(0, 0, 0, 0.4); transform: scale(1.04); }
}

.funnel__proof {
  position: fixed;
  bottom: 1rem;
  left: 1rem;
  z-index: 1100;
  display: flex;
  align-items: flex-start;
  gap: 0.75rem;
  background: #ffffff;
  border: 1px solid rgba(colors.$OS-NAVY, 0.08);
  border-left: 4px solid colors.$OS-BLUE;
  border-radius: 12px;
  padding: 0.75rem 0.9rem 0.75rem 0.85rem;
  box-shadow: 0 12px 36px rgba(0, 0, 0, 0.18);
  max-width: 320px;
  font-family: fonts.$font-secondary;

  @media (min-width: 768px) {
    bottom: 1.5rem;
    left: 1.5rem;
    max-width: 360px;
    padding: 0.9rem 1rem 0.9rem 0.95rem;
  }
}

.funnel__proof-icon {
  flex-shrink: 0;
  width: 34px;
  height: 34px;
  border-radius: 50%;
  background: rgba(colors.$OS-BLUE, 0.14);
  color: colors.$OS-BLUE;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 1.05rem;
  margin-top: 2px;
}

.funnel__proof-body {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.funnel__proof-title {
  margin: 0;
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 6px;
  font-family: fonts.$font-interface;
  font-size: 0.86rem;
  line-height: 1.3;
  color: colors.$OS-NAVY;

  strong { font-weight: 800; }
  span { font-size: 0.74rem; color: rgba(colors.$OS-NAVY, 0.55); font-weight: 500; }
}

.funnel__proof-text {
  margin: 0;
  font-size: 0.82rem;
  line-height: 1.35;
  color: rgba(colors.$OS-NAVY, 0.78);
  strong { color: colors.$OS-NAVY; font-weight: 700; }
}

.funnel__proof-meta {
  margin: 4px 0 0;
  font-size: 0.7rem;
  color: rgba(colors.$OS-NAVY, 0.45);
  display: inline-flex;
  align-items: center;
  gap: 4px;
  i { font-size: 0.66rem; }
}

.funnel__proof-close {
  position: absolute;
  top: 6px;
  right: 6px;
  width: 22px;
  height: 22px;
  border-radius: 50%;
  border: none;
  background: transparent;
  color: rgba(colors.$OS-NAVY, 0.4);
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 0.78rem;
  transition: background 0.15s, color 0.15s;
  &:hover { background: rgba(colors.$OS-NAVY, 0.08); color: colors.$OS-NAVY; }
}

.proof-fade-enter-active {
  transition: opacity 0.32s ease, transform 0.42s cubic-bezier(0.34, 1.4, 0.64, 1);
}
.proof-fade-leave-active {
  transition: opacity 0.22s ease, transform 0.25s ease;
}
.proof-fade-enter-from {
  opacity: 0;
  transform: translateY(14px) translateX(-8px);
}
.proof-fade-leave-to {
  opacity: 0;
  transform: translateY(8px);
}

.funnel__urgency-icon {
  color: colors.$QS-URGENT-LIGHT;
  font-size: 1.1rem;
  filter: drop-shadow(0 0 6px rgba(colors.$QS-URGENT-LIGHT, 0.6));
  animation: bolt-flash 1.8s infinite;
}

@keyframes bolt-flash {
  0%, 100% { opacity: 1; transform: scale(1); }
  50% { opacity: 0.55; transform: scale(0.92); }
}

.funnel__urgency-text {
  strong { font-weight: 900; color: #FFE4E4; letter-spacing: 0.04em; }
}

.funnel__urgency-dot {
  width: 9px;
  height: 9px;
  border-radius: 50%;
  background: colors.$QS-URGENT-LIGHT;
  flex-shrink: 0;
  animation: dot-pulse 1.5s infinite;
  box-shadow: 0 0 0 0 rgba(colors.$QS-URGENT-LIGHT, 0.6);
}

@keyframes dot-pulse {
  0% { box-shadow: 0 0 0 0 rgba(255, 107, 107, 0.7); transform: scale(1); }
  70% { box-shadow: 0 0 0 8px rgba(255, 107, 107, 0); transform: scale(1.1); }
  100% { box-shadow: 0 0 0 0 rgba(255, 107, 107, 0); transform: scale(1); }
}

.funnel__timer {
  display: flex;
  align-items: center;
  gap: 0.2rem;
  background: rgba(0, 0, 0, 0.18);
  padding: 0.25rem 0.6rem;
  border-radius: 8px;
  border: 1px solid rgba(255, 255, 255, 0.18);
}

.funnel__timer-block {
  display: flex;
  align-items: baseline;
  gap: 2px;
  strong {
    font-size: 1.6rem;
    font-weight: 900;
    line-height: 1;
    font-variant-numeric: tabular-nums;
    color: #ffffff;
    @media (min-width: 768px) { font-size: 2rem; }
  }
  small { font-size: 0.72rem; opacity: 0.85; font-weight: 700; text-transform: uppercase; }
}

.funnel__timer-sep {
  font-weight: 900;
  font-size: 1.4rem;
  opacity: 0.7;
  padding: 0 2px;
  line-height: 1;
  @media (min-width: 768px) { font-size: 1.7rem; }
}

.funnel__urgency-callout {
  display: flex;
  align-items: center;
  gap: 0.65rem;
  background: colors.$QS-URGENT-BG;
  border-left: 4px solid colors.$QS-URGENT;
  border-radius: 8px;
  padding: 0.85rem 1rem;
  margin: 1.25rem 0 1.5rem;
  font-family: fonts.$font-interface;
  font-size: 0.92rem;
  color: colors.$OS-DARK;
  font-weight: 600;

  i { color: colors.$QS-URGENT; font-size: 1.15rem; flex-shrink: 0; }
  strong { color: colors.$QS-URGENT-DARK; font-weight: 800; }

  @media (min-width: 768px) {
    font-size: 1rem;
    padding: 1rem 1.25rem;
  }
}

.funnel__hero {
  padding: 3.5rem 0 3rem;
  background: linear-gradient(180deg, #EEF4FF 0%, #ffffff 70%);
}

.funnel__eyebrow {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  background: rgba(colors.$OS-NAVY, 0.06);
  border: 1px solid rgba(colors.$OS-NAVY, 0.14);
  border-radius: 999px;
  padding: 0.35rem 0.85rem;
  color: colors.$OS-NAVY;
  font-family: fonts.$font-interface;
  font-size: 0.78rem;
  font-weight: 700;
  letter-spacing: 0.05em;
  text-transform: uppercase;
  margin: 0 0 1.4rem;
  i { font-size: 0.8rem; }
}

.funnel__headline {
  @include fonts.heading-font(800);
  font-size: clamp(2rem, 5vw, 3.1rem);
  line-height: 1.15;
  color: colors.$OS-DARK;
  margin: 0 0 1rem;
  letter-spacing: -0.025em;

  &-accent { color: colors.$OS-RED; }
}

.funnel__hero-sub {
  font-size: 1rem;
  color: #4A5F7A;
  line-height: 1.65;
  margin: 0 0 1.5rem;
  max-width: 720px;

  strong { color: colors.$OS-DARK; font-weight: 700; }
}

.funnel__benefits {
  list-style: none;
  padding: 0;
  margin: 0 0 2rem;
  display: flex;
  flex-direction: column;
  gap: 0.55rem;
}

.funnel__benefit {
  display: flex;
  align-items: center;
  gap: 0.6rem;
  font-size: 0.93rem;
  color: #3A4F6A;

  i { color: colors.$OS-BLUE; font-size: 0.82rem; flex-shrink: 0; }
}

.funnel__vsl-wrap { margin-bottom: 2rem; }

.funnel__vsl {
  position: relative;
  width: 100%;
  aspect-ratio: 16 / 9;
  border-radius: 16px;
  overflow: hidden;
  cursor: pointer;
  border: 2px solid #D8E6F5;
  box-shadow: 0 8px 40px rgba(0, 82, 165, 0.12);
  transition: transform 0.2s ease, box-shadow 0.2s ease;

  &:hover { transform: translateY(-2px); box-shadow: 0 16px 48px rgba(0, 82, 165, 0.2); }
  &:focus-visible { outline: 3px solid colors.$OS-BLUE; outline-offset: 2px; }
}

.funnel__vsl-bg {
  position: absolute;
  inset: 0;
  background: colors.$OS-NAVY;
  display: flex;
  align-items: center;
  justify-content: center;
  pointer-events: none;

  wistia-player {
    display: block;
    width: 100%;
    height: 100%;
  }
}

.funnel__vsl-overlay {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 1.25rem;
  z-index: 2;
  cursor: pointer;
}

.funnel__vsl-play {
  width: 76px;
  height: 76px;
  border-radius: 50%;
  background: rgba(#ffffff, 0.95);
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow:
    0 4px 24px rgba(0, 0, 0, 0.35),
    0 0 0 4px rgba(0, 0, 0, 0.1);
  transition: transform 0.2s ease, box-shadow 0.2s ease;
  .funnel__vsl:hover & { transform: scale(1.1); box-shadow: 0 6px 32px rgba(0, 0, 0, 0.45), 0 0 0 4px rgba(0, 0, 0, 0.15); }
  i { color: colors.$OS-RED; font-size: 1.7rem; margin-left: 5px; }
}

.funnel__vsl-caption {
  color: #ffffff;
  font-size: 0.9rem;
  font-weight: 700;
  text-align: center;
  padding: 0.5rem 1.25rem;
  text-shadow: 0 2px 8px rgba(0, 0, 0, 0.6), 0 1px 3px rgba(0, 0, 0, 0.8);
  max-width: 420px;
  background: rgba(0, 0, 0, 0.25);
  border-radius: 999px;
  backdrop-filter: blur(4px);
}

.funnel__cta-wrap {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.75rem;
}

.funnel__cta-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.6rem;
  background: colors.$OS-RED;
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
  max-width: 520px;
  transition: background 0.2s ease, transform 0.15s ease, box-shadow 0.2s ease;
  box-shadow: 0 4px 20px rgba(204, 0, 0, 0.35);

  &:hover { background: #AA0000; transform: translateY(-1px); box-shadow: 0 8px 28px rgba(204, 0, 0, 0.45); }
  &:active { transform: translateY(0); }
}

.funnel__cta-sub {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.4rem;
  font-size: 0.78rem;
  color: #8A9BB5;
  margin: 0;
  i { font-size: 0.72rem; }
}

.funnel__stats {
  background: colors.$OS-NAVY;
  padding: 3rem 0;
}

.funnel__section-label {
  font-family: fonts.$font-interface;
  font-size: 0.78rem;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: colors.$OS-NAVY;
  margin: 0 0 1rem;

  &--light { color: rgba(#ffffff, 0.55); }
}

.funnel__stats-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 2rem;
  @media (max-width: 580px) { grid-template-columns: 1fr; gap: 1.75rem; }
}

.funnel__stat { text-align: center; }

.funnel__stat-icon {
  font-size: 1.6rem;
  color: rgba(#ffffff, 0.35);
  margin-bottom: 0.5rem;
}

.funnel__stat-number {
  display: block;
  @include fonts.heading-font(800);
  font-size: 2.6rem;
  color: #ffffff;
  line-height: 1;
  margin-bottom: 0.4rem;
  letter-spacing: -0.03em;
}

.funnel__stat-text {
  font-size: 0.83rem;
  color: rgba(#ffffff, 0.7);
  line-height: 1.45;
  margin: 0;
}

.funnel__problem {
  padding: 4rem 0;
  background: #ffffff;
}

.funnel__section-title {
  @include fonts.heading-font(800);
  font-size: clamp(1.6rem, 3.5vw, 2.2rem);
  color: colors.$OS-DARK;
  margin: 0.25rem 0 1rem;
  line-height: 1.2;
  letter-spacing: -0.02em;
}

.funnel__problem-intro {
  font-size: 0.95rem;
  color: #4A5F7A;
  line-height: 1.6;
  margin: 0 0 1.5rem;
}

.funnel__problem-grid {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.funnel__problem-item {
  display: flex;
  gap: 1rem;
  align-items: flex-start;
  padding: 1.25rem;
  background: #F9FBFF;
  border: 1px solid #E4EDF7;
  border-radius: 12px;

  strong {
    display: block;
    color: colors.$OS-DARK;
    font-size: 0.93rem;
    font-weight: 700;
    margin-bottom: 0.2rem;
  }
  p {
    font-size: 0.86rem;
    color: #4A5F7A;
    line-height: 1.5;
    margin: 0;
  }
}

.funnel__problem-icon {
  font-size: 1.2rem;
  color: colors.$OS-RED;
  flex-shrink: 0;
  margin-top: 2px;
}

.funnel__method {
  padding: 4rem 0;
  background: #F5F8FF;
}

.funnel__method .funnel__container {
  display: flex;
  flex-direction: column;
  gap: 1.25rem;
}

.funnel__pillar-card {
  display: flex;
  gap: 1.5rem;
  align-items: flex-start;
  background: #ffffff;
  border: 1px solid #E4EDF7;
  border-radius: 16px;
  padding: 1.75rem 2rem;
  position: relative;
  box-shadow: 0 2px 12px rgba(0, 82, 165, 0.05);

  @media (max-width: 640px) { flex-direction: column; padding: 1.5rem; }
}

.funnel__pillar-num {
  flex-shrink: 0;
  @include fonts.heading-font(800);
  font-size: 2.8rem;
  color: rgba(colors.$OS-NAVY, 0.07);
  line-height: 1;
  user-select: none;
  width: 48px;
}

.funnel__pillar-content {
  flex: 1;
}

.funnel__pillar-icon {
  width: 44px;
  height: 44px;
  border-radius: 10px;
  background: colors.$OS-NAVY;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 0.85rem;
  i { color: #ffffff; font-size: 1.1rem; }
}

.funnel__pillar-title {
  @include fonts.heading-font(700);
  font-size: 1.05rem;
  color: colors.$OS-DARK;
  margin: 0 0 0.5rem;
}

.funnel__pillar-body {
  font-size: 0.9rem;
  color: #4A5F7A;
  line-height: 1.6;
  margin: 0;
}

.funnel__testimonials {
  padding: 4rem 0;
  background: #ffffff;
}

.funnel__test-carousel {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.funnel__test-card {
  background: #F5F8FF;
  border: 1px solid rgba(colors.$OS-NAVY, 0.1);
  border-left: 4px solid colors.$OS-NAVY;
  border-radius: 16px;
  padding: 2rem;
  max-width: 720px;
  margin: 0 auto;
  box-shadow: 0 4px 24px rgba(0, 82, 165, 0.07);
}

.funnel__test-quote {
  font-size: 2.2rem;
  color: rgba(colors.$OS-NAVY, 0.12);
  display: block;
  margin-bottom: 0.75rem;
  line-height: 1;
}

.funnel__test-text {
  font-size: 1rem;
  color: colors.$OS-DARK;
  line-height: 1.65;
  margin: 0 0 1.5rem;
  font-style: italic;
}

.funnel__test-author {
  display: flex;
  align-items: center;
  gap: 0.75rem;

  strong { display: block; color: colors.$OS-DARK; font-size: 0.9rem; font-weight: 700; }
  span { font-size: 0.78rem; color: #8A9BB5; }
}

.funnel__test-avatar {
  width: 44px;
  height: 44px;
  border-radius: 50%;
  background: colors.$OS-NAVY;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  i { color: #ffffff; font-size: 1.2rem; }
}

.funnel__test-dots {
  display: flex;
  justify-content: center;
  gap: 0.6rem;
  margin-top: 1.25rem;
}

.funnel__test-dot {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  border: none;
  background: #D0DBE8;
  cursor: pointer;
  transition: background 0.2s, transform 0.2s;
  padding: 0;

  &.active { background: colors.$OS-NAVY; transform: scale(1.3); }
  &:hover { background: colors.$OS-BLUE; }
}

.funnel__authority {
  padding: 4rem 0;
  background: linear-gradient(135deg, #EEF4FF 0%, #F9FBFF 100%);
  border-top: 1px solid #E4EDF7;
  border-bottom: 1px solid #E4EDF7;
}

.funnel__authority-inner {
  display: flex;
  gap: 2.5rem;
  align-items: flex-start;
  @media (max-width: 640px) { flex-direction: column; align-items: center; }
}

.funnel__authority-photo-wrap { flex-shrink: 0; }

.funnel__authority-avatar {
  width: 112px;
  height: 112px;
  border-radius: 50%;
  background: colors.$OS-NAVY;
  display: flex;
  align-items: center;
  justify-content: center;
  border: 4px solid #ffffff;
  box-shadow: 0 4px 20px rgba(0, 82, 165, 0.2);
  i { color: rgba(#ffffff, 0.7); font-size: 3rem; }
}

.funnel__authority-content { flex: 1; }

.funnel__authority-eyebrow {
  font-family: fonts.$font-interface;
  font-size: 0.76rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  color: colors.$OS-BLUE;
  margin: 0 0 0.35rem;
}

.funnel__authority-name {
  @include fonts.heading-font(800);
  font-size: 2rem;
  color: colors.$OS-DARK;
  margin: 0 0 0.2rem;
  letter-spacing: -0.02em;
}

.funnel__authority-role {
  font-size: 0.88rem;
  color: #8A9BB5;
  margin: 0 0 1rem;
}

.funnel__authority-bio {
  font-size: 0.93rem;
  color: #3A4F6A;
  line-height: 1.65;
  margin: 0 0 1rem;
  strong { color: colors.$OS-DARK; font-weight: 700; }
}

.funnel__authority-creds {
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
    font-size: 0.86rem;
    color: #3A4F6A;
    i { color: colors.$OS-BLUE; font-size: 0.82rem; flex-shrink: 0; }
  }
}

.funnel__scarcity {
  padding: 4.5rem 0;
  background: colors.$OS-NAVY;
  text-align: center;
}

.funnel__scarcity-badge {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.35rem 1rem;
  border-radius: 999px;
  background: rgba(#ffffff, 0.08);
  border: 1px solid rgba(#ffffff, 0.18);
  font-family: fonts.$font-interface;
  font-size: 0.75rem;
  font-weight: 700;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: rgba(#ffffff, 0.75);
  margin-bottom: 1rem;
  i { color: rgba(#ffffff, 0.5); font-size: 0.8rem; }
}

.funnel__scarcity-title {
  @include fonts.heading-font(800);
  font-size: clamp(1.8rem, 4vw, 2.8rem);
  color: #ffffff;
  margin: 0 0 1rem;
  letter-spacing: -0.025em;
  line-height: 1.15;
}

.funnel__scarcity-accent { color: colors.$OS-RED; }

.funnel__scarcity-sub {
  font-size: 1rem;
  color: rgba(#ffffff, 0.65);
  margin: 0 auto 1.5rem;
  max-width: 560px;
  line-height: 1.6;
}

.funnel__scarcity-cta-text {
  font-size: 1.05rem;
  color: rgba(#ffffff, 0.85);
  margin: 0 auto 2rem;
  max-width: 560px;
  line-height: 1.55;

  strong { color: #ffffff; font-weight: 700; }
}

.funnel__cta-btn--final {
  margin: 0 auto 1rem;
  background: colors.$OS-RED;
  box-shadow: 0 4px 24px rgba(204, 0, 0, 0.4);
  max-width: 560px;
  &:hover { background: #AA0000; }
}

.funnel__scarcity .funnel__cta-sub { color: rgba(#ffffff, 0.5); }

.funnel__footer {
  background: colors.$OS-DARK;
  padding: 2rem 1.5rem;
}

.funnel__footer-inner {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.75rem;
  text-align: center;
}

.funnel__footer-logo-text {
  @include fonts.heading-font(800);
  font-size: 1.1rem;
  color: rgba(#ffffff, 0.7);
  letter-spacing: 0.08em;
  margin: 0;
}

.funnel__footer-desc {
  font-size: 0.72rem;
  color: rgba(#ffffff, 0.35);
  text-transform: uppercase;
  letter-spacing: 0.06em;
  margin: 0;
}

.funnel__footer-links {
  display: flex;
  gap: 1.5rem;
  a {
    font-size: 0.78rem;
    color: rgba(#ffffff, 0.45);
    text-decoration: none;
    transition: color 0.2s;
    &:hover { color: rgba(#ffffff, 0.85); }
  }
}

.funnel__footer-copy {
  font-size: 0.72rem;
  color: rgba(#ffffff, 0.28);
  margin: 0;
}
</style>
