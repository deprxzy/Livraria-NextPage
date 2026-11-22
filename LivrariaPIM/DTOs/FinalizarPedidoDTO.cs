
using System.Collections.Generic;

namespace LivrariaPIM.DTOs
{
    public class FinalizarPedidoDTO
    {
        public List<ItemCompraDTO> Itens { get; set; } = new();

        public string TipoEntrega { get; set; } = "padrao";
        public string? Origem { get; set; }
        public CheckoutPedidoDTO? Checkout { get; set; }
    }

    public class ItemCompraDTO
    {
        public int LivroId { get; set; }
        public int Quantidade { get; set; }
    }
}
