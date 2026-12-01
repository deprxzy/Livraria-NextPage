using System.IO;
using Microsoft.AspNetCore.Mvc;
using LivrariaPIM.Data;
using LivrariaPIM.Models;
using Microsoft.EntityFrameworkCore;
using Microsoft.AspNetCore.Authorization;

namespace LivrariaPIM.Controllers
{
    [Authorize]
    [ApiController]
    [Route("api/[controller]")]
    public class LivrosController : ControllerBase
    {
        private readonly AppDbContext _context;

        public LivrosController(AppDbContext context)
        {
            _context = context;
        }

        [AllowAnonymous]
        [HttpGet]
        public async Task<IActionResult> Get()
        {
            var livros = await _context.Livros
                .Include(l => l.Genero)
                .ToListAsync();

            return Ok(livros);
        }

        [AllowAnonymous]
        [HttpGet("{id}")]
        public async Task<IActionResult> GetById(int id)
        {
            var livro = await _context.Livros
                .Include(l => l.Genero)
                .FirstOrDefaultAsync(l => l.Id == id);

            if (livro == null)
                return NotFound(new { mensagem = "Livro não encontrado." });

            return Ok(livro);
        }

        [Authorize(Roles = "Funcionario")]
        [HttpPost]
        public async Task<IActionResult> Post(Livro livro)
        {
            if (!_context.Generos.Any(g => g.Id == livro.GeneroId))
                return NotFound(new { mensagem = "Gênero não encontrado." });

            _context.Livros.Add(livro);
            await _context.SaveChangesAsync();

            return Ok(livro);
        }

        [Authorize(Roles = "Funcionario")]
        [HttpPut("{id}")]
        public IActionResult Put(int id, Livro livro)
        {
            var livroExistente = _context.Livros.Find(id);

            if (livroExistente == null)
                return NotFound(new { mensagem = "Livro não encontrado." });

            if (!_context.Generos.Any(g => g.Id == livro.GeneroId))
                return NotFound(new { mensagem = "Gênero não encontrado." });

            livroExistente.Titulo = livro.Titulo;
            livroExistente.Autor = livro.Autor;
            livroExistente.Preco = livro.Preco;
            livroExistente.Estoque = livro.Estoque;
            livroExistente.GeneroId = livro.GeneroId;

            // Atualiza a descrição
            livroExistente.Descricao = livro.Descricao;

            // Atualiza a capa somente quando uma nova imagem for enviada
            if (!string.IsNullOrWhiteSpace(livro.ImagemUrl))
            {
                livroExistente.ImagemUrl = livro.ImagemUrl;
            }

            // Atualiza as informações adicionais do livro
            livroExistente.Editora = livro.Editora;
            livroExistente.NumeroPaginas = livro.NumeroPaginas;
            livroExistente.Idioma = livro.Idioma;
            livroExistente.Formato = livro.Formato;
            livroExistente.AnoPublicacao = livro.AnoPublicacao;

            _context.SaveChanges();

            return Ok(livroExistente);
        }

        [Authorize(Roles = "Funcionario")]
        [HttpPost("upload-capa")]
        [Consumes("multipart/form-data")]
        public async Task<IActionResult> UploadCapa(IFormFile arquivo)
        {
            if (arquivo == null || arquivo.Length == 0)
                return BadRequest(new { mensagem = "Selecione uma imagem." });

            // Limite de 5 MB
            const long tamanhoMaximo = 5 * 1024 * 1024;

            if (arquivo.Length > tamanhoMaximo)
                return BadRequest(new { mensagem = "A imagem deve ter no máximo 5 MB." });

            // Verifica a extensão
            var extensao = Path.GetExtension(arquivo.FileName).ToLowerInvariant();

            var extensoesPermitidas = new[] { ".jpg", ".jpeg", ".png", ".webp" };

            if (!extensoesPermitidas.Contains(extensao))
                return BadRequest(new { mensagem = "Formato não permitido. Use JPG, PNG ou WebP." });

            // Verifica a assinatura real do arquivo
            byte[] assinatura = new byte[12];

            using (var leitura = arquivo.OpenReadStream())
            {
                int totalLido = 0;

                while (totalLido < assinatura.Length)
                {
                    int lidos = await leitura.ReadAsync(
                        assinatura.AsMemory(totalLido, assinatura.Length - totalLido));

                    if (lidos == 0) break;

                    totalLido += lidos;
                }
            }

            bool jpg = assinatura[0] == 0xFF &&
                       assinatura[1] == 0xD8 &&
                       assinatura[2] == 0xFF;

            bool png = assinatura[0] == 0x89 &&
                       assinatura[1] == 0x50 &&
                       assinatura[2] == 0x4E &&
                       assinatura[3] == 0x47;

            bool webp = assinatura[0] == 'R' &&
                        assinatura[1] == 'I' &&
                        assinatura[2] == 'F' &&
                        assinatura[3] == 'F' &&
                        assinatura[8] == 'W' &&
                        assinatura[9] == 'E' &&
                        assinatura[10] == 'B' &&
                        assinatura[11] == 'P';

            bool formatoValido = extensao switch
            {
                ".jpg" or ".jpeg" => jpg,
                ".png" => png,
                ".webp" => webp,
                _ => false
            };

            if (!formatoValido)
                return BadRequest(new { mensagem = "O conteúdo do arquivo não corresponde ao formato da imagem." });

            // Cria a pasta, caso ainda não exista
            var pasta = Path.Combine(
                Directory.GetCurrentDirectory(),
                "wwwroot", "assets", "img", "livros"
            );

            Directory.CreateDirectory(pasta);

            // Gera um nome único para evitar arquivos duplicados
            var nomeArquivo = $"{Guid.NewGuid():N}{extensao}";
            var caminhoCompleto = Path.Combine(pasta, nomeArquivo);

            // Salva a imagem no servidor
            using (var stream = new FileStream(caminhoCompleto, FileMode.CreateNew))
            {
                await arquivo.CopyToAsync(stream);
            }

            // Retorna o caminho que será salvo no SQL Server
            var imagemUrl = $"assets/img/livros/{nomeArquivo}";

            return Ok(new
            {
                mensagem = "Imagem enviada com sucesso.",
                imagemUrl
            });
        }

        [Authorize(Roles = "Funcionario")]
        [HttpDelete("{id}")]
        public IActionResult Delete(int id)
        {
            var livro = _context.Livros.Find(id);

            if (livro == null)
                return NotFound(new { mensagem = "Livro não encontrado." });

            if (_context.ItemPedidos.Any(i => i.LivroId == id) || _context.Avaliacoes.Any(av => av.LivroId == id))
                return Conflict(new { mensagem = "Este livro está vinculado a pedidos ou avaliações. Para interromper as vendas, ajuste o estoque para zero." });

            _context.Livros.Remove(livro);
            _context.SaveChanges();

            return NoContent();
        }
    }
}
