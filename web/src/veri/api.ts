import { AyniFisHatasi, type VeriKaynagi } from '../tipler'

async function istek<T>(yol: string, method = 'GET', govde?: unknown): Promise<T> {
  let yanit: Response
  try {
    yanit = await fetch(`/api${yol}`, { method, ...(govde !== undefined && { headers: { 'content-type': 'application/json' }, body: JSON.stringify(govde) }) })
  } catch {
    throw new Error('Sunucuya ulaşılamadı. Yazdıkların duruyor, birazdan tekrar dene.')
  }
  if (yanit.status === 204) return undefined as T
  if (yanit.ok) return yanit.json()
  const hata = await yanit.json().catch(() => null)
  if (yanit.status === 409 && hata?.ayniFisId) throw new AyniFisHatasi(hata.detail, hata.ayniFisId)
  const alanlar = hata?.errors ? Object.values<string[]>(hata.errors).flat().join(' ') : ''
  throw new Error(alanlar || hata?.detail || 'Beklenmeyen bir hata oldu.')
}

export const api: VeriKaynagi = {
  ozet: (ay) => istek(`/ozet${ay ? `?ay=${ay}` : ''}`),
  listele: (f) => {
    const p = new URLSearchParams()
    for (const [k, v] of Object.entries(f)) if (v) p.set(k, String(v))
    return istek(`/fisler?${p}`)
  },
  detay: (id) => istek(`/fisler/${id}`),
  ekle: (f, yineDe) => istek(`/fisler${yineDe ? '?yineDe=true' : ''}`, 'POST', f),
  degistir: (id, f) => istek(`/fisler/${id}`, 'PUT', f),
  sil: (id) => istek(`/fisler/${id}`, 'DELETE'),
  butceler: () => istek('/butceler'),
  butceYaz: (k, aylikSinir) => (aylikSinir === null ? istek(`/butceler/${k}`, 'DELETE') : istek(`/butceler/${k}`, 'PUT', { aylikSinir })),
}
