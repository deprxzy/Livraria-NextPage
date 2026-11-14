using Microsoft.AspNetCore.Mvc;
using LivrariaPIM.Data;
using LivrariaPIM.Models;
using LivrariaPIM.Utils;
using LivrariaPIM.DTOs;
using Microsoft.AspNetCore.Authorization;
using System.Security.Claims;

namespace LivrariaPIM.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class ClienteController : ControllerBase
    {
        private readonly AppDbContext _context;

        public ClienteController(AppDbContext context)
        {
            _context = context;
        }

        // GET: api/Cliente/meu-perfil
        // Retorna os dados do cliente autenticado
        [HttpGet("meu-perfil")]
        [Authorize(Roles = "Cliente")]
        public IActionResult MeuPerfil()
        {
            var idToken = User.FindFirstValue(ClaimTypes.NameIdentifier);

            if (!int.TryParse(idToken, out int clienteId))
            {
                return Unauthorized(new
                {
                    mensagem = "Não foi possível identificar o cliente."
                });
            }

            var cliente = _context.Clientes
                .Where(c => c.Id == clienteId && c.Ativo)
                .Select(c => new
                {
                    c.Id,
                    c.Nome,
                    c.Email,
                    c.Telefone,
                    c.DataCadastro
                })
                .FirstOrDefault();

            if (cliente == null)
            {
                return NotFound(new
                {
                    mensagem = "Cliente não encontrado ou desativado."
                });
            }

            return Ok(cliente);
        }

        // PUT: api/Cliente/meu-perfil
        [HttpPut("meu-perfil")]
        [Authorize(Roles = "Cliente")]
        public IActionResult AtualizarMeuPerfil([FromBody] AtualizarMeuPerfilDTO dados)
        {
            var idToken = User.FindFirstValue(ClaimTypes.NameIdentifier);

            if (!int.TryParse(idToken, out int clienteId))
            {
                return Unauthorized(new
                {
                    mensagem = "Não foi possível identificar o cliente."
                });
            }

            var cliente = _context.Clientes
                .FirstOrDefault(c => c.Id == clienteId && c.Ativo);

            if (cliente == null)
            {
                return StatusCode(403, new
                {
                    mensagem = "Cliente não encontrado ou desativado."
                });
            }

            var nome = dados.Nome?.Trim();
            var email = dados.Email?.Trim();

            if (string.IsNullOrWhiteSpace(nome) ||
                string.IsNullOrWhiteSpace(email))
            {
                return BadRequest(new
                {
                    mensagem = "Nome e e-mail são obrigatórios."
                });
            }

            if (!System.Net.Mail.MailAddress.TryCreate(email, out var endereco) ||
                endereco.Address != email)
            {
                return BadRequest(new
                {
                    mensagem = "Informe um e-mail válido."
                });
            }

            var emailExiste = _context.Clientes.Any(c =>
                c.Id != clienteId &&
                c.Email.ToLower() == email.ToLower());

            if (emailExiste)
            {
                return Conflict(new
                {
                    mensagem = "Este e-mail já está cadastrado."
                });
            }

            cliente.Nome = nome;
            cliente.Email = email;
            cliente.Telefone = dados.Telefone?.Trim() ?? "";

            _context.SaveChanges();

            return Ok(new
            {
                mensagem = "Perfil atualizado com sucesso.",
                cliente.Id,
                cliente.Nome,
                cliente.Email,
                cliente.Telefone,
                cliente.DataCadastro
            });
        }

        // PUT: api/Cliente/alterar-senha
        [HttpPut("alterar-senha")]
        [Authorize(Roles = "Cliente")]
        public IActionResult AlterarSenha([FromBody] AlterarSenhaDTO dados)
        {
            var idToken = User.FindFirstValue(ClaimTypes.NameIdentifier);

            if (!int.TryParse(idToken, out int clienteId))
            {
                return Unauthorized(new
                {
                    mensagem = "Não foi possível identificar o cliente."
                });
            }

            var cliente = _context.Clientes
                .FirstOrDefault(c => c.Id == clienteId && c.Ativo);

            if (cliente == null)
            {
                return StatusCode(403, new
                {
                    mensagem = "Cliente não encontrado ou desativado."
                });
            }

            if (!HashHelper.VerificarHash(dados.SenhaAtual, cliente.SenhaHash))
            {
                return BadRequest(new
                {
                    mensagem = "A senha atual está incorreta."
                });
            }

            if (dados.SenhaAtual == dados.SenhaNova)
            {
                return BadRequest(new
                {
                    mensagem = "A nova senha deve ser diferente da senha atual."
                });
            }

            cliente.SenhaHash = HashHelper.GerarHash(dados.SenhaNova);

            _context.SaveChanges();

            return Ok(new
            {
                mensagem = "Senha alterada com sucesso."
            });
        }

        [HttpGet]
        [Authorize(Roles = "Funcionario")]
        public IActionResult Get()
        {
            var clientes = _context.Clientes
                .Select(c => new
                {
                    c.Id,
                    c.Nome,
                    c.Email,
                    c.Telefone,
                    c.DataCadastro,
                    c.Ativo
                })
                .ToList();

            return Ok(clientes);
        }

        [HttpGet("{id}")]
        [Authorize(Roles = "Funcionario")]
        public IActionResult GetById(int id)
        {
            var cliente = _context.Clientes
                .Where(c => c.Id == id)
                .Select(c => new
                {
                    c.Id,
                    c.Nome,
                    c.Email,
                    c.Telefone,
                    c.DataCadastro,
                    c.Ativo
                })
                .FirstOrDefault();

            if (cliente == null)
                return NotFound(new { mensagem = "Cliente não encontrado." });

            return Ok(cliente);
        }

        [HttpPost]
        public IActionResult Post(CadastroClienteDTO dados)
        {
            // Verifica se o e-mail já está cadastrado
            var email = dados.Email.Trim();

            var emailExiste = _context.Clientes.Any(c =>
                c.Email.ToLower() == email.ToLower());

            if (emailExiste)
            {
                return Conflict(new
                {
                    mensagem = "Este e-mail já está cadastrado."
                });
            }

            // Cria o cliente com a senha protegida
            var cliente = new Cliente
            {
                Nome = dados.Nome.Trim(),
                Email = email,
                Telefone = dados.Telefone,
                SenhaHash = HashHelper.GerarHash(dados.Senha),
                DataCadastro = DateTime.Now,
                Ativo = true
            };

            _context.Clientes.Add(cliente);
            _context.SaveChanges();

            // Retorna apenas informações públicas
            return Ok(new
            {
                mensagem = "Cliente cadastrado com sucesso.",
                id = cliente.Id,
                nome = cliente.Nome,
                email = cliente.Email
            });
        }

        [HttpPut("{id}")]
        [Authorize(Roles = "Funcionario")]
        public IActionResult Put(int id, AtualizarClienteDTO dados)
        {
            var cliente = _context.Clientes.Find(id);

            if (cliente == null)
            {
                return NotFound(new
                {
                    mensagem = "Cliente não encontrado."
                });
            }

            // Verifica se o novo e-mail já pertence a outro cliente
            var email = dados.Email.Trim();

            var emailExiste = _context.Clientes.Any(c =>
                c.Email.ToLower() == email.ToLower() &&
                c.Id != id);

            if (emailExiste)
            {
                return Conflict(new
                {
                    mensagem = "Este e-mail já está cadastrado."
                });
            }

            // Atualiza apenas os dados permitidos
            cliente.Nome = dados.Nome.Trim();
            cliente.Email = email;
            cliente.Telefone = dados.Telefone;
            cliente.Ativo = dados.Ativo;

            _context.SaveChanges();

            return Ok(new
            {
                mensagem = "Cliente atualizado com sucesso.",
                cliente.Id,
                cliente.Nome,
                cliente.Email,
                cliente.Telefone,
                cliente.Ativo
            });
        }

        [HttpPatch("{id}/status")]
        [Authorize(Roles = "Funcionario")]
        public IActionResult AlterarStatus(int id, [FromBody] AlterarStatusClienteDTO dados)
        {
            var cliente = _context.Clientes.Find(id);

            if (cliente == null)
            {
                return NotFound(new
                {
                    mensagem = "Cliente não encontrado."
                });
            }

            cliente.Ativo = dados.Ativo;

            _context.SaveChanges();

            return Ok(new
            {
                mensagem = cliente.Ativo
                    ? "Cliente ativado com sucesso."
                    : "Cliente desativado com sucesso.",
                cliente.Id,
                cliente.Nome,
                cliente.Ativo
            });
        }

        [HttpDelete("{id}")]
        [Authorize(Roles = "Funcionario")]
        public IActionResult Delete(int id)
        {
            var cliente = _context.Clientes.Find(id);

            if (cliente == null)
                return NotFound(new { mensagem = "Cliente não encontrado." });

            _context.Clientes.Remove(cliente);
            _context.SaveChanges();

            return NoContent();
        }
    }
}