# MysteryK Fiş

Alışveriş fişinin fotoğrafını okuyan, paranın nereye gittiğini gösteren harcama defteri.

**[Tarayıcıda dene](https://gizemkarahanci.github.io/MysteryK-Fis/)** (kurulum ve anahtar gerekmez, örnek fişlerle açılır)

![Özet ekranı](docs/ozet.png)

| Fişlerim | Okunan fişi kontrol etme |
|---|---|
| ![Fişlerim](docs/fisler.png) | ![Kontrol ekranı](docs/kontrol.png) |
| **Bütçe** | **Fiş, koyu tema** |
| ![Bütçe](docs/butce.png) | ![Koyu temada fiş](docs/koyu.png) |

## Neler var?

- **Fotoğraftan okuma:** Yapay zekâ (Google Gemini) mağazayı, tarihi, ürünleri ve toplamı okur, kategoriyi önerir. Sen kontrol etmeden hiçbir şey kaydedilmez
- **Özet:** Ayın harcaması fiş gibi yazılır. Son 6 ayın grafiği, en çok harcanan yerler ve geçen ayla karşılaştırma
- **Fişlerim:** Mağaza veya ürün adıyla arama, aya ve kategoriye göre filtre
- **Bütçe:** Kategorilere aylık sınır konur. Sınıra yaklaşınca ve aşınca uyarır
- **Aynı fiş uyarısı:** Mağazası, tarihi ve toplamı aynı olan fiş ikinci kez eklenirken sorar
- **Elle yazma, koyu tema ve telefon görünümü**

Bütün örnek fişler uydurmadır.

## Fotoğraf okutma

Fotoğraf okutmak için kendi Gemini anahtarın gerekir. [Google AI Studio](https://aistudio.google.com/api-keys) üzerinden alınır, ücretsiz kullanımın Google'ın belirlediği sınırları vardır. Anahtarı uygulamada **Fiş ekle** ekranına yapıştır.

- Fotoğraf Google'a gönderilir. Üstünde kart numarası, ad veya sağlık bilgisi olan fişi okutma.
- Göndermeden önce fotoğraf küçültülür, içindeki konum bilgisi silinir. Uygulama fotoğrafı saklamaz.
- Anahtar yalnızca senin tarayıcında durur ve yalnızca Google'a gönderilir.

Anahtarın yoksa **Örnek fişle dene** düğmesi aynı adımları hazır bir cevapla gösterir.

## Çalıştırma

[Docker](https://www.docker.com/products/docker-desktop/) gerekir.

1. `.env.example` dosyasını `.env` adıyla kopyala ve içine bir parola yaz.
2. Şu komutu çalıştır:

   ```bash
   docker compose up -d --build
   ```

3. http://localhost:8091 adresini aç.

Tablolar ve örnek fişler ilk açılışta kendiliğinden oluşur.

## Nasıl yapıldı?

| Klasör | İçinde ne var |
|---|---|
| `api` | C#, .NET 10 minimal API, Entity Framework Core, SQL Server |
| `api.tests` | xUnit testleri |
| `web` | React, TypeScript, Vite |
| `ornek-veri` | API ve deneme sürümünün ortak kullandığı uydurma fişler |

Öne çıkan kararlar:

- Yapay zekânın cevabına güvenilmez: gelecekteki tarih, eksi toplam veya bilinmeyen kategori boş bırakılır ve kullanıcıya sorulur.
- Yoğun olan veya sınırı dolan model atlanır, sıradaki Gemini modeli denenir.
- Süren ay, geçen ayın aynı günlerine kadar olan harcamayla karşılaştırılır. Ayın 5'inde koca bir ayla kıyas yapılmaz.
- Gün hesapları Türkiye saatine göre yapılır, aramada `IŞIL` ile `ışıl` eşleşir.
- Deneme sürümü sunucusuz çalışır: aynı ekranlar, API yerine tarayıcıdaki kayıtları kullanır.

## Geliştirme

.NET 10 SDK ve Node.js 22 veya üstü gerekir.

| Komut | Ne yapar |
|---|---|
| `dotnet test` | API testlerini gerçek SQL Server üzerinde çalıştırır, Docker açık olmalı |
| `npm run demo` (`web` klasöründe) | Arayüzü sunucusuz, örnek fişlerle açar |
| `npm run build` (`web` klasöründe) | Arayüzü derler |

## Sınırlar

Bu bir öğrenme projesidir. Kullanıcı girişi yoktur, bu yüzden internete açık bir sunucuda kullanılmamalıdır. Yapay zekâ yanlış okuyabilir, kaydetmeden önce tarihi ve toplamı fişle karşılaştır.
