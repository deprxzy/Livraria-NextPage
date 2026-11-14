
using LivrariaPIM.Data;
using LivrariaPIM.DTOs;
using LivrariaPIM.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System.Security.Claims;

namespace LivrariaPIM.Controllers
{
    [ApiController]
    [Authorize(Roles = "Cliente")]
    [Route("api/[controller]")]
    public class AvaliacaoController : ControllerBase
    {
        private readonly AppDbContext _context;

        public AvaliacaoController(AppDbContext context)
        {
            _context = context;
        }

        private int? ObterClienteId()
        {
            var idToken = User.FindFirstValue(
                ClaimTypes.NameIdentifier);

            return int.TryParse(idToken, out int id)
                ? id
                : null;
        }

        private async Task<bool> PossuiLivroEntregue(
            int clienteId, int livroId)
        {
            return await _context.Pedidos
                .AsNoTracking()
                .AnyAsync(p =>
                    p.ClienteId == clienteId &&
                    p.Status == "Entregue" &&
                    p.Itens!.Any(i => i.LivroId == livroId));
        }

        // GET api/Avaliacao/minhas
        [HttpGet("minhas")]
        public async Task<IActionResult> Minhas()
        {
            var clienteId = ObterClienteId();

            if (clienteId == null)
                return Unauthorized();

            var avaliacoes = await _context.Avaliacoes
                .AsNoTracking()
                .Where(a => a.ClienteId == clienteId.Value)
                .OrderByDescending(a => a.DataAvaliacao)
                .Select(a => new
                {
                    a.Id,
                    a.LivroId,
                    Titulo = a.Livro!.Titulo,
                    a.Nota,
                    a.Comentario,
                    a.DataAvaliacao
                })
                .ToListAsync();

            return Ok(avaliacoes);
        }

        // POST api/Avaliacao
        [HttpPost]
        public async Task<IActionResult> Criar(
            [FromBody] CriarAvaliacaoDTO dados)
        {
            var clienteId = ObterClienteId();

            if (clienteId == null)
                return Unauthorized();

            if (!await PossuiLivroEntregue(
                clienteId.Value, dados.LivroId))
            {
                return BadRequest(new
                {
                    mensagem = "Você só pode avaliar livros de pedidos entregues."
                });
            }

            var jaExiste = await _context.Avaliacoes
                .AnyAsync(a =>
                    a.ClienteId == clienteId.Value &&
                    a.LivroId == dados.LivroId);

            if (jaExiste)
                return Conflict(new
                {
                    mensagem = "Você já avaliou este livro. Utilize a edição."
                });

            var avaliacao = new Avaliacao
            {
                ClienteId = clienteId.Value,
                LivroId = dados.LivroId,
                Nota = dados.Nota,
                Comentario = dados.Comentario?.Trim(),
                DataAvaliacao = DateTime.Now
            };

            _context.Avaliacoes.Add(avaliacao);
            await _context.SaveChangesAsync();

            return Ok(new
            {
                mensagem = "Avaliação registrada com sucesso.",
                avaliacao.Id,
                avaliacao.LivroId,
                avaliacao.Nota,
                avaliacao.Comentario
            });
        }

        // PUT api/Avaliacao/{id}
        [HttpPut("{id:int}")]
        public async Task<IActionResult> Editar(
            int id,
            [FromBody] SalvarAvaliacaoDTO dados)
        {
            var clienteId = ObterClienteId();

            if (clienteId == null)
                return Unauthorized();

            var avaliacao = await _context.Avaliacoes
                .FirstOrDefaultAsync(a =>
                    a.Id == id &&
                    a.ClienteId == clienteId.Value);

            if (avaliacao == null)
                return NotFound(new
                {
                    mensagem = "Avaliação não encontrada."
                });

            if (!await PossuiLivroEntregue(
                clienteId.Value, avaliacao.LivroId))
            {
                return BadRequest(new
                {
                    mensagem = "O livro não possui um pedido entregue válido."
                });
            }

            avaliacao.Nota = dados.Nota;
            avaliacao.Comentario = dados.Comentario?.Trim();
            avaliacao.DataAvaliacao = DateTime.Now;

            await _context.SaveChangesAsync();

            return Ok(new
            {
                mensagem = "Avaliação atualizada com sucesso.",
                avaliacao.Id,
                avaliacao.LivroId,
                avaliacao.Nota,
                avaliacao.Comentario
            });
        }
    }
}
