using Microsoft.EntityFrameworkCore;
using LivrariaPIM.Models;

namespace LivrariaPIM.Data
{
    public class AppDbContext : DbContext
    {
        public AppDbContext(DbContextOptions<AppDbContext> options)
            : base(options)
        {
        }

        public DbSet<Livro> Livros { get; set; }
        public DbSet<Genero> Generos { get; set; }
        public DbSet<Cliente> Clientes { get; set; }
        public DbSet<Pedido> Pedidos { get; set; }
        public DbSet<ItemPedido> ItemPedidos { get; set; }
        public DbSet<Pagamento> Pagamentos { get; set; }
        public DbSet<Funcionario> Funcionarios { get; set; }

        // Sistema de suporte
        public DbSet<Chamado> Chamados { get; set; }
        // Sistema de avaliações dos livros
        public DbSet<Avaliacao> Avaliacoes { get; set; }

        protected override void OnModelCreating(ModelBuilder modelBuilder)
        {
            base.OnModelCreating(modelBuilder);

            modelBuilder.Entity<Chamado>(entity =>
            {
                entity.ToTable("Chamado");

                entity.HasKey(c => c.Id);

                entity.HasOne(c => c.Cliente)
                    .WithMany()
                    .HasForeignKey(c => c.ClienteId)
                    .OnDelete(DeleteBehavior.NoAction);
            });

            modelBuilder.Entity<Avaliacao>(entity =>
            {
                entity.ToTable("Avaliacao");

                entity.HasKey(a => a.Id);

                entity.HasIndex(a => new { a.ClienteId, a.LivroId })
                    .IsUnique();

                entity.HasOne(a => a.Cliente)
                    .WithMany()
                    .HasForeignKey(a => a.ClienteId)
                    .OnDelete(DeleteBehavior.NoAction);

                entity.HasOne(a => a.Livro)
                    .WithMany()
                    .HasForeignKey(a => a.LivroId)
                    .OnDelete(DeleteBehavior.NoAction);
            });
        }
    }
}