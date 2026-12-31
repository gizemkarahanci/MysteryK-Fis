using Microsoft.EntityFrameworkCore;

namespace MysteryFis.Api.Veri;

public class FisDbContext(DbContextOptions<FisDbContext> options) : DbContext(options)
{
    public DbSet<Fis> Fisler => Set<Fis>();
    public DbSet<Butce> Butceler => Set<Butce>();

    protected override void ConfigureConventions(ModelConfigurationBuilder b)
    {
        // Kategoriler tabloda okunabilir metin olarak durur.
        b.Properties<Kategori>().HaveConversion<string>().HaveMaxLength(20);
        b.Properties<decimal>().HavePrecision(12, 2);
    }

    protected override void OnModelCreating(ModelBuilder m)
    {
        // Aramada I/ı ve İ/i Türkçe kurallarıyla eşleşir.
        m.UseCollation("Turkish_100_CI_AS");
        m.Entity<Fis>(f =>
        {
            f.ToTable("Fisler");
            f.Property(x => x.Magaza).HasMaxLength(100);
            f.HasIndex(x => new { x.Tarih, x.Kategori });
            f.HasMany(x => x.Kalemler).WithOne().HasForeignKey(k => k.FisId).OnDelete(DeleteBehavior.Cascade);
        });
        m.Entity<Kalem>(k => { k.ToTable("Kalemler"); k.Property(x => x.Ad).HasMaxLength(120); });
        m.Entity<Butce>(b => { b.ToTable("Butceler"); b.HasKey(x => x.Kategori); });
    }
}
