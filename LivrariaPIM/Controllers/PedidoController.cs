using Microsoft.AspNetCore.Mvc;
using LivrariaPIM.Data;
using LivrariaPIM.Models;
using Microsoft.AspNetCore.Authorization;
using LivrariaPIM.DTOs;
using System.Security.Claims;
using Microsoft.EntityFrameworkCore;

namespace LivrariaPIM.Controllers
{
    [Authorize]
    [ApiController]
    [Route("api/[controller]")]
    public class PedidoController : ControllerBase
    {
        private readonly AppDbContext _context;

        public PedidoController(AppDbContext context)
        {
            _context = context;
        }
        // GET: api/Pedido/meus
        // Retorna somente os pedidos do cliente autenticado
        [HttpGet("meus")]
        [Authorize(Roles = "Cliente")]
        public IActionResult MeusPedidos()
        {
            var idToken = User.FindFirstValue(ClaimTypes.NameIdentifier);

            if (!int.TryParse(idToken, out int clienteId))
            {
                return Unauthorized(new
                {
                    mensagem = "Não foi possível identificar o cliente."
                });
            }

            var pedidos = _context.Pedidos
                .AsNoTracking()
                .Where(p => p.ClienteId == clienteId)
                .OrderByDescending(p => p.Data)
                .Select(p => new
                {
                    p.Id,
                    p.Data,
                    p.Status,
                    p.TipoEntrega,
                    p.Frete,
                    CheckoutJson = p.DadosCheckoutJson,

                    Itens = p.Itens!.Select(i => new
                    {
                        i.LivroId,
                        Titulo = i.Livro!.Titulo,
                        Autor = i.Livro.Autor,
                        Genero = i.Livro.Genero != null
                            ? i.Livro.Genero.Nome
                            : "Sem categoria",
                        i.Quantidade,
                        i.PrecoUnitario,
                        Subtotal = i.Quantidade * i.PrecoUnitario
                    }).ToList(),

                    Total = p.Total
                })
                .ToList();

            return Ok(pedidos.Select(p => new
            {
                p.Id, p.Data, p.Status, p.TipoEntrega, p.Frete, p.Total, p.Itens,
                Checkout = PedidoCheckoutStorage.Read(p.CheckoutJson)
            }));
        }
        // GET TODOS
        [HttpGet]
        [Authorize(Roles = "Funcionario")]
        public IActionResult Get()
        {
            var pedidos = _context.Pedidos
                .Include(p => p.Cliente)
                .Include(p => p.Itens)
                .ThenInclude(i => i.Livro)
                .OrderByDescending(p => p.Data)
                .Select(p => new
                {
                    p.Id,
                    p.Data,
                    p.Status,
                    Cliente = new
                    {
                        p.Cliente!.Id,
                        p.Cliente.Nome,
                        p.Cliente.Email
                    },
                    Itens = p.Itens!.Select(i => new
                    {
                        i.LivroId,
                        Titulo = i.Livro!.Titulo,
                        i.Quantidade,
                        i.PrecoUnitario
                    }),
                    Total = p.Itens!.Sum(i => i.Quantidade * i.PrecoUnitario)
                })
                .ToList();

            return Ok(pedidos);
        }

        [HttpGet("{id}")]
        [Authorize(Roles = "Funcionario")]
        public IActionResult GetById(int id)
        {
            var pedido = _context.Pedidos
                .Where(p => p.Id == id)
                .Select(p => new
                {
                    p.Id,
                    p.Data,
                    p.Status,
                    Cliente = new
                    {
                        p.Cliente!.Id,
                        p.Cliente.Nome,
                        p.Cliente.Email
                    },
                    Itens = p.Itens!.Select(i => new
                    {
                        i.LivroId,
                        Titulo = i.Livro!.Titulo,
                        i.Quantidade,
                        i.PrecoUnitario
                    }),
                    Total = p.Itens!.Sum(i =>
                        i.Quantidade * i.PrecoUnitario)
                })
                .FirstOrDefault();

            if (pedido == null)
            {
                return NotFound(new
                {
                    mensagem = "Pedido não encontrado."
                });
            }

            return Ok(pedido);
        }

        // POST
        [HttpPost]
        [Authorize(Roles = "Funcionario")]
        public IActionResult Post(Pedido pedido)
        {
            var clienteExiste = _context.Clientes.Any(c => c.Id == pedido.ClienteId);
            var funcionarioExiste = !pedido.FuncionarioId.HasValue ||
            _context.Funcionarios.Any(f => f.Id == pedido.FuncionarioId.Value);

            if (!clienteExiste)
                return NotFound(new { mensagem = "Cliente não encontrado." });

            if (!funcionarioExiste)
                return NotFound(new { mensagem = "Funcionário não encontrado." });

            _context.Pedidos.Add(pedido);
            _context.SaveChanges();

            return Ok(pedido);
        }

        // PUT
        [HttpPut("{id}")]
        [Authorize(Roles = "Funcionario")]
        public IActionResult Put(int id, Pedido pedido)
        {
            var pedidoExistente = _context.Pedidos.Find(id);

            if (pedidoExistente == null)
                return NotFound(new { mensagem = "Pedido não encontrado." });

            var clienteExiste = _context.Clientes.Any(c => c.Id == pedido.ClienteId);
            var funcionarioExiste = !pedido.FuncionarioId.HasValue ||
            _context.Funcionarios.Any(f => f.Id == pedido.FuncionarioId.Value);

            if (!clienteExiste)
                return NotFound(new { mensagem = "Cliente não encontrado." });

            if (!funcionarioExiste)
                return NotFound(new { mensagem = "Funcionário não encontrado." });

            pedidoExistente.ClienteId = pedido.ClienteId;
            pedidoExistente.FuncionarioId = pedido.FuncionarioId;

            _context.SaveChanges();

            return Ok(pedidoExistente);
        }

        // DELETE
        [HttpDelete("{id}")]
        [Authorize(Roles = "Funcionario")]
        public IActionResult Delete(int id)
        {
            var possuiItens = _context.ItemPedidos.Any(i => i.PedidoId == id);
            var possuiPagamento = _context.Pagamentos.Any(p => p.PedidoId == id);

            if (possuiItens || possuiPagamento)
            {
                return BadRequest(new
                {
                    mensagem = "Não é possível excluir um pedido com itens ou pagamentos vinculados."
                });
            }
            var pedido = _context.Pedidos.Find(id);

            if (pedido == null)
                return NotFound(new { mensagem = "Pedido não encontrado." });

            _context.Pedidos.Remove(pedido);
            _context.SaveChanges();

            return NoContent();


        }
        [HttpPost("finalizar")]
        [Authorize(Roles = "Cliente")]
        public async Task<IActionResult> Finalizar(FinalizarPedidoDTO dados)
        {
            // Identifica o cliente pelo token JWT
            var idClaim = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;

            if (!int.TryParse(idClaim, out int clienteId))
                return Unauthorized(new { mensagem = "Cliente não identificado." });

            // Consulta o cliente no banco de dados
            var cliente = await _context.Clientes
                .FirstOrDefaultAsync(c => c.Id == clienteId);

            // Verifica se o cliente existe
            if (cliente == null)
            {
                return Unauthorized(new
                {
                    mensagem = "Cliente não encontrado."
                });
            }

            // Impede compras de clientes desativados
            if (!cliente.Ativo)
            {
                return StatusCode(403, new
                {
                    mensagem = "Sua conta está desativada. Não é possível finalizar pedidos."
                });
            }

            if (dados?.Itens == null || dados.Itens.Count == 0)
                return BadRequest(new { mensagem = "O carrinho está vazio." });

            if (dados.Itens.Any(i => i.LivroId <= 0 || i.Quantidade <= 0))
                return BadRequest(new { mensagem = "Existem itens inválidos no pedido." });

            if (dados.Itens.GroupBy(i => i.LivroId).Any(g => g.Count() > 1))
                return BadRequest(new { mensagem = "Existem livros duplicados no pedido." });

            if (string.Equals(dados.Origem, "mobile", StringComparison.OrdinalIgnoreCase) && dados.Checkout == null)
                return BadRequest(new { mensagem = "Preencha os dados de entrega e pagamento antes de confirmar." });
            if (dados.Checkout is { } checkout)
            {
                var error = checkout.ValidateAndNormalize();
                if (error != null) return BadRequest(new { mensagem = error });
            }
            // Transação com isolamento para proteger o estoque
            await using var transacao = await _context.Database
                .BeginTransactionAsync(System.Data.IsolationLevel.Serializable);

            try
            {
                var pedido = new Pedido
                {
                    ClienteId = clienteId,
                    FuncionarioId = null,
                    Data = DateTime.Now,
                    Status = "Pendente",
                    DadosCheckoutJson = dados.Checkout == null ? null : PedidoCheckoutStorage.Write(dados.Checkout),
                    Itens = new List<ItemPedido>()
                };

                decimal total = 0;

                foreach (var item in dados.Itens)
                {
                    var livro = await _context.Livros
                        .FirstOrDefaultAsync(l => l.Id == item.LivroId);

                    if (livro == null)
                        return NotFound(new { mensagem = $"Livro {item.LivroId} não encontrado." });

                    if (livro.Estoque < item.Quantidade)
                        return BadRequest(new
                        {
                            mensagem = $"Estoque insuficiente para o livro '{livro.Titulo}'."
                        });

                    livro.Estoque -= item.Quantidade;

                    pedido.Itens.Add(new ItemPedido
                    {
                        LivroId = livro.Id,
                        Quantidade = item.Quantidade,
                        PrecoUnitario = livro.Preco
                    });

                    total += livro.Preco * item.Quantidade;
                }


                string tipoEntrega = dados.TipoEntrega?.Trim().ToLower() ?? "padrao";

                if (tipoEntrega != "padrao" && tipoEntrega != "expressa")
                {
                    return BadRequest(new
                    {
                        mensagem = "Modalidade de entrega inválida."
                    });
                }


                decimal frete = tipoEntrega == "expressa"
                    ? 24.90m
                    : total < 149m ? 12.90m : 0m;

                total += frete;

                // Armazena as informações da entrega e o valor final
                pedido.TipoEntrega = tipoEntrega;
                pedido.Frete = frete;
                pedido.Total = total;

                // Registra o pedido no SQL Server
                _context.Pedidos.Add(pedido);


                await _context.SaveChangesAsync();
                await transacao.CommitAsync();

                return Ok(new
                {
                    mensagem = "Pedido registrado com sucesso.",
                    pedidoId = pedido.Id,
                    status = pedido.Status,
                    tipoEntrega = tipoEntrega,
                    frete = frete,
                    total = total,
                    checkout = dados.Checkout
                });

            }
            catch (Exception)
            {
                await transacao.RollbackAsync();

                return StatusCode(500, new
                {
                    mensagem = "Não foi possível finalizar o pedido. Tente novamente."
                });
            }

        }
        [HttpPost("{id}/cancelar")]
        [Authorize(Roles = "Cliente")]
        public Task<IActionResult> Cancelar(int id)
        {
            if (!int.TryParse(User.FindFirstValue(ClaimTypes.NameIdentifier), out var clienteId))
                return Task.FromResult<IActionResult>(Unauthorized(new { mensagem = "Cliente não identificado." }));
            return CancelarPedidoAsync(id, clienteId);
        }

        private async Task<IActionResult> CancelarPedidoAsync(int id, int? clienteId)
        {
            await using var transaction = await _context.Database.BeginTransactionAsync();
            var pedido = await _context.Pedidos.FromSqlInterpolated(
                $"SELECT * FROM dbo.Pedido WITH (UPDLOCK, HOLDLOCK) WHERE Id = {id}").SingleOrDefaultAsync();
            if (pedido == null || (clienteId.HasValue && pedido.ClienteId != clienteId.Value))
                return NotFound(new { mensagem = "Pedido não encontrado." });
            if (pedido.Status == "Cancelado")
                return Ok(new { mensagem = "Este pedido já está cancelado.", pedido.Id, pedido.Status });
            if (pedido.Status != "Pendente" && pedido.Status != "Em preparação")
                return Conflict(new { mensagem = "O pedido já foi enviado ou entregue. Entre em contato pelo suporte." });
            var itens = await _context.ItemPedidos.Where(i => i.PedidoId == id).ToListAsync();
            foreach (var item in itens.GroupBy(i => i.LivroId).OrderBy(g => g.Key))
            {
                var quantidade = item.Sum(i => i.Quantidade);
                await _context.Livros.Where(l => l.Id == item.Key).ExecuteUpdateAsync(
                    setters => setters.SetProperty(l => l.Estoque, l => l.Estoque + quantidade));
            }
            var pagamentos = await _context.Pagamentos.Where(p => p.PedidoId == id).ToListAsync();
            foreach (var pagamento in pagamentos) pagamento.Status = "Cancelado";
            pedido.Status = "Cancelado";
            await _context.SaveChangesAsync();
            await transaction.CommitAsync();
            return Ok(new { mensagem = "Pedido cancelado. Os itens foram devolvidos ao estoque.", pedido.Id, pedido.Status });
        }

        [HttpPatch("{id}/status")]
        [Authorize(Roles = "Funcionario")]
        public async Task<IActionResult> AtualizarStatus(int id, AtualizarStatusPedidoDTO dados)
        {
            var novoStatus = dados.Status?.Trim();
            var permitidos = new[] { "Pendente", "Em preparação", "Enviado", "Entregue", "Cancelado" };
            if (string.IsNullOrWhiteSpace(novoStatus) || !permitidos.Contains(novoStatus))
                return BadRequest(new { mensagem = "Status inválido." });
            if (novoStatus == "Cancelado") return await CancelarPedidoAsync(id, null);
            await using var transaction = await _context.Database.BeginTransactionAsync();
            var pedido = await _context.Pedidos.FromSqlInterpolated(
                $"SELECT * FROM dbo.Pedido WITH (UPDLOCK, HOLDLOCK) WHERE Id = {id}").SingleOrDefaultAsync();
            if (pedido == null) return NotFound(new { mensagem = "Pedido não encontrado." });
            if (pedido.Status == "Cancelado")
                return Conflict(new { mensagem = "Um pedido cancelado não pode ser reaberto. Crie um novo pedido." });
            pedido.Status = novoStatus;
            await _context.SaveChangesAsync();
            await transaction.CommitAsync();
            return Ok(new { mensagem = "Status atualizado com sucesso.", pedido.Id, pedido.Status });
        }

        // GET: api/Pedido/mais-vendidos
        // Retorna os 3 livros mais vendidos em pedidos entregues
        [HttpGet("mais-vendidos")]
        [AllowAnonymous]
        public async Task<IActionResult> LivrosMaisVendidos()
        {
            var ranking = await _context.ItemPedidos
                .AsNoTracking()
                .Where(i => i.Pedido != null &&
                            i.Pedido.Status == "Entregue")
                .GroupBy(i => i.LivroId)
                .Select(grupo => new
                {
                    LivroId = grupo.Key,
                    QuantidadeVendida = grupo.Sum(i => i.Quantidade)
                })
                .OrderByDescending(x => x.QuantidadeVendida)
                .ThenBy(x => x.LivroId)
                .Take(3)
                .Join(
                    _context.Livros.AsNoTracking(),
                    venda => venda.LivroId,
                    livro => livro.Id,
                    (venda, livro) => new
                    {
                        livro.Id,
                        livro.Titulo,
                        livro.Autor,
                        livro.Preco,
                        livro.ImagemUrl,
                        livro.GeneroId,
                        Genero = livro.Genero == null
                            ? "Sem categoria"
                            : livro.Genero.Nome,
                        venda.QuantidadeVendida
                    }
                )
                .ToListAsync();

            return Ok(ranking
                .OrderByDescending(l => l.QuantidadeVendida)
                .ThenBy(l => l.Id));
        }

    }
}
