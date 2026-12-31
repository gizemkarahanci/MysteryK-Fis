export const kurus = (n: number) => Math.round(n * 100) / 100
/** Toplama kuruş üzerinden yapılır; 0,1 + 0,2 gibi toplamlar şaşmasın. */
export const topla = (l: number[]) => l.reduce((t, n) => t + Math.round(n * 100), 0) / 100

const bicim = new Intl.NumberFormat('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const yuvarlak = new Intl.NumberFormat('tr-TR', { maximumFractionDigits: 0 })
export const paraYaz = (n: number) => `${bicim.format(n)} TL`
export const paraKisa = (n: number) => `${yuvarlak.format(n)} TL`
export const paraKutuya = (n: number) => bicim.format(n)

/** "1.234,56", "1234.56", "1.234" ve "25" yazımlarını okur; sayı değilse null. */
export function paraOku(metin: string): number | null {
  let m = metin.replace(/[\s₺]|TL/gi, '')
  if (m.includes(',')) m = m.replace(/\./g, '').replace(',', '.')
  else if (/^-?\d{1,3}(\.\d{3})+$/.test(m)) m = m.replace(/\./g, '')
  return /^-?\d+(\.\d+)?$/.test(m) ? kurus(Number(m)) : null
}
