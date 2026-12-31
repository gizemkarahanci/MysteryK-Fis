using System.Text.Json;
using System.Text.Json.Serialization;
using Microsoft.EntityFrameworkCore;

namespace MysteryFis.Api.Veri;

/// <summary>Boş veritabanını ornek-veri/fisler.json içindeki uydurma kayıtlarla doldurur.</summary>
public static class OrnekVeri
{
    private record Dosya(List<ButceSatiri> Butceler, List<Satir> Fisler);
    // GunOnce: fişin, verinin yüklendiği günden kaç gün önceye ait olduğu.
    private record Satir(string Magaza, int GunOnce, decimal Toplam, Kategori Kategori, List<KalemSatiri> Kalemler);

    private static readonly JsonSerializerOptions Ayar = new(JsonSerializerDefaults.Web) { Converters = { new JsonStringEnumConverter() } };

    public static async Task YukleAsync(FisDbContext db, TimeProvider saat, string dosya)
    {
        // Bütün fişlerini silen kişiye örnekler geri gelmesin diye bütçelere de bakılır.
        if (await db.Fisler.AnyAsync() || await db.Butceler.AnyAsync()) return;
        var veri = JsonSerializer.Deserialize<Dosya>(await File.ReadAllTextAsync(dosya), Ayar)!;
        var bugun = Takvim.Bugun(saat);
        db.Butceler.AddRange(veri.Butceler.Select(b => new Butce { Kategori = b.Kategori, AylikSinir = b.AylikSinir }));
        db.Fisler.AddRange(veri.Fisler.Select(f => new Fis
        {
            Magaza = f.Magaza, Tarih = bugun.AddDays(-f.GunOnce), Toplam = f.Toplam, Kategori = f.Kategori,
            Kalemler = [.. f.Kalemler.Select((k, i) => new Kalem { Sira = i, Ad = k.Ad, Tutar = k.Tutar })]
        }));
        await db.SaveChangesAsync();
    }
}
