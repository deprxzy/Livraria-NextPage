
using System.ComponentModel.DataAnnotations;

namespace LivrariaPIM.DTOs
{
    public class SalvarAvaliacaoDTO
    {
        [Range(1, 5, ErrorMessage = "A nota deve ser entre 1 e 5.")]
        public int Nota { get; set; }

        [MaxLength(1000)]
        public string? Comentario { get; set; }
    }

    public class CriarAvaliacaoDTO : SalvarAvaliacaoDTO
    {
        [Range(1, int.MaxValue)]
        public int LivroId { get; set; }
    }
}
