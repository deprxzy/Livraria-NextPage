-- Exemplo fictício cadastrado pelo painel administrativo em 22/11/2026.
-- Opcional: reproduz esse registro em outro banco. Não altera registros existentes.
SET NOCOUNT ON;
IF NOT EXISTS (SELECT 1 FROM dbo.Livro WHERE Titulo=N'A Biblioteca das Estrelas — Livro de Teste' AND Autor=N'Autor Fictício NextPage')
BEGIN
    DECLARE @GeneroId int = (SELECT TOP(1) Id FROM dbo.Genero WHERE Nome=N'Literatura' ORDER BY Id);
    IF @GeneroId IS NULL THROW 50000, 'Cadastre o genero Literatura antes de executar este exemplo.', 1;
    INSERT INTO dbo.Livro (Titulo,Autor,GeneroId,Preco,Estoque,Editora,NumeroPaginas,Idioma,Formato,AnoPublicacao,Descricao,ImagemUrl)
    VALUES (N'A Biblioteca das Estrelas — Livro de Teste',N'Autor Fictício NextPage',@GeneroId,24.90,10,N'Editora Exemplo',240,N'Português',N'Capa comum',2026,N'Em uma cidade onde as estrelas desaparecem a cada noite, uma jovem bibliotecária encontra um mapa escondido entre as páginas de um livro antigo. Ao seguir suas pistas, descobre uma biblioteca capaz de guardar memórias do céu e precisa decidir quais histórias merecem ser preservadas. Uma aventura sobre amizade, curiosidade e o poder da leitura. Obra fictícia criada exclusivamente para testar o cadastro, a capa e a integração entre o painel administrativo e o aplicativo NextPage no PIM.',N'assets/img/livros/8d11afcf89eb4c598d35b437c32d49e0.png');
END;
