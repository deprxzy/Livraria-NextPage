
using System;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace LivrariaPIM.Models
{
    [Table("Avaliacao")]
    public class Avaliacao
    {
        public int Id { get; set; }

        public int ClienteId { get; set; }
        public Cliente? Cliente { get; set; }

        public int LivroId { get; set; }
        public Livro? Livro { get; set; }

        [Range(1, 5)]
        public int Nota { get; set; }

        [MaxLength(1000)]
        public string? Comentario { get; set; }

        public DateTime DataAvaliacao { get; set; } = DateTime.Now;
    }
}
