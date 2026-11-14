using System.ComponentModel.DataAnnotations;

namespace LivrariaPIM.DTOs
{
    public class AtualizarClienteDTO
    {
        [Required]
        public string Nome { get; set; } = string.Empty;

        [Required]
        [EmailAddress]
        public string Email { get; set; } = string.Empty;

        public string Telefone { get; set; } = string.Empty;

        public bool Ativo { get; set; }
    }
}