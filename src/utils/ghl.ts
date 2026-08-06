const GHL_WEBHOOK = import.meta.env.VITE_WEBHOOK_TRACKING ?? 'https://services.leadconnectorhq.com/hooks/dsDJIvLtfPylqdpLiZWF/webhook-trigger/p5fTyvEJOjffD9N8tFom'

export function generateEventId(prefix = 'evt'): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2)}`
}

export async function trackStage(etapa: string, data: Record<string, string> & { event_id?: string }) {
  try {
    const event_id = data.event_id ?? generateEventId('view')
    const payload = { etapa, event_id, ...data }
    try {
      await fetch(GHL_WEBHOOK, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
    } catch {
      // Fallback with no-cors if preflight/CORS fails
      await fetch(GHL_WEBHOOK, {
        method: 'POST',
        mode: 'no-cors',
        headers: { 'Content-Type': 'text/plain' },
        body: JSON.stringify(payload),
      }).catch(() => {})
    }
  } catch {
    // silencioso
  }
}
