/**
 * Meta Conversions API (CAPI) helper for Solecap Solar.
 * Sends server-side events directly from the browser.
 * NOTE: In production, consider routing CAPI calls through your own backend
 * to avoid exposing the access token in client-side code.
 */

import { getStoredFbParams } from './fbclid'

const PIXEL_ID = import.meta.env.VITE_META_PIXEL_ID || '1729460291396561'
const CAPI_TOKEN = import.meta.env.VITE_META_CAPI_TOKEN || 'EAATNdEq2kmEBR8vDmxeGDPHAuUG1HH6SlBNfH7QvrEjxeIZAIVYlh7w3pVRKh9svOPlXSdN8sDZA5AXi8nSFrpZBgHN4F5bIGInugxfzE8URODpS22FMQ1kOBJplfWWiC0zGTI1PZBYpF8wkj6JaWbaCfs4waXak6xLa5RtFZAEOM32nunQC35KZCcslAQPHlQswZDZD'
const API_VERSION = 'v18.0'
const DEFAULT_CURRENCY = 'USD'

export function initMetaPixel(): void {
  if (typeof window === 'undefined') return
  const id = PIXEL_ID
  if (id && (window as any).fbq) {
    if (!(window as any)._meta_pixel_inited) {
      ;(window as any).fbq('init', id)
      ;(window as any)._meta_pixel_inited = true
    }
  }
}

async function sha256(message: string): Promise<string> {
  if (!message) return ''
  const msgBuffer = new TextEncoder().encode(message.trim().toLowerCase())
  const hashBuffer = await crypto.subtle.digest('SHA-256', msgBuffer)
  const hashArray = Array.from(new Uint8Array(hashBuffer))
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('')
}

function getCookie(name: string): string {
  const match = document.cookie.match(new RegExp('(?:^|;)\\s*' + name + '=([^;]*)'))
  return match ? decodeURIComponent(match[1]) : ''
}

function generateFbp(): string {
  return `fb.1.${Date.now()}.${Math.random().toString(36).slice(2, 15)}`
}

function getFbp(): string {
  return getCookie('_fbp') || generateFbp()
}

export interface CapiUserData {
  email?: string
  phone?: string
  firstName?: string
  lastName?: string
  city?: string
  country?: string
  zip?: string
}

export interface CapiCustomData {
  content_name?: string
  content_category?: string
  status?: string
  value?: number
  currency?: string
}

export interface CapiEventOptions {
  eventName: string
  eventId?: string
  userData?: CapiUserData
  customData?: CapiCustomData
  testEventCode?: string
}

/**
 * Sends an event to Meta Conversions API.
 * Falls back silently if crypto/Pixel ID/token are unavailable.
 */
export async function sendCapiEvent(options: CapiEventOptions): Promise<void> {
  if (!PIXEL_ID || !CAPI_TOKEN) return
  if (typeof crypto === 'undefined' || !crypto.subtle) return

  const fbParams = getStoredFbParams()
  const fbp = getFbp()
  const fbc = fbParams.fbc || getCookie('_fbc') || ''

  const userData: Record<string, string | string[]> = {
    client_ip_address: '',
    client_user_agent: navigator.userAgent,
    fbp,
  }

  if (fbc) userData.fbc = fbc

  const ud = options.userData || {}
  const hashes = await Promise.all([
    ud.email ? sha256(ud.email) : '',
    ud.phone ? sha256(ud.phone.replace(/\D/g, '')) : '',
    ud.firstName ? sha256(ud.firstName) : '',
    ud.lastName ? sha256(ud.lastName) : '',
    ud.city ? sha256(ud.city) : '',
    ud.country ? sha256(ud.country) : '',
    ud.zip ? sha256(ud.zip) : '',
  ])

  if (hashes[0]) userData.em = [hashes[0]]
  if (hashes[1]) userData.ph = [hashes[1]]
  if (hashes[2]) userData.fn = [hashes[2]]
  if (hashes[3]) userData.ln = [hashes[3]]
  if (hashes[4]) userData.ct = [hashes[4]]
  if (hashes[5]) userData.country = [hashes[5]]
  if (hashes[6]) userData.zp = [hashes[6]]

  const payload: Record<string, unknown> = {
    data: [
      {
        event_name: options.eventName,
        event_time: Math.floor(Date.now() / 1000),
        event_id: options.eventId || `ss_${Date.now()}_${Math.random().toString(36).slice(2)}`,
        action_source: 'website',
        event_source_url: window.location.href,
        user_data: userData,
        custom_data: {
          ...(options.customData || {}),
          currency: options.customData?.currency || 'USD',
        },
      },
    ],
  }

  if (options.testEventCode) {
    payload.test_event_code = options.testEventCode
  }

  try {
    await fetch(
      `https://graph.facebook.com/${API_VERSION}/${PIXEL_ID}/events?access_token=${CAPI_TOKEN}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        keepalive: true,
      }
    )
  } catch {
    try {
      await fetch(
        `https://graph.facebook.com/${API_VERSION}/${PIXEL_ID}/events?access_token=${CAPI_TOKEN}`,
        {
          method: 'POST',
          mode: 'no-cors',
          headers: { 'Content-Type': 'text/plain' },
          body: JSON.stringify(payload),
        }
      )
    } catch {
      // silent fail
    }
  }
}

/**
 * Convenience: send both browser Pixel and CAPI event.
 */
export function trackMeta(
  eventName: string,
  params?: Record<string, unknown>,
  options?: { eventID?: string; userData?: CapiUserData; testEventCode?: string }
): void {
  initMetaPixel()
  const eventId = options?.eventID || `evt_${Date.now()}_${Math.random().toString(36).slice(2)}`
  const metaParams = {
    ...(params || {}),
    currency: (params?.currency as string) || DEFAULT_CURRENCY,
  }

  ;(window as any).fbq?.('track', eventName, metaParams, { eventID: eventId })

  sendCapiEvent({
    eventName,
    eventId,
    userData: options?.userData,
    customData: metaParams as CapiCustomData,
    testEventCode: options?.testEventCode,
  }).catch(() => {})
}
