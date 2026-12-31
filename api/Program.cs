using System.Text.Json.Serialization;
using Microsoft.EntityFrameworkCore;
using MysteryFis.Api;
using MysteryFis.Api.Veri;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddDbContext<FisDbContext>(o => o.UseSqlServer(
    builder.Configuration.GetConnectionString("Fis")
        ?? throw new InvalidOperationException("ConnectionStrings__Fis tanımlı değil. README'deki adımlara bak."),
    sql => sql.EnableRetryOnFailure()));
builder.Services.AddSingleton(TimeProvider.System);
builder.Services.ConfigureHttpJsonOptions(o => o.SerializerOptions.Converters.Add(new JsonStringEnumConverter(allowIntegerValues: false)));
builder.Services.AddValidation();
builder.Services.AddProblemDetails();

var app = builder.Build();
app.UseExceptionHandler();
app.UseStatusCodePages();
app.UseDefaultFiles(); // Docker sürümünde arayüz de buradan sunulur
app.UseStaticFiles();
app.MapFisUclari();

if (!app.Environment.IsEnvironment("Test"))
{
    await using var kapsam = app.Services.CreateAsyncScope();
    var db = kapsam.ServiceProvider.GetRequiredService<FisDbContext>();
    await db.Database.MigrateAsync();
    await OrnekVeri.YukleAsync(db, TimeProvider.System, Path.Combine(AppContext.BaseDirectory, "ornek-veri", "fisler.json"));
}

app.Run();

public partial class Program;
