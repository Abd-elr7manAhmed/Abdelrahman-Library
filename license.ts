// فحص الترخيص: بيسأل مكتبتي (Supabase بتاعك) هل الاشتراك لسه شغّال؟
export type LicenseEnv = { url?: string; anon?: string; key?: string }
export type LicenseState = { ok: boolean; reason: string; checkedAt: number }

const TTL = 10 * 60 * 1000 // بيعيد السؤال كل 10 دقايق

let state: LicenseState | null = null

export function resetLicenseCache() {
  state = null
}

export async function getLicense(
  env: LicenseEnv,
  fetcher: typeof fetch = fetch,
  now: () => number = Date.now,
): Promise<LicenseState> {
  if (!env.url || !env.anon || !env.key) {
    return { ok: false, reason: 'missing-config', checkedAt: now() }
  }
  if (state && now() - state.checkedAt < TTL) return state

  try {
    const res = await fetcher(`${env.url}/rest/v1/rpc/check_license`, {
      method: 'POST',
      headers: {
        apikey: env.anon,
        Authorization: `Bearer ${env.anon}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ p_key: env.key }),
      cache: 'no-store',
    })
    if (!res.ok) throw new Error('status ' + res.status)
    const data = await res.json()
    state = { ok: data?.active === true, reason: String(data?.reason ?? 'invalid'), checkedAt: now() }
    return state
  } catch {
    // السيرفر مش متاح: لو آخر حالة معروفة كانت «منتهي» نفضل موقوفين، غير كده نكمّل شغل عشان عطل مؤقت ما يوقفش الموقع
    if (state && !state.ok) return { ...state, checkedAt: now() }
    state = { ok: true, reason: 'unreachable', checkedAt: now() }
    return state
  }
}
