using Microsoft.EntityFrameworkCore;
using MysteryFis.Api.Veri;

namespace MysteryFis.Api;

public static class FisUclari
{
    private const int SayfaBoyutu = 12;

    public static void MapFisUclari(this IEndpointRouteBuilder app)
    {
        var api = app.MapGroup("/api");
        api.MapGet("/ozet", OzetAsync);
        api.MapGet("/fisler", ListeleAsync);
        api.MapPost("/fisler", EkleAsync);
        api.MapGet("/fisler/{id:int}", DetayAsync);
        api.MapPut("/fisler/{id:int}", DegistirAsync);
        api.MapDelete("/fisler/{id:int}", SilAsync);
        api.MapGet("/butceler", async (FisDbContext db, CancellationToken iptal) =>
            (await db.Butceler.Select(b => new ButceSatiri(b.Kategori, b.AylikSinir)).ToListAsync(iptal)).OrderBy(b => b.Kategori));
        api.MapPut("/butceler/{kategori}", ButceYazAsync);
        api.MapDelete("/butceler/{kategori}", async (Kategori kategori, FisDbContext db, CancellationToken iptal) =>
        {
            await db.Butceler.Where(b => b.Kategori == kategori).ExecuteDeleteAsync(iptal);
            return Results.NoContent();
        });
    }

    private static async Task<IResult> OzetAsync(FisDbContext db, TimeProvider saat, CancellationToken iptal, string? ay = null)
    {
        var bugun = Takvim.Bugun(saat);
        if ((ay is null ? Takvim.AyBasi(bugun) : Takvim.AyOku(ay)) is not { } bas) return AyBozuk();
        var son = bas.AddMonths(1);
        var oncekiBas = bas.AddMonths(-1);
        // 31 Mart'ta Şubat'ın tamamı alınır: önceki ay o güne kadar bitmişse gün sınırı yoktur.
        int? gun = bas == Takvim.AyBasi(bugun) && oncekiBas.AddDays(bugun.Day) < bas ? bugun.Day : null;
        var oncekiSon = gun is { } g ? oncekiBas.AddDays(g) : bas;

        Task<Dictionary<Kategori, decimal>> Topla(DateOnly a, DateOnly b) => db.Fisler.Where(f => f.Tarih >= a && f.Tarih < b)
            .GroupBy(f => f.Kategori).Select(x => new { x.Key, Tutar = x.Sum(f => f.Toplam) }).ToDictionaryAsync(x => x.Key, x => x.Tutar, iptal);

        var buAy = await Topla(bas, son);
        var onceki = await Topla(oncekiBas, oncekiSon);
        var sinirlar = await db.Butceler.ToDictionaryAsync(b => b.Kategori, b => b.AylikSinir, iptal);
        var adet = await db.Fisler.CountAsync(f => f.Tarih >= bas && f.Tarih < son, iptal);
        var ilkAy = bas.AddMonths(-5);
        var aylar = await db.Fisler.Where(f => f.Tarih >= ilkAy && f.Tarih < son).GroupBy(f => new { f.Tarih.Year, f.Tarih.Month })
            .Select(x => new { x.Key.Year, x.Key.Month, Tutar = x.Sum(f => f.Toplam) }).ToListAsync(iptal);
        var magazalar = await db.Fisler.Where(f => f.Tarih >= bas && f.Tarih < son).GroupBy(f => f.Magaza)
            .Select(x => new { x.Key, Tutar = x.Sum(f => f.Toplam), Adet = x.Count() })
            .OrderByDescending(x => x.Tutar).ThenBy(x => x.Key).Take(5).ToListAsync(iptal);

        // Harcama olmasa da sınırı olan kategori listede kalır.
        var kategoriler = buAy.Keys.Union(sinirlar.Keys)
            .Select(k => new KategoriToplami(k, buAy.GetValueOrDefault(k), onceki.GetValueOrDefault(k), sinirlar.TryGetValue(k, out var s) ? s : null))
            .OrderByDescending(k => k.Toplam).ThenBy(k => k.Kategori).ToList();
        return Results.Ok(new Ozet(Takvim.AyYaz(bas), buAy.Values.Sum(), adet, onceki.Values.Sum(), gun, kategoriler,
            [.. Enumerable.Range(0, 6).Select(ilkAy.AddMonths).Select(a => new AyToplami(Takvim.AyYaz(a), aylar.FirstOrDefault(x => x.Year == a.Year && x.Month == a.Month)?.Tutar ?? 0))],
            [.. magazalar.Select(m => new MagazaToplami(m.Key, m.Tutar, m.Adet))]));
    }

    private static async Task<IResult> ListeleAsync(FisDbContext db, CancellationToken iptal, string? ara = null, Kategori? kategori = null, string? ay = null, int sayfa = 1)
    {
        var sorgu = db.Fisler.AsNoTracking();
        if (!string.IsNullOrWhiteSpace(ara))
        {
            var a = ara.Trim();
            sorgu = sorgu.Where(f => f.Magaza.Contains(a) || f.Kalemler.Any(k => k.Ad.Contains(a)));
        }
        if (kategori is not null) sorgu = sorgu.Where(f => f.Kategori == kategori);
        if (!string.IsNullOrWhiteSpace(ay))
        {
            if (Takvim.AyOku(ay) is not { } bas) return AyBozuk();
            var son = bas.AddMonths(1);
            sorgu = sorgu.Where(f => f.Tarih >= bas && f.Tarih < son);
        }
        var toplam = await sorgu.CountAsync(iptal);
        var tutar = await sorgu.SumAsync(f => f.Toplam, iptal);
        sayfa = Math.Clamp(sayfa, 1, Math.Max(1, (toplam + SayfaBoyutu - 1) / SayfaBoyutu));
        var kayitlar = await sorgu.OrderByDescending(f => f.Tarih).ThenByDescending(f => f.Id).Skip((sayfa - 1) * SayfaBoyutu).Take(SayfaBoyutu)
            .Select(f => new FisSatiri(f.Id, f.Magaza, f.Tarih, f.Toplam, f.Kategori, f.Kalemler.Count)).ToListAsync(iptal);
        return Results.Ok(new FisSayfasi(kayitlar, toplam, tutar, sayfa, SayfaBoyutu));
    }

    private static Task<Fis?> BulAsync(FisDbContext db, int id, CancellationToken iptal) =>
        db.Fisler.Include(f => f.Kalemler).FirstOrDefaultAsync(f => f.Id == id, iptal);

    private static FisDetayi Detay(Fis f) => new(f.Id, f.Magaza, f.Tarih, f.Toplam, f.Kategori,
        [.. f.Kalemler.OrderBy(k => k.Sira).Select(k => new KalemSatiri(k.Ad, k.Tutar))]);

    private static async Task<IResult> DetayAsync(int id, FisDbContext db, CancellationToken iptal) =>
        await BulAsync(db, id, iptal) is { } f ? Results.Ok(Detay(f)) : Bulunamadi();

    /// <param name="yineDe">Aynı mağaza, tarih ve toplamla kayıtlı fiş olsa da ekler.</param>
    private static async Task<IResult> EkleAsync(FisIstegi istek, FisDbContext db, TimeProvider saat, CancellationToken iptal, bool yineDe = false)
    {
        if (TarihHatasi(istek, saat) is { } hata) return hata;
        var fis = new Fis { Magaza = "" };
        Doldur(fis, istek);
        if (!yineDe && await db.Fisler.Where(f => f.Magaza == fis.Magaza && f.Tarih == fis.Tarih && f.Toplam == fis.Toplam).Select(f => (int?)f.Id).FirstOrDefaultAsync(iptal) is { } ayni)
            return Results.Problem("Bu fiş daha önce eklenmiş görünüyor: mağaza, tarih ve toplam aynı.", statusCode: StatusCodes.Status409Conflict,
                extensions: new Dictionary<string, object?> { ["ayniFisId"] = ayni });
        db.Fisler.Add(fis);
        await db.SaveChangesAsync(iptal);
        return Results.Created($"/api/fisler/{fis.Id}", Detay(fis));
    }

    private static async Task<IResult> DegistirAsync(int id, FisIstegi istek, FisDbContext db, TimeProvider saat, CancellationToken iptal)
    {
        if (TarihHatasi(istek, saat) is { } hata) return hata;
        if (await BulAsync(db, id, iptal) is not { } fis) return Bulunamadi();
        Doldur(fis, istek);
        await db.SaveChangesAsync(iptal);
        return Results.Ok(Detay(fis));
    }

    private static async Task<IResult> SilAsync(int id, FisDbContext db, CancellationToken iptal) =>
        await db.Fisler.Where(f => f.Id == id).ExecuteDeleteAsync(iptal) == 0 ? Bulunamadi() : Results.NoContent();

    private static async Task<IResult> ButceYazAsync(Kategori kategori, ButceIstegi istek, FisDbContext db, CancellationToken iptal)
    {
        if (!Enum.IsDefined(kategori)) return Results.Problem("Böyle bir kategori yok.", statusCode: StatusCodes.Status400BadRequest);
        var butce = await db.Butceler.FindAsync([kategori], iptal);
        if (butce is null) db.Butceler.Add(butce = new Butce { Kategori = kategori });
        butce.AylikSinir = Kurus(istek.AylikSinir);
        await db.SaveChangesAsync(iptal);
        return Results.Ok(new ButceSatiri(kategori, butce.AylikSinir));
    }

    private static void Doldur(Fis fis, FisIstegi istek)
    {
        fis.Magaza = istek.Magaza.Trim();
        fis.Tarih = istek.Tarih;
        fis.Toplam = Kurus(istek.Toplam);
        fis.Kategori = istek.Kategori;
        fis.Kalemler.Clear();
        fis.Kalemler.AddRange(istek.Kalemler.Select((k, i) => new Kalem { Sira = i, Ad = k.Ad.Trim(), Tutar = Kurus(k.Tutar) }));
    }

    private static decimal Kurus(decimal tutar) => decimal.Round(tutar, 2, MidpointRounding.AwayFromZero);

    private static IResult? TarihHatasi(FisIstegi istek, TimeProvider saat) =>
        istek.Tarih > Takvim.Bugun(saat) ? Hatali("Tarih", "Fişin tarihi gelecekte olamaz.")
        : istek.Tarih.Year < 2000 ? Hatali("Tarih", "Fişin tarihini kontrol et.") : null;

    private static IResult Hatali(string alan, string mesaj) => Results.ValidationProblem(new Dictionary<string, string[]> { [alan] = [mesaj] });
    private static IResult AyBozuk() => Hatali("ay", "Ay 2026-12 biçiminde olmalı.");
    private static IResult Bulunamadi() => Results.Problem("Bu fiş bulunamadı. Silinmiş olabilir.", statusCode: StatusCodes.Status404NotFound);
}
