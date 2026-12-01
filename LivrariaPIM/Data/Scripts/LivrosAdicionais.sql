-- Quatro títulos cadastrados pela API administrativa em 01/12/2026.
-- Preços e estoques são dados da demonstração acadêmica, não cotações de mercado.
-- Opcional e idempotente: não altera livros que já existam.
SET NOCOUNT ON;
SET XACT_ABORT ON;
BEGIN TRANSACTION;
DECLARE @Genero0 int = (SELECT TOP(1) Id FROM dbo.Genero WHERE Nome=N'Literatura' ORDER BY Id);
IF @Genero0 IS NULL THROW 50000, 'Cadastre os generos Literatura e Tecnologia antes de executar.', 1;
IF NOT EXISTS (SELECT 1 FROM dbo.Livro WHERE Titulo=N'Orgulho e Preconceito' AND Autor=N'Jane Austen')
BEGIN
    INSERT INTO dbo.Livro (Titulo,Autor,GeneroId,Preco,Estoque,Idioma,Formato,Descricao,ImagemUrl)
    VALUES (N'Orgulho e Preconceito',N'Jane Austen',@Genero0,39.90,12,N'Português',N'Capa comum',N'Elizabeth Bennet vive em uma sociedade na qual casamento, fortuna e posição social influenciam o futuro de sua família. Ao conhecer o reservado senhor Darcy, ela precisa confrontar primeiras impressões e rever seus próprios julgamentos. Um romance sobre afeto, independência e as expectativas impostas às mulheres.',N'/pages/assets/img/orgulho-preconceito.jpg');
END;
DECLARE @Genero1 int = (SELECT TOP(1) Id FROM dbo.Genero WHERE Nome=N'Literatura' ORDER BY Id);
IF @Genero1 IS NULL THROW 50000, 'Cadastre os generos Literatura e Tecnologia antes de executar.', 1;
IF NOT EXISTS (SELECT 1 FROM dbo.Livro WHERE Titulo=N'O Hobbit' AND Autor=N'J. R. R. Tolkien')
BEGIN
    INSERT INTO dbo.Livro (Titulo,Autor,GeneroId,Preco,Estoque,Idioma,Formato,Descricao,ImagemUrl)
    VALUES (N'O Hobbit',N'J. R. R. Tolkien',@Genero1,59.90,10,N'Português',N'Capa comum',N'A vida tranquila de Bilbo Bolseiro muda quando o mago Gandalf e um grupo de anões o convidam para uma jornada até a Montanha Solitária. Entre enigmas, criaturas perigosas e o tesouro guardado pelo dragão Smaug, Bilbo descobre uma coragem que não sabia possuir. Uma aventura de fantasia sobre amizade, escolhas e a descoberta de novos caminhos.',N'/pages/assets/img/o-hobbit.png');
END;
DECLARE @Genero2 int = (SELECT TOP(1) Id FROM dbo.Genero WHERE Nome=N'Tecnologia' ORDER BY Id);
IF @Genero2 IS NULL THROW 50000, 'Cadastre os generos Literatura e Tecnologia antes de executar.', 1;
IF NOT EXISTS (SELECT 1 FROM dbo.Livro WHERE Titulo=N'Python Fluente' AND Autor=N'Luciano Ramalho')
BEGIN
    INSERT INTO dbo.Livro (Titulo,Autor,GeneroId,Preco,Estoque,Idioma,Formato,Descricao,ImagemUrl)
    VALUES (N'Python Fluente',N'Luciano Ramalho',@Genero2,119.90,8,N'Português',N'Capa comum',N'Um aprofundamento nos recursos de Python para quem deseja escrever código mais expressivo e aproveitar melhor a linguagem. A obra explora estruturas de dados, funções, objetos, iteradores e outros conceitos por meio de exemplos práticos. Uma leitura voltada a compreender o funcionamento da linguagem e desenvolver soluções mais claras e bem organizadas.',N'/pages/assets/img/python-fluente.jpg');
END;
DECLARE @Genero3 int = (SELECT TOP(1) Id FROM dbo.Genero WHERE Nome=N'Tecnologia' ORDER BY Id);
IF @Genero3 IS NULL THROW 50000, 'Cadastre os generos Literatura e Tecnologia antes de executar.', 1;
IF NOT EXISTS (SELECT 1 FROM dbo.Livro WHERE Titulo=N'O Programador Pragmático' AND Autor=N'Andrew Hunt e David Thomas')
BEGIN
    INSERT INTO dbo.Livro (Titulo,Autor,GeneroId,Preco,Estoque,Idioma,Formato,Descricao,ImagemUrl)
    VALUES (N'O Programador Pragmático',N'Andrew Hunt e David Thomas',@Genero3,99.90,10,N'Português',N'Capa comum',N'Uma reflexão prática sobre o trabalho diário de desenvolver software. Os autores abordam responsabilidade profissional, comunicação, automação, depuração e formas de construir sistemas que sejam mais fáceis de compreender e manter. O foco está em cultivar hábitos que ajudem o programador a aprender continuamente e tomar decisões melhores durante os projetos.',N'/pages/assets/img/programador-pragmatico.jpg');
END;
COMMIT TRANSACTION;
