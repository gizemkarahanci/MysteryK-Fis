using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace MysteryFis.Api.Veri.Migrations
{
    /// <inheritdoc />
    public partial class IlkKurulum : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "Butceler",
                columns: table => new
                {
                    Kategori = table.Column<string>(type: "nvarchar(20)", maxLength: 20, nullable: false),
                    AylikSinir = table.Column<decimal>(type: "decimal(12,2)", precision: 12, scale: 2, nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Butceler", x => x.Kategori);
                });

            migrationBuilder.CreateTable(
                name: "Fisler",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    Magaza = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: false),
                    Tarih = table.Column<DateOnly>(type: "date", nullable: false),
                    Toplam = table.Column<decimal>(type: "decimal(12,2)", precision: 12, scale: 2, nullable: false),
                    Kategori = table.Column<string>(type: "nvarchar(20)", maxLength: 20, nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Fisler", x => x.Id);
                });

            migrationBuilder.CreateTable(
                name: "Kalemler",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    FisId = table.Column<int>(type: "int", nullable: false),
                    Sira = table.Column<int>(type: "int", nullable: false),
                    Ad = table.Column<string>(type: "nvarchar(120)", maxLength: 120, nullable: false),
                    Tutar = table.Column<decimal>(type: "decimal(12,2)", precision: 12, scale: 2, nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Kalemler", x => x.Id);
                    table.ForeignKey(
                        name: "FK_Kalemler_Fisler_FisId",
                        column: x => x.FisId,
                        principalTable: "Fisler",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "IX_Fisler_Tarih_Kategori",
                table: "Fisler",
                columns: new[] { "Tarih", "Kategori" });

            migrationBuilder.CreateIndex(
                name: "IX_Kalemler_FisId",
                table: "Kalemler",
                column: "FisId");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "Butceler");

            migrationBuilder.DropTable(
                name: "Kalemler");

            migrationBuilder.DropTable(
                name: "Fisler");
        }
    }
}
