using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace LivrariaPIM.Migrations
{
    /// <inheritdoc />
    public partial class CheckoutEntregaPagamento : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "DadosCheckoutJson",
                table: "Pedido",
                type: "nvarchar(max)",
                nullable: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "DadosCheckoutJson",
                table: "Pedido");
        }
    }
}
