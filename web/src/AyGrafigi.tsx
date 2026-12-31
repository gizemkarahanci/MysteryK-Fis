import { useState } from 'react'
import { paraKisa, paraYaz } from './para'
import { ayYaz } from './tarih'

/** Üst sınırı 1, 2, 2,5 veya 5'in katı olan yuvarlak bir sayıya çıkarır. */
function ustSinir(n: number) {
  if (n <= 0) return 1000
  const b = 10 ** Math.floor(Math.log10(n))
  return ([1, 2, 2.5, 5, 10].find((k) => k * b >= n) ?? 10) * b
}

export function AyGrafigi({ aylar, git }: { aylar: { ay: string; toplam: number }[]; git: (ay: string) => void }) {
  const [uzerinde, setUzerinde] = useState<string | null>(null)
  const ust = ustSinir(Math.max(...aylar.map((a) => a.toplam)))
  const secili = aylar[aylar.length - 1].ay
  const goster = aylar.find((a) => a.ay === uzerinde) ?? aylar[aylar.length - 1]
  return (
    <>
      <p className="grafik-deger" aria-live="polite">{ayYaz(goster.ay)}: <b>{paraYaz(goster.toplam)}</b></p>
      <div className="grafik" onPointerLeave={() => setUzerinde(null)}>
        <div className="izgara" aria-hidden>{[1, 0.5, 0].map((k) => <span key={k}><small>{k === 0 ? '0' : paraKisa(ust * k)}</small></span>)}</div>
        <div className="sutunlar">{aylar.map((a) => (
          <button key={a.ay} className={a.ay === secili ? 'secili' : ''} onClick={() => git(a.ay)} onPointerEnter={() => setUzerinde(a.ay)} onFocus={() => setUzerinde(a.ay)} onBlur={() => setUzerinde(null)}
            aria-label={`${ayYaz(a.ay)}: ${paraYaz(a.toplam)}`}>
            <span className="sutun"><i style={{ height: `${(a.toplam / ust) * 100}%` }} /></span><span className="sutun-ad">{ayYaz(a.ay, true)}</span>
          </button>
        ))}</div>
      </div>
      <details><summary>Tablo olarak göster</summary>
        <table><thead><tr><th>Ay</th><th>Toplam</th></tr></thead><tbody>{aylar.map((a) => <tr key={a.ay}><td>{ayYaz(a.ay)}</td><td>{paraYaz(a.toplam)}</td></tr>)}</tbody></table>
      </details>
    </>
  )
}
