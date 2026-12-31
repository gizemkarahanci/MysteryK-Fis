/**
 * Fotoğrafı küçültüp yeniden JPEG yapar. Böylece hem daha az veri gider
 * hem de telefonun fotoğrafa eklediği konum bilgisi silinir.
 */
export async function resmiHazirla(dosya: File): Promise<Blob> {
  if (!dosya.type.startsWith('image/') && !/\.(jpe?g|png|webp|heic|heif)$/i.test(dosya.name)) throw new Error('Bu bir fotoğraf değil. JPG veya PNG seç.')
  let resim: ImageBitmap
  try {
    resim = await createImageBitmap(dosya, { imageOrientation: 'from-image' })
  } catch {
    throw new Error('Fotoğraf açılamadı. JPG veya PNG olarak kaydedip tekrar dene.')
  }
  const olcek = Math.min(1, 2000 / Math.max(resim.width, resim.height))
  const tuval = document.createElement('canvas')
  tuval.width = Math.max(1, Math.round(resim.width * olcek))
  tuval.height = Math.max(1, Math.round(resim.height * olcek))
  tuval.getContext('2d')!.drawImage(resim, 0, 0, tuval.width, tuval.height)
  resim.close()
  return new Promise((tamam, hata) => tuval.toBlob((b) => (b ? tamam(b) : hata(new Error('Fotoğraf hazırlanamadı.'))), 'image/jpeg', 0.88))
}

export const base64 = (b: Blob) => new Promise<string>((tamam, hata) => {
  const o = new FileReader()
  o.onload = () => tamam(String(o.result).split(',')[1])
  o.onerror = () => hata(new Error('Fotoğraf okunamadı.'))
  o.readAsDataURL(b)
})
