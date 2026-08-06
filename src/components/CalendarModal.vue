<script setup lang="ts">
import { ref, watch, onMounted, onUnmounted } from 'vue'
import { useRouter } from 'vue-router'
import { trackStage, generateEventId } from '@/utils/ghl'
import { trackMeta } from '@/utils/capi'
import { useContactStore } from '@/stores/contact'
import { getStoredFbParams } from '@/utils/fbclid'

const props = defineProps<{ open: boolean }>()
const emit = defineEmits<{ (e: 'close'): void }>()

const router = useRouter()
const contactStore = useContactStore()
const IS_DEV = window.location.hostname === 'localhost'

const submitting = ref(false)
const touched = ref(false)

const form = ref({
  tipo_propiedad: '',
  consumo_mensual: '',
  solucion_deseada: '',
  reto: '',
  consent: false,
})

const wordCount = (s: string) => s.trim().split(/\s+/).filter(Boolean).length

const isValid = () =>
  !!form.value.tipo_propiedad &&
  !!form.value.consumo_mensual &&
  !!form.value.solucion_deseada &&
  wordCount(form.value.reto) >= 10 &&
  form.value.consent

const qualifies = () => {
  if (form.value.consumo_mensual === 'menos200') return false
  return true
}

const handleSubmit = async () => {
  touched.value = true
  if (!isValid()) return

  submitting.value = true
  const contact = contactStore.get()
  const califica = qualifies()
  const scheduleEventId = generateEventId('schedule')

  const tipoPropiedadLabel: Record<string, string> = {
    residencial: 'Residencia de alto nivel',
    comercial: 'Negocio / local comercial',
    industrial: 'Planta industrial / bodega',
    varias: 'Varias propiedades del mismo dueño',
  }
  const consumoLabel: Record<string, string> = {
    menos200: 'Menos de $200 USD/mes',
    mas200: '$200 – $1,000 USD/mes',
    mas1000: '$1,000 – $5,000 USD/mes',
    mas5000: 'Más de $5,000 USD/mes',
  }
  const solucionLabel: Record<string, string> = {
    ongrid: 'On-grid (con medidor bidireccional, sin baterías)',
    offgrid: 'Off-grid (independencia total con baterías)',
    hibrido: 'Híbrido (respaldo ante cortes + ahorro en red)',
    nose: 'No estoy seguro, quiero diagnóstico',
  }

  const etiquetas = [
    'funnel-solecapsolar',
    'step-2-cualificacion',
    califica ? 'califica-ss' : 'no-califica-ss',
    `propiedad-${form.value.tipo_propiedad}`,
    `consumo-${form.value.consumo_mensual}`,
    `solucion-${form.value.solucion_deseada}`,
  ]

  const notas = `
━━━━━━━━━━━━━━━━━━━━━━━━
SOLECAP SOLAR — Cualificación
━━━━━━━━━━━━━━━━━━━━━━━━
👤 ${contact.nombre} ${contact.apellido}
📧 ${contact.email}
📱 ${contact.telefono}
━━━━━━━━━━━━━━━━━━━━━━━━
🏠 Tipo de propiedad: ${tipoPropiedadLabel[form.value.tipo_propiedad] ?? form.value.tipo_propiedad}
⚡ Consumo mensual aprox.: ${consumoLabel[form.value.consumo_mensual] ?? form.value.consumo_mensual}
🔋 Solución deseada: ${solucionLabel[form.value.solucion_deseada] ?? form.value.solucion_deseada}
💡 Reto: ${form.value.reto}
━━━━━━━━━━━━━━━━━━━━━━━━
${califica ? '✅ CALIFICA' : '❌ NO CALIFICA — Consumo eléctrico por debajo del mínimo'}
  `.trim()

  const pageEntry = Number(sessionStorage.getItem('alu_page_entry')) || Date.now()
  const pageDuration = Math.floor((Date.now() - pageEntry) / 1000)
  const notasConTiempo = `${notas}\n⏳ Tiempo total en página: ${Math.floor(pageDuration / 60)}m ${pageDuration % 60}s`

  const etiquetasStr = etiquetas.join(', ')
  const payload: Record<string, string> = {
    nombre: contact.nombre,
    apellido: contact.apellido,
    email: contact.email,
    telefono: contact.telefono,
    phone: contact.telefono,
    paso: '2-cualificacion',
    tipo_propiedad: form.value.tipo_propiedad,
    consumo_mensual: form.value.consumo_mensual,
    solucion_deseada: form.value.solucion_deseada,
    reto: form.value.reto,
    cualificado: califica ? 'true' : 'false',
    etiquetas: etiquetasStr,
    tags: etiquetasStr,
    notas: notasConTiempo,
    nota: notasConTiempo,
    pageDuration: String(pageDuration),
    event_id: scheduleEventId,
    ...getStoredFbParams(),
  }

  trackStage('cualificacion_completada', payload)

  const calificacionWebhook = import.meta.env.VITE_WEBHOOK_CALIFICACION ?? 'https://services.leadconnectorhq.com/hooks/dsDJIvLtfPylqdpLiZWF/webhook-trigger/6aaffZlVCCA29W1mXTFV'
  if (calificacionWebhook) {
    try {
      await fetch(calificacionWebhook, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
    } catch {
      await fetch(calificacionWebhook, {
        method: 'POST',
        mode: 'no-cors',
        headers: { 'Content-Type': 'text/plain' },
        body: JSON.stringify(payload),
      }).catch(() => {})
    }
  }

  trackMeta(
    'CompleteRegistration',
    { content_name: 'cualificacion-step2', status: califica ? 'califica' : 'no-califica' },
    {
      eventID: scheduleEventId,
      userData: {
        email: contact.email,
        phone: contact.telefono,
        firstName: contact.nombre,
        lastName: contact.apellido,
        country: 'ec',
      },
    }
  )

  submitting.value = false
  emit('close')

  if (califica) {
    trackMeta('Lead', { content_name: 'cualificacion-califica' }, {
      userData: {
        email: contact.email,
        phone: contact.telefono,
        firstName: contact.nombre,
        lastName: contact.apellido,
        country: 'ec',
      },
    })
    router.push('/agendar')
  } else {
    if (!IS_DEV) localStorage.setItem('os_disq_at', String(Date.now()))
    router.push('/sin-espacio')
  }
}

const onKeydown = (e: KeyboardEvent) => { if (e.key === 'Escape') emit('close') }

onMounted(() => document.addEventListener('keydown', onKeydown))
onUnmounted(() => document.removeEventListener('keydown', onKeydown))

watch(() => props.open, (v) => {
  if (v) {
    touched.value = false
    form.value = { tipo_propiedad: '', consumo_mensual: '', solucion_deseada: '', reto: '', consent: false }
  }
  document.body.style.overflow = v ? 'hidden' : ''
})
</script>

<template>
  <Teleport to="body">
    <Transition name="cal-fade">
      <div v-if="open" class="cal-backdrop" @click.self="emit('close')" role="dialog" aria-modal="true" aria-labelledby="cal-title">

        <div class="cal-modal">

          <button class="cal-close" @click="emit('close')" aria-label="Cerrar">
            <i class="fa-solid fa-xmark"></i>
          </button>

          <div class="cal-header">
            <div class="cal-header-icon" aria-hidden="true">
              <i class="fa-solid fa-solar-panel"></i>
            </div>
            <h2 id="cal-title" class="cal-title">
              Antes de agendar, cuéntanos sobre
              <span class="cal-accent">tu consumo energético</span>
            </h2>
            <p class="cal-subtitle">4 preguntas para diseñar tu propuesta solar — 60 segundos.</p>
          </div>

          <form class="cal-form" @submit.prevent="handleSubmit" novalidate>

            <!-- Q1 — Tipo de propiedad -->
            <fieldset class="cal-fieldset" :class="{ 'has-error': touched && !form.tipo_propiedad }">
              <legend class="cal-legend">
                <span class="cal-q-num">01</span>
                ¿Qué tipo de propiedad quieres optimizar?
              </legend>
              <div class="cal-options">
                <label v-for="opt in [
                  { value: 'residencial', label: 'Residencia de alto nivel' },
                  { value: 'comercial', label: 'Negocio / local comercial' },
                  { value: 'industrial', label: 'Planta industrial / bodega' },
                  { value: 'varias', label: 'Varias propiedades del mismo dueño' },
                ]" :key="opt.value" class="cal-option" :class="{ selected: form.tipo_propiedad === opt.value }">
                  <input type="radio" :value="opt.value" v-model="form.tipo_propiedad" hidden />
                  <span class="cal-option__radio" aria-hidden="true" />
                  <span class="cal-option__label">{{ opt.label }}</span>
                </label>
              </div>
              <span v-if="touched && !form.tipo_propiedad" class="cal-error">Selecciona una opción</span>
            </fieldset>

            <!-- Q2 — Consumo mensual -->
            <fieldset class="cal-fieldset" :class="{ 'has-error': touched && !form.consumo_mensual, 'has-investment': form.consumo_mensual && form.consumo_mensual !== 'menos200' }">
              <legend class="cal-legend cal-legend--budget">
                <span class="cal-q-num cal-q-num--budget">02</span>
                <span>¿Cuál es tu consumo mensual aproximado de luz?</span>
                <i class="fa-solid fa-bolt cal-legend-chart" aria-hidden="true"></i>
              </legend>
              <div class="cal-options">
                <label v-for="opt in [
                  { value: 'mas5000', label: 'Más de $5,000 USD/mes', premium: true },
                  { value: 'mas1000', label: '$1,000 – $5,000 USD/mes', premium: true },
                  { value: 'mas200', label: '$200 – $1,000 USD/mes', premium: false },
                  { value: 'menos200', label: 'Menos de $200 USD/mes', premium: false },
                ]" :key="opt.value" class="cal-option" :class="{
                  selected: form.consumo_mensual === opt.value,
                  'cal-option--premium': opt.premium && form.consumo_mensual === opt.value,
                  'cal-option--low': opt.value === 'menos200' && form.consumo_mensual === 'menos200',
                  'cal-option--premium-hover': opt.premium && form.consumo_mensual !== opt.value,
                }">
                  <input type="radio" :value="opt.value" v-model="form.consumo_mensual" hidden />
                  <span class="cal-option__radio" aria-hidden="true" />
                  <i v-if="opt.premium" class="fa-solid fa-gem cal-option__gem" aria-hidden="true"></i>
                  <span class="cal-option__label">{{ opt.label }}</span>
                </label>
              </div>
              <span v-if="touched && !form.consumo_mensual" class="cal-error">Selecciona un rango</span>
            </fieldset>

            <!-- Q3 — Solución deseada -->
            <fieldset class="cal-fieldset" :class="{ 'has-error': touched && !form.solucion_deseada }">
              <legend class="cal-legend">
                <span class="cal-q-num">03</span>
                ¿Qué tipo de solución solar te interesa?
              </legend>
              <div class="cal-options">
                <label v-for="opt in [
                  { value: 'hibrido', label: 'Híbrido — ahorro + respaldo con baterías' },
                  { value: 'ongrid', label: 'On-grid — medidor bidireccional, sin baterías' },
                  { value: 'offgrid', label: 'Off-grid — independencia total de la red' },
                  { value: 'nose', label: 'No estoy seguro, quiero un diagnóstico' },
                ]" :key="opt.value" class="cal-option" :class="{ selected: form.solucion_deseada === opt.value }">
                  <input type="radio" :value="opt.value" v-model="form.solucion_deseada" hidden />
                  <span class="cal-option__radio" aria-hidden="true" />
                  <span class="cal-option__label">{{ opt.label }}</span>
                </label>
              </div>
              <span v-if="touched && !form.solucion_deseada" class="cal-error">Selecciona una opción</span>
            </fieldset>

            <!-- Q4 — Reto -->
            <fieldset class="cal-fieldset" :class="{ 'has-error': touched && wordCount(form.reto) < 10 }">
              <legend class="cal-legend">
                <span class="cal-q-num">04</span>
                ¿Cuál es tu principal desafío o frustración con la energía actual?
              </legend>
              <textarea
                v-model="form.reto"
                class="cal-textarea"
                placeholder="Ej: Mi planta sufre cortes frecuentes que paran la producción y la planilla eléctrica supera los $4,000 mensuales..."
                rows="4"
                aria-describedby="q4-hint"
              ></textarea>
              <span id="q4-hint" class="cal-hint">
                {{ wordCount(form.reto) }}/10 palabras mínimo
              </span>
              <span v-if="touched && wordCount(form.reto) < 10" class="cal-error">
                Describe tu desafío con al menos 10 palabras
              </span>
            </fieldset>

            <!-- Consent -->
            <label class="cal-consent" :class="{ 'has-error': touched && !form.consent }">
              <input type="checkbox" v-model="form.consent" />
              <span class="cal-consent__box" aria-hidden="true" />
              <span class="cal-consent__text">
                Acepto que Solecap Solar me contacte para brindarme una sesión de valoración técnica personalizada.
              </span>
            </label>
            <span v-if="touched && !form.consent" class="cal-error">Debes aceptar para continuar</span>

            <button type="submit" class="cal-submit" :disabled="submitting">
              <span v-if="!submitting">
                <i class="fa-solid fa-calendar-check" aria-hidden="true"></i>
                Ver disponibilidad
              </span>
              <span v-else>
                <i class="fa-solid fa-spinner fa-spin" aria-hidden="true"></i>
                Procesando...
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

.cal-fade-enter-active,
.cal-fade-leave-active { transition: opacity 0.25s ease; }
.cal-fade-enter-from,
.cal-fade-leave-to { opacity: 0; }

.cal-backdrop {
  position: fixed;
  inset: 0;
  z-index: 900;
  background: rgba(colors.$SS-DARK, 0.65);
  backdrop-filter: blur(4px);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 1rem;
  overflow-y: auto;
}

.cal-modal {
  background: #ffffff;
  border-radius: 20px;
  width: 100%;
  max-width: 560px;
  max-height: 90vh;
  overflow-y: auto;
  position: relative;
  box-shadow: 0 24px 80px rgba(0, 0, 0, 0.2);
  border: 1px solid #E4EDF7;
}

.cal-close {
  position: absolute;
  top: 1rem;
  right: 1rem;
  width: 32px;
  height: 32px;
  border-radius: 50%;
  border: none;
  background: #F5F8FF;
  color: #8A9BB5;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 0.9rem;
  transition: background 0.2s, color 0.2s;
  z-index: 1;
  &:hover { background: #E4EDF7; color: colors.$SS-DARK; }
}

.cal-header {
  padding: 2rem 2rem 1.25rem;
  border-bottom: 1px solid #F0F4FB;
  text-align: center;
}

.cal-header-icon {
  width: 52px;
  height: 52px;
  border-radius: 14px;
  background: colors.$SS-NAVY;
  display: flex;
  align-items: center;
  justify-content: center;
  margin: 0 auto 1rem;
  i { color: colors.$SS-SUN; font-size: 1.4rem; }
}

.cal-title {
  @include fonts.heading-font(800);
  font-size: 1.45rem;
  color: colors.$SS-DARK;
  margin: 0 0 0.5rem;
  line-height: 1.25;
  letter-spacing: -0.02em;
}

.cal-accent { color: colors.$SS-RED; }

.cal-subtitle {
  font-size: 0.86rem;
  color: #8A9BB5;
  margin: 0;
}

.cal-form {
  padding: 1.5rem 2rem 2rem;
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
}

.cal-fieldset {
  border: none;
  padding: 0;
  margin: 0;

  &.has-error .cal-options { border-color: colors.$SS-RED; border-radius: 10px; }

  &--budget {
    border: 1.5px solid transparent;
    border-radius: 12px;
    padding: 1rem 0.85rem;
    margin: 0 -0.85rem;
    transition: all 0.25s ease;

    &.has-investment {
      border-color: rgba(colors.$SS-BLUE, 0.2);
      background: rgba(colors.$SS-BLUE, 0.02);
      box-shadow: 0 0 20px rgba(colors.$SS-BLUE, 0.05);
    }
  }
}

.cal-legend {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  font-family: fonts.$font-interface;
  font-size: 0.88rem;
  font-weight: 700;
  color: colors.$SS-DARK;
  margin-bottom: 0.75rem;

  &--budget {
    gap: 0.4rem;
  }
}

.cal-legend-chart {
  color: colors.$SS-BLUE;
  font-size: 0.8rem;
  margin-left: auto;
  animation: chart-pulse 2s ease-in-out infinite;

  .cal-fieldset--budget.has-investment & {
    animation: chart-pulse 1s ease-in-out infinite;
  }
}

@keyframes chart-pulse {
  0%, 100% { opacity: 1; transform: scale(1); }
  50% { opacity: 0.5; transform: scale(0.85); }
}

.cal-q-num {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  border-radius: 6px;
  background: colors.$SS-NAVY;
  color: #ffffff;
  font-size: 0.72rem;
  font-weight: 800;
  flex-shrink: 0;

  &--budget {
    background: colors.$SS-BLUE;
    box-shadow: 0 0 12px rgba(colors.$SS-BLUE, 0.3);
  }
}

.cal-options {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.cal-option {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  padding: 0.75rem 1rem;
  border: 1.5px solid #E4EDF7;
  border-radius: 10px;
  cursor: pointer;
  transition: border-color 0.18s, background 0.18s;
  background: #FAFBFF;

  &:hover { border-color: colors.$SS-BLUE; background: #F0F6FF; }

  &.selected {
    border-color: colors.$SS-NAVY;
    background: #EEF4FF;
  }

  &__radio {
    width: 18px;
    height: 18px;
    border-radius: 50%;
    border: 2px solid #C8D8ED;
    flex-shrink: 0;
    position: relative;
    transition: border-color 0.18s;

    .cal-option.selected & {
      border-color: colors.$SS-NAVY;
      &::after {
        content: '';
        position: absolute;
        inset: 3px;
        border-radius: 50%;
        background: colors.$SS-NAVY;
      }
    }
  }

  &__label {
    font-size: 0.88rem;
    color: #3A4F6A;
    font-weight: 500;
    .cal-option.selected & { color: colors.$SS-DARK; font-weight: 600; }
  }
}

.cal-textarea {
  width: 100%;
  border: 1.5px solid #E4EDF7;
  border-radius: 10px;
  padding: 0.85rem 1rem;
  font-family: fonts.$font-secondary;
  font-size: 0.88rem;
  color: colors.$SS-DARK;
  background: #FAFBFF;
  resize: vertical;
  outline: none;
  transition: border-color 0.18s;
  line-height: 1.55;
  box-sizing: border-box;
  &::placeholder { color: #B0C0D5; }
  &:focus { border-color: colors.$SS-BLUE; background: #F5F9FF; }
}

.cal-hint {
  display: block;
  font-size: 0.76rem;
  color: #B0C0D5;
  margin-top: 0.35rem;
}

.cal-error {
  display: block;
  font-size: 0.78rem;
  color: colors.$SS-RED;
  margin-top: 0.35rem;
}

.cal-consent {
  display: flex;
  align-items: flex-start;
  gap: 0.75rem;
  cursor: pointer;

  input { display: none; }

  &__box {
    width: 18px;
    height: 18px;
    border: 2px solid #C8D8ED;
    border-radius: 5px;
    flex-shrink: 0;
    margin-top: 1px;
    transition: all 0.18s;
    display: flex;
    align-items: center;
    justify-content: center;

    input:checked ~ & {
      background: colors.$SS-NAVY;
      border-color: colors.$SS-NAVY;
      &::after { content: '✓'; color: #ffffff; font-size: 0.7rem; font-weight: 800; }
    }
  }

  &__text {
    font-size: 0.82rem;
    color: #6A7E95;
    line-height: 1.5;
  }
}

.cal-submit {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.6rem;
  background: colors.$SS-RED;
  color: #ffffff;
  border: none;
  border-radius: 12px;
  padding: 1rem 2rem;
  font-family: fonts.$font-accent;
  font-size: 0.97rem;
  font-weight: 800;
  letter-spacing: 0.04em;
  cursor: pointer;
  width: 100%;
  transition: background 0.2s ease, transform 0.15s ease;
  box-shadow: 0 4px 16px rgba(colors.$SS-RED, 0.3);
  &:hover:not(:disabled) { background: colors.$SS-URGENT-DARK; transform: translateY(-1px); }
  &:disabled { opacity: 0.65; cursor: not-allowed; }
}
</style>
