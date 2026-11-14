using System;

namespace LivrariaPIM.Models
{
    public class Chamado
    {
        public int Id { get; set; }

        public int ClienteId { get; set; }

        public string Titulo { get; set; } = string.Empty;

        public string Categoria { get; set; } = string.Empty;

        public string Prioridade { get; set; } = "media";

        public string Mensagem { get; set; } = string.Empty;

        public string? Resposta { get; set; }

        public string Status { get; set; } = "aberto";

        public DateTime DataAbertura { get; set; } = DateTime.Now;

        public DateTime? DataResposta { get; set; }

        // Relacionamento com o cliente que abriu o chamado
        public Cliente? Cliente { get; set; }
    }
}