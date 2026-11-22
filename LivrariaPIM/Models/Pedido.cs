
using System.ComponentModel.DataAnnotations.Schema;

namespace LivrariaPIM.Models
{
    [Table("Pedido")]
    public class Pedido
    {
        public int Id { get; set; }

        public DateTime Data { get; set; } = DateTime.Now;

        public string Status { get; set; } = "Pendente";

        public int ClienteId { get; set; }
        public Cliente? Cliente { get; set; }

        public int? FuncionarioId { get; set; }
        public Funcionario? Funcionario { get; set; }

        public List<ItemPedido>? Itens { get; set; }

        // Informações da entrega
        public string TipoEntrega { get; set; } = "padrao";

        public decimal Frete { get; set; } = 0m;

        // Valor final do pedido, incluindo o frete
        public decimal Total { get; set; } = 0m;

        // Apenas entrega e metadados do pagamento simulado; nunca número completo ou CVV.
        public string? DadosCheckoutJson { get; set; }
    }
}
