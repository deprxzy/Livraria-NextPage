using System.ComponentModel.DataAnnotations;

namespace LivrariaPIM.DTOs
{
    public class AtualizarStatusPedidoDTO
    {
        [Required]
        public string Status { get; set; } = string.Empty;
    }
}