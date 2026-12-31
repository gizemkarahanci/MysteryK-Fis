using System.ComponentModel.DataAnnotations;

namespace MysteryFis.Api;

public record FisSatiri(int Id, string Magaza, DateOnly Tarih, decimal Toplam, Kategori Kategori, int KalemSayisi);
public record FisSayfasi(IReadOnlyList<FisSatiri> Kayitlar, int Toplam, decimal Tutar, int Sayfa, int SayfaBoyutu);
public record KalemSatiri(string Ad, decimal Tutar);
public record FisDetayi(int Id, string Magaza, DateOnly Tarih, decimal Toplam, Kategori Kategori, IReadOnlyList<KalemSatiri> Kalemler);

public record KategoriToplami(Kategori Kategori, decimal Toplam, decimal Onceki, decimal? Sinir);
public record AyToplami(string Ay, decimal Toplam);
public record MagazaToplami(string Magaza, decimal Toplam, int Adet);

/// <param name="Onceki">Önceki ayın toplamı. Süren ay için yalnızca aynı güne kadarki kısım alınır, yoksa ay başında hep "azaldı" görünür.</param>
/// <param name="KarsilastirmaGunu">Süren ayda karşılaştırmanın kaçıncı güne kadar yapıldığı; önceki ayın tamamı alındıysa null.</param>
public record Ozet(string Ay, decimal Toplam, int Adet, decimal Onceki, int? KarsilastirmaGunu,
    IReadOnlyList<KategoriToplami> Kategoriler, IReadOnlyList<AyToplami> SonAylar, IReadOnlyList<MagazaToplami> Magazalar);

public record ButceSatiri(Kategori Kategori, decimal AylikSinir);

public class FisIstegi
{
    [Required(ErrorMessage = "Mağaza adı gerekli."), StringLength(100, ErrorMessage = "Mağaza adı en fazla 100 karakter olabilir.")]
    public string Magaza { get; set; } = "";
    public DateOnly Tarih { get; set; }
    [Range(0.01, 9_999_999.99, ErrorMessage = "Toplam 0,01 TL ile 9.999.999,99 TL arasında olmalı.")]
    public decimal Toplam { get; set; }
    public Kategori Kategori { get; set; }
    [Required(ErrorMessage = "Ürün listesi gerekli."), MaxLength(200, ErrorMessage = "Bir fişte en fazla 200 ürün olabilir.")]
    public List<KalemIstegi> Kalemler { get; set; } = [];
}

public class KalemIstegi
{
    [Required(ErrorMessage = "Ürün adı gerekli."), StringLength(120, ErrorMessage = "Ürün adı en fazla 120 karakter olabilir.")]
    public string Ad { get; set; } = "";
    [Range(-9_999_999.99, 9_999_999.99, ErrorMessage = "Ürün tutarı çok büyük.")]
    public decimal Tutar { get; set; }
}

public class ButceIstegi
{
    [Range(1, 9_999_999.99, ErrorMessage = "Sınır en az 1 TL olmalı.")]
    public decimal AylikSinir { get; set; }
}
