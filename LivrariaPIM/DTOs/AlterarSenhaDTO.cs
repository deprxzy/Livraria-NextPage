using System.ComponentModel.DataAnnotations;

namespace LivrariaPIM.DTOs
{
    public class AlterarSenhaDTO
    {
        [Required]
        public string SenhaAtual { get; set; } = string.Empty;

        [Required]
        [MinLength(8)]
        public string SenhaNova { get; set; } = string.Empty;
    }
}