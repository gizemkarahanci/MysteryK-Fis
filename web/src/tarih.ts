// Bugünün tarihi sunucudaki gibi Türkiye saatine göre bulunur.
const gunBicimi = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Istanbul', year: 'numeric', month: '2-digit', day: '2-digit' })
export const bugun = () => gunBicimi.format(new Date())
export const buAy = () => bugun().slice(0, 7)

const gunden = (gun: string) => new Date(`${gun}T00:00:00Z`)
export function gunEkle(gun: string, n: number) {
  const d = gunden(gun)
  d.setUTCDate(d.getUTCDate() + n)
  return d.toISOString().slice(0, 10)
}
export function ayEkle(ay: string, n: number) {
  const [y, a] = ay.split('-').map(Number)
  return new Date(Date.UTC(y, a - 1 + n, 1)).toISOString().slice(0, 7)
}
export const ayGecerli = (ay: string | null): ay is string => /^20\d\d-(0[1-9]|1[0-2])$/.test(ay ?? '')
/** Takvimde gerçekten olan bir gün mü (30 Şubat değil)? */
export const gunGecerli = (gun: string) => /^\d{4}-\d{2}-\d{2}$/.test(gun) && !Number.isNaN(gunden(gun).getTime()) && gunden(gun).toISOString().startsWith(gun)

export const gunYaz = (gun: string, yil = false) =>
  gunden(gun).toLocaleDateString('tr-TR', { timeZone: 'UTC', day: 'numeric', month: 'long', ...(yil && { year: 'numeric' }) })
export const ayYaz = (ay: string, kisa = false) =>
  gunden(`${ay}-01`).toLocaleDateString('tr-TR', { timeZone: 'UTC', month: kisa ? 'short' : 'long', ...(!kisa && { year: 'numeric' }) })
