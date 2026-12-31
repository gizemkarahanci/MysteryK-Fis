using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;
using Microsoft.EntityFrameworkCore;
using MysteryFis.Api.Veri;
using Testcontainers.MsSql;

namespace MysteryFis.Api.Tests;

/// <summary>Testler gerçek SQL Server'da çalışır: para toplama ve Türkçe arama başka veritabanında farklı davranır. Docker gerekir.</summary>
public sealed class SqlSunucu : IAsyncLifetime
{
    public MsSqlContainer Kap { get; } = new MsSqlBuilder("mcr.microsoft.com/mssql/server:2022-latest").Build();
    public Task InitializeAsync() => Kap.StartAsync();
    public Task DisposeAsync() => Kap.DisposeAsync().AsTask();
}

public sealed class FisApiTestleri(SqlSunucu sunucu) : IClassFixture<SqlSunucu>, IAsyncLifetime
{
    // 10 Mart 2026 22:30 UTC, Türkiye'de 11 Mart 01:30: gün sınırı hataları burada ortaya çıkar.
    private sealed class SabitSaat : TimeProvider
    {
        public DateTimeOffset Simdi = new(2026, 3, 10, 22, 30, 0, TimeSpan.Zero);
        public override DateTimeOffset GetUtcNow() => Simdi;
    }

    private readonly SabitSaat _saat = new();
    private WebApplicationFactory<Program> _uygulama = null!;
    private HttpClient _istemci = null!;

    public async Task InitializeAsync()
    {
        var baglanti = sunucu.Kap.GetConnectionString().Replace("Database=master", $"Database=T{Guid.NewGuid():N}");
        _uygulama = new WebApplicationFactory<Program>().WithWebHostBuilder(b =>
        {
            b.UseEnvironment("Test");
            b.UseSetting("ConnectionStrings:Fis", baglanti);
            b.ConfigureServices(s => { s.RemoveAll<TimeProvider>(); s.AddSingleton<TimeProvider>(_saat); });
        });
        _istemci = _uygulama.CreateClient();
        await using var kapsam = _uygulama.Services.CreateAsyncScope();
        await kapsam.ServiceProvider.GetRequiredService<FisDbContext>().Database.MigrateAsync();
    }

    public Task DisposeAsync() => _uygulama.DisposeAsync().AsTask();

    private static object Govde(string magaza = "Köşe Market", string tarih = "2026-03-05", decimal toplam = 100, string kategori = "Market", params (string Ad, decimal Tutar)[] kalemler) =>
        new { magaza, tarih, toplam, kategori, kalemler = kalemler.Select(k => new { ad = k.Ad, tutar = k.Tutar }) };

    private async Task<int> Ekle(object govde)
    {
        var yanit = await _istemci.PostAsJsonAsync("/api/fisler", govde);
        Assert.Equal(HttpStatusCode.Created, yanit.StatusCode);
        return (await yanit.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("id").GetInt32();
    }

    private Task<JsonElement> Al(string yol) => _istemci.GetFromJsonAsync<JsonElement>(yol);
    private static decimal Para(JsonElement e, string alan) => e.GetProperty(alan).GetDecimal();

    [Fact]
    public async Task Fis_eklenir_degisir_silinir()
    {
        var id = await Ekle(Govde("  Köşe Market ", toplam: 74.905m, kalemler: [("Süt", 54.90m), ("Ekmek", 25), ("İndirim", -5)]));
        var fis = await Al($"/api/fisler/{id}");
        Assert.Equal("Köşe Market", fis.GetProperty("magaza").GetString());
        Assert.Equal(74.91m, Para(fis, "toplam"));
        Assert.Equal(["Süt", "Ekmek", "İndirim"], fis.GetProperty("kalemler").EnumerateArray().Select(k => k.GetProperty("ad").GetString()));

        var yanit = await _istemci.PutAsJsonAsync($"/api/fisler/{id}", Govde("Nar Fırın", toplam: 25, kategori: "Yemek", kalemler: [("Ekmek", 25)]));
        Assert.Equal(HttpStatusCode.OK, yanit.StatusCode);
        fis = await Al($"/api/fisler/{id}");
        Assert.Equal(("Nar Fırın", "Yemek", 1), (fis.GetProperty("magaza").GetString(), fis.GetProperty("kategori").GetString(), fis.GetProperty("kalemler").GetArrayLength()));

        Assert.Equal(HttpStatusCode.NoContent, (await _istemci.DeleteAsync($"/api/fisler/{id}")).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await _istemci.GetAsync($"/api/fisler/{id}")).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await _istemci.DeleteAsync($"/api/fisler/{id}")).StatusCode);
    }

    [Theory]
    [InlineData("  ", "2026-03-05", 10, "Market", "Süt")]
    [InlineData("Köşe Market", "2026-03-12", 10, "Market", "Süt")] // Türkiye'de bugün 11 Mart
    [InlineData("Köşe Market", "1999-01-01", 10, "Market", "Süt")]
    [InlineData("Köşe Market", "2026-03-05", 0, "Market", "Süt")]
    [InlineData("Köşe Market", "2026-03-05", -10, "Market", "Süt")]
    [InlineData("Köşe Market", "2026-03-05", 10, "Yok", "Süt")]
    [InlineData("Köşe Market", "2026-03-05", 10, "Market", "")]
    public async Task Hatali_fis_kabul_edilmez(string magaza, string tarih, int toplam, string kategori, string urun) =>
        Assert.Equal(HttpStatusCode.BadRequest, (await _istemci.PostAsJsonAsync("/api/fisler", Govde(magaza, tarih, toplam, kategori, (urun, 1)))).StatusCode);

    [Fact]
    public async Task Ayni_fis_ikinci_kez_eklenince_sorulur()
    {
        var id = await Ekle(Govde());
        var yanit = await _istemci.PostAsJsonAsync("/api/fisler", Govde("KÖŞE MARKET"));
        Assert.Equal(HttpStatusCode.Conflict, yanit.StatusCode);
        Assert.Equal(id, (await yanit.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("ayniFisId").GetInt32());
        Assert.Equal(HttpStatusCode.Created, (await _istemci.PostAsJsonAsync("/api/fisler?yineDe=true", Govde())).StatusCode);
    }

    [Fact]
    public async Task Ozet_suren_ayi_gecen_ayin_ayni_gunuyle_karsilastirir()
    {
        await Ekle(Govde(tarih: "2026-03-01", toplam: 100.10m));
        await Ekle(Govde(tarih: "2026-03-11", toplam: 200.20m));
        await Ekle(Govde("Mavi Kafe", "2026-03-11", 50, "Yemek"));
        await Ekle(Govde(tarih: "2026-02-11", toplam: 80));
        await Ekle(Govde(tarih: "2026-02-12", toplam: 999)); // karşılaştırmaya girmez
        await Ekle(Govde(tarih: "2025-10-01", toplam: 7));
        await _istemci.PutAsJsonAsync("/api/butceler/Giyim", new { aylikSinir = 500 });

        var ozet = await Al("/api/ozet");
        Assert.Equal(("2026-03", 3, 11), (ozet.GetProperty("ay").GetString(), ozet.GetProperty("adet").GetInt32(), ozet.GetProperty("karsilastirmaGunu").GetInt32()));
        Assert.Equal((350.30m, 80m), (Para(ozet, "toplam"), Para(ozet, "onceki")));
        Assert.Equal(["Market", "Yemek", "Giyim"], ozet.GetProperty("kategoriler").EnumerateArray().Select(k => k.GetProperty("kategori").GetString()));
        Assert.Equal([7m, 0, 0, 0, 1079, 350.30m], ozet.GetProperty("sonAylar").EnumerateArray().Select(a => Para(a, "toplam")));
        Assert.Equal("Köşe Market", ozet.GetProperty("magazalar")[0].GetProperty("magaza").GetString());

        var subat = await Al("/api/ozet?ay=2026-02");
        Assert.Equal(JsonValueKind.Null, subat.GetProperty("karsilastirmaGunu").ValueKind);
        Assert.Equal(1079m, Para(subat, "toplam"));
        Assert.Equal(HttpStatusCode.BadRequest, (await _istemci.GetAsync("/api/ozet?ay=2026-13")).StatusCode);
    }

    [Fact]
    public async Task Uzun_ayin_sonunda_kisa_ayin_tamami_alinir()
    {
        _saat.Simdi = new(2026, 3, 31, 12, 0, 0, TimeSpan.Zero);
        await Ekle(Govde(tarih: "2026-02-28", toplam: 40));
        await Ekle(Govde(tarih: "2026-03-01", toplam: 60));
        var ozet = await Al("/api/ozet");
        Assert.Equal((60m, 40m), (Para(ozet, "toplam"), Para(ozet, "onceki")));
        // "Şubat'ın ilk 31 günü" diye bir şey yok: ayın tamamı alındıysa gün bildirilmez.
        Assert.Equal(JsonValueKind.Null, ozet.GetProperty("karsilastirmaGunu").ValueKind);
    }

    [Fact]
    public async Task Liste_aranir_filtrelenir_sayfalanir()
    {
        for (var i = 1; i <= 13; i++) await Ekle(Govde(tarih: "2026-02-10", toplam: i));
        await Ekle(Govde("Pamuk Giyim", "2026-03-02", 750, "Giyim", ("Kışlık IŞILTILI atkı", 750)));

        var ilk = await Al("/api/fisler");
        Assert.Equal((14, 12, 841m), (ilk.GetProperty("toplam").GetInt32(), ilk.GetProperty("kayitlar").GetArrayLength(), Para(ilk, "tutar")));
        Assert.Equal(2, (await Al("/api/fisler?sayfa=99")).GetProperty("kayitlar").GetArrayLength());
        Assert.Equal(1, (await Al("/api/fisler?ay=2026-03&kategori=Giyim")).GetProperty("toplam").GetInt32());
        Assert.Equal(1, (await Al("/api/fisler?ara=ışıltılı")).GetProperty("toplam").GetInt32()); // ürün adında, Türkçe I/ı
        Assert.Equal(0, (await Al("/api/fisler?ara=işiltili")).GetProperty("toplam").GetInt32());
        Assert.Equal(0, (await Al("/api/fisler?ara=%25")).GetProperty("toplam").GetInt32());
    }

    [Fact]
    public async Task Butce_yazilir_degisir_silinir()
    {
        await _istemci.PutAsJsonAsync("/api/butceler/Market", new { aylikSinir = 5000 });
        await _istemci.PutAsJsonAsync("/api/butceler/Market", new { aylikSinir = 6000.5 });
        Assert.Equal(6000.5m, Para(Assert.Single((await Al("/api/butceler")).EnumerateArray()), "aylikSinir"));
        Assert.Equal(HttpStatusCode.BadRequest, (await _istemci.PutAsJsonAsync("/api/butceler/Market", new { aylikSinir = 0 })).StatusCode);
        Assert.Equal(HttpStatusCode.BadRequest, (await _istemci.PutAsJsonAsync("/api/butceler/99", new { aylikSinir = 10 })).StatusCode);
        Assert.Equal(HttpStatusCode.NoContent, (await _istemci.DeleteAsync("/api/butceler/Market")).StatusCode);
        Assert.Empty((await Al("/api/butceler")).EnumerateArray());
    }
}
