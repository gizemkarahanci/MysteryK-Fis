using System.Globalization;

namespace MysteryFis.Api;

/// <summary>Bugünün tarihi Türkiye saatine göre bulunur (UTC+3, yaz saati uygulaması yok).</summary>
public static class Takvim
{
    public static DateOnly Bugun(TimeProvider saat) => DateOnly.FromDateTime(saat.GetUtcNow().UtcDateTime.AddHours(3));

    public static DateOnly AyBasi(DateOnly gun) => new(gun.Year, gun.Month, 1);

    /// <summary>"2026-12" biçimindeki ayın ilk günü; geçersizse null.</summary>
    public static DateOnly? AyOku(string ay) =>
        DateOnly.TryParseExact(ay, "yyyy-MM", CultureInfo.InvariantCulture, DateTimeStyles.None, out var gun) && gun.Year is >= 2000 and <= 2100 ? gun : null;

    public static string AyYaz(DateOnly gun) => gun.ToString("yyyy-MM", CultureInfo.InvariantCulture);
}
