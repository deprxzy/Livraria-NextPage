using LivrariaPIM.Data;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using LivrariaPIM.Models;
using System.Security.Claims;

namespace LivrariaPIM.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    [Authorize]
    public class ChamadoController : ControllerBase
    {
        private readonly AppDbContext _context;

        public ChamadoController(AppDbContext context)
        {
            _context = context;
        }

        // GET: api/Chamado
        // Somente funcionários podem consultar todos os chamados.
        [HttpGet]
        [Authorize(Roles = "Funcionario")]
        public async Task<IActionResult> ListarChamados()
        {
            var chamados = await _context.Chamados
                .AsNoTracking()
                .Include(c => c.Cliente)
                .OrderByDescending(c => c.DataAbertura)
                .Select(c => new
                {
                    c.Id,
                    c.Titulo,
                    c.Categoria,
                    c.Prioridade,
                    c.Mensagem,
                    c.Resposta,
                    c.Status,
                    c.DataAbertura,
                    c.DataResposta,
                    Cliente = new
                    {
                        c.Cliente!.Id,
                        c.Cliente.Nome,
                        c.Cliente.Email
                    }
                })
                .ToListAsync();

            return Ok(chamados);
        }

        // POST: api/Chamado
        // Permite que clientes autenticados abram chamados.
        [HttpPost]
        [Authorize(Roles = "Cliente")]
        public async Task<IActionResult> CriarChamado(
            [FromBody] CriarChamadoDto dados)
        {
            var idToken = User.FindFirstValue(ClaimTypes.NameIdentifier);

            if (!int.TryParse(idToken, out int clienteId))
            {
                return Unauthorized(new
                {
                    mensagem = "Não foi possível identificar o cliente."
                });
            }

            var cliente = await _context.Clientes.FindAsync(clienteId);

            if (cliente == null || !cliente.Ativo)
            {
                return StatusCode(403, new
                {
                    mensagem = "Cliente inexistente ou desativado."
                });
            }

            if (string.IsNullOrWhiteSpace(dados.Titulo) ||
                string.IsNullOrWhiteSpace(dados.Categoria) ||
                string.IsNullOrWhiteSpace(dados.Mensagem))
            {
                return BadRequest(new
                {
                    mensagem = "Título, categoria e mensagem são obrigatórios."
                });
            }

            var chamado = new Chamado
            {
                ClienteId = clienteId,
                Titulo = dados.Titulo.Trim(),
                Categoria = dados.Categoria.Trim(),
                Mensagem = dados.Mensagem.Trim(),
                Prioridade = "media",
                Status = "aberto",
                DataAbertura = DateTime.Now
            };

            _context.Chamados.Add(chamado);
            await _context.SaveChangesAsync();

            return StatusCode(201, new
            {
                mensagem = "Chamado aberto com sucesso!",
                chamado.Id,
                chamado.Titulo,
                chamado.Status,
                chamado.DataAbertura
            });
        }

        // PATCH: api/Chamado/1/responder
        // Permite que o administrador responda e atualize um chamado.
        [HttpPatch("{id}/responder")]
        [Authorize(Roles = "Funcionario")]
        public async Task<IActionResult> ResponderChamado(
            int id,
            [FromBody] ResponderChamadoDto dados)
        {
            var chamado = await _context.Chamados.FindAsync(id);

            if (chamado == null)
            {
                return NotFound(new
                {
                    mensagem = "Chamado não encontrado."
                });
            }

            var statusPermitidos = new[]
            {
        "aberto",
        "andamento",
        "resolvido"
    };

            var novoStatus = dados.Status?.Trim().ToLowerInvariant();

            if (string.IsNullOrWhiteSpace(novoStatus) ||
                !statusPermitidos.Contains(novoStatus))
            {
                return BadRequest(new
                {
                    mensagem = "Status inválido. Use aberto, andamento ou resolvido."
                });
            }

            chamado.Status = novoStatus;

            if (!string.IsNullOrWhiteSpace(dados.Resposta))
            {
                chamado.Resposta = dados.Resposta.Trim();
                chamado.DataResposta = DateTime.Now;
            }

            await _context.SaveChangesAsync();

            return Ok(new
            {
                mensagem = "Chamado atualizado com sucesso!",
                chamado.Id,
                chamado.Status,
                chamado.Resposta,
                chamado.DataResposta
            });
        }

        // GET: api/Chamado/meus
        // Retorna apenas os chamados do cliente autenticado.
        [HttpGet("meus")]
        [Authorize(Roles = "Cliente")]
        public async Task<IActionResult> MeusChamados()
        {
            var idToken = User.FindFirstValue(ClaimTypes.NameIdentifier);

            if (!int.TryParse(idToken, out int clienteId))
            {
                return Unauthorized(new
                {
                    mensagem = "Não foi possível identificar o cliente."
                });
            }

            var cliente = await _context.Clientes.FindAsync(clienteId);

            if (cliente == null || !cliente.Ativo)
            {
                return StatusCode(403, new
                {
                    mensagem = "Cliente inexistente ou desativado."
                });
            }

            var chamados = await _context.Chamados
                .AsNoTracking()
                .Where(c => c.ClienteId == clienteId)
                .OrderByDescending(c => c.DataAbertura)
                .Select(c => new
                {
                    c.Id,
                    c.Titulo,
                    c.Categoria,
                    c.Prioridade,
                    c.Mensagem,
                    c.Resposta,
                    c.Status,
                    c.DataAbertura,
                    c.DataResposta
                })
                .ToListAsync();

            return Ok(chamados);
        }

        public class ResponderChamadoDto
        {
            public string Status { get; set; } = string.Empty;

            public string? Resposta { get; set; }
        }

        public class CriarChamadoDto
        {
            public string Titulo { get; set; } = string.Empty;
            public string Categoria { get; set; } = string.Empty;
            public string Mensagem { get; set; } = string.Empty;
        }
    }
}