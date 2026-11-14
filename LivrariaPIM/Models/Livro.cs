using System.ComponentModel.DataAnnotations.Schema;

namespace LivrariaPIM.Models
{
    [Table("Livro")]
    public class Livro
    {
        public int Id { get; set; }

        public string Titulo { get; set; }

        public string Autor { get; set; }

        public decimal Preco { get; set; }

        public int Estoque { get; set; }

        public int GeneroId { get; set; }

        public Genero? Genero { get; set; }

        public string? Descricao { get; set; }

        public string? ImagemUrl { get; set; }

        // Informações adicionais do livro

        public string? Editora { get; set; }

        public int? NumeroPaginas { get; set; }

        public string? Idioma { get; set; }

        public string? Formato { get; set; }

        public int? AnoPublicacao { get; set; }

    }
}