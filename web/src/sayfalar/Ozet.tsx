import { Link, useSearchParams } from 'react-router-dom'
import { AyGrafigi } from '../AyGrafigi'
import { Hata, Kagit, Satir, SinirCubugu, sinirDurumu, useVeri, Yukleniyor } from '../parcalar'
import { paraKisa, paraYaz } from '../para'
import { Simge } from '../Simge'
import { ayEkle, ayGecerli, ayYaz, buAy } from '../tarih'
import { KATEGORI_ADI, type Ozet as OzetVerisi } from '../tipler'
import { veri } from '../veri'

export default function Ozet() {
  const [p, setP] = useSearchParams()
  const istenen = p.get('ay')
  const ay = ayGecerli(istenen) && istenen <= buAy() ? istenen : buAy()
  const { veri: o, hata, yenile } = useVeri(() => veri.ozet(ay), ay)
  const git = (yeni: string) => setP(yeni === buAy() ? {} : { ay: yeni })
  if (hata) return <Hata mesaj={hata} yenile={yenile} />
  if (!o) return <Yukleniyor />

  const sinirli = o.kategoriler.filter((k) => k.sinir !== null)
  const asan = sinirli.filter((k) => sinirDurumu(k.toplam, k.sinir!) !== 'iyi').length
  return (
    <div className="ozet">
      <div className="sol-sutun">
        <section className="yazici" aria-label="Ay özeti">
          <Kagit key={o.ay} className="cikan">
            <div className="ay-sec">
              <button onClick={() => git(ayEkle(ay, -1))} aria-label="Önceki ay"><Simge ad="sol" /></button>
              <h1>{ayYaz(o.ay)}</h1>
              <button onClick={() => git(ayEkle(ay, 1))} disabled={ay >= buAy()} aria-label="Sonraki ay"><Simge ad="sag" /></button>
            </div>
            <p className="fis-orta">{o.adet} fiş</p>
            <hr />
            {o.adet === 0 ? <p className="fis-orta soluk">Bu ay için fiş yok.</p> : o.kategoriler.filter((k) => k.toplam > 0).map((k) => (
              <Link key={k.kategori} to={`/fisler?${new URLSearchParams({ ay: o.ay, kategori: k.kategori })}`}><Satir ad={KATEGORI_ADI[k.kategori]} tutar={paraYaz(k.toplam)} /></Link>
            ))}
            <hr />
            <div className="ay-toplam"><span>TOPLAM</span><strong>{paraYaz(o.toplam)}</strong></div>
            <Karsilastirma o={o} />
          </Kagit>
        </section>
        {o.magazalar.length > 0 && (
          <section className="kutu">
            <div className="kutu-bas"><h2>En çok harcanan yerler</h2></div>
            <ul className="yerler">{o.magazalar.map((m) => (
              <li key={m.magaza}><Link to={`/fisler?${new URLSearchParams({ ay: o.ay, ara: m.magaza })}`}><Satir ad={<>{m.magaza} <small>{m.adet} fiş</small></>} tutar={paraKisa(m.toplam)} /></Link></li>
            ))}</ul>
          </section>
        )}
      </div>

      <div className="yan">
        <section className="kutu">
          <div className="kutu-bas"><h2>Son 6 ay</h2></div>
          <AyGrafigi aylar={o.sonAylar} git={git} />
        </section>
        <section className="kutu">
          <div className="kutu-bas"><h2>Bütçe</h2><Link to="/butce">{sinirli.length ? 'Düzenle' : 'Sınır koy'}</Link></div>
          {sinirli.length === 0 ? <p className="soluk">Bir kategoriye aylık sınır koyarsan, yaklaşınca burada görürsün.</p> : (
            <>
              {asan > 0 && <p className="soluk">{asan} kategori dikkat istiyor.</p>}
              <ul className="butce-ozet">{sinirli.map((k) => (
                <li key={k.kategori}><div className="butce-ad"><b>{KATEGORI_ADI[k.kategori]}</b><span>{paraKisa(k.toplam)} / {paraKisa(k.sinir!)}</span></div><SinirCubugu toplam={k.toplam} sinir={k.sinir!} /></li>
              ))}</ul>
            </>
          )}
        </section>
      </div>
    </div>
  )
}

function Karsilastirma({ o }: { o: OzetVerisi }) {
  const onceki = ayYaz(ayEkle(o.ay, -1)).split(' ')[0]
  const donem = o.karsilastirmaGunu ? `${onceki} ayının ilk ${o.karsilastirmaGunu} gününe` : `${onceki} ayına`
  if (!o.onceki || !o.toplam) return null
  const fark = o.toplam - o.onceki
  const yuzde = Math.round((Math.abs(fark) / o.onceki) * 100)
  return <p className="fis-orta kiyas">{yuzde === 0 ? <>{donem} göre aynı</> : <>{donem} göre <b>{paraKisa(Math.abs(fark))} {fark > 0 ? 'fazla' : 'az'}</b> (%{yuzde})</>}</p>
}
