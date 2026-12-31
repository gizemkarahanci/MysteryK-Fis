namespace MysteryFis.Api;

public enum Kategori { Market, Yemek, Giyim, Ulasim, Saglik, Ev, Eglence, Diger }

public class Fis
{
    public int Id { get; set; }
    public required string Magaza { get; set; }
    public DateOnly Tarih { get; set; }
    public decimal Toplam { get; set; }
    public Kategori Kategori { get; set; }
    public List<Kalem> Kalemler { get; set; } = [];
}

public class Kalem
{
    public int Id { get; set; }
    public int FisId { get; set; }
    public int Sira { get; set; }
    public required string Ad { get; set; }
    /// <summary>İndirim satırları eksi olabilir.</summary>
    public decimal Tutar { get; set; }
}

public class Butce
{
    public Kategori Kategori { get; set; }
    public decimal AylikSinir { get; set; }
}
