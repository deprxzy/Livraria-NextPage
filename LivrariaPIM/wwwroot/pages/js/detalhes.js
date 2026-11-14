async function renderizarDetalheLivroDinamico() {
    const pagina = document.querySelector(".pagina-detalhe");
    if (!pagina) return;

    const id = new URLSearchParams(window.location.search).get("id");

    if (!id || !/^\d+$/.test(id)) {
        console.warn("ID de livro inválido ou ausente.");
        return;
    }

    try {
        const resposta = await fetch(`/api/Livros/${id}`);

        if (!resposta.ok) {
            throw new Error(`Erro ao carregar livro: HTTP ${resposta.status}`);
        }

        const livro = await resposta.json();

        const selecionar = (seletor) => pagina.querySelector(seletor);

        const capa = selecionar(".capa-detalhe img");
        const categoria = selecionar(".conteudo-detalhe .categoria-livro");
        const titulo = selecionar(".conteudo-detalhe h1");
        const autor = selecionar(".autor-detalhe");
        const descricaoCurta = selecionar(".descricao-curta");
        const preco = selecionar(".preco-detalhe");
        const parcelamento = selecionar(".parcelamento-detalhe");
        const blocoDescricao = selecionar(".bloco-descricao");
        const ficha = selecionar(".ficha-tecnica dl");
        const badge = selecionar(".badge-detalhe");
        const avaliacao = selecionar(".avaliacao-detalhe");

        const descricao = livro.descricao || "Descrição não informada.";
        const nomeCategoria = livro.genero?.nome || "Não informado";

        document.title = `${livro.titulo} | NextPage`;

        if (capa) {
            capa.src = livro.imagemUrl
                ? "/" + livro.imagemUrl.replace(/^\/+/, "")
                : "/assets/img/sem-capa.png";

            capa.alt = `Capa do livro ${livro.titulo}`;
        }

        if (categoria) categoria.textContent = nomeCategoria;
        if (titulo) titulo.textContent = livro.titulo;
        if (autor) autor.textContent = livro.autor;
        if (descricaoCurta) descricaoCurta.textContent = descricao;

        if (preco) {
            preco.textContent = Number(livro.preco).toLocaleString("pt-BR", {
                style: "currency",
                currency: "BRL"
            });
        }

        if (parcelamento) {
            const parcela = Number(livro.preco) / 2;

            parcelamento.textContent =
                `ou 2x de ${parcela.toLocaleString("pt-BR", {
                    style: "currency",
                    currency: "BRL"
                })} sem juros`;
        }

        // Oculta informações demonstrativas que ainda não vêm do banco
        if (badge) badge.style.display = "none";
        if (avaliacao) avaliacao.style.display = "none";

        // Descrição completa
        if (blocoDescricao) {
            blocoDescricao.replaceChildren();

            const subtitulo = document.createElement("h2");
            subtitulo.textContent = "Sobre o livro";

            const texto = document.createElement("p");
            texto.textContent = descricao;
            texto.style.whiteSpace = "pre-line";

            blocoDescricao.append(subtitulo, texto);
        }

        // Ficha técnica
        if (ficha) {
            ficha.replaceChildren();

            const adicionarInformacao = (rotulo, valor) => {
                const linha = document.createElement("div");
                const dt = document.createElement("dt");
                const dd = document.createElement("dd");

                dt.textContent = rotulo;
                dd.textContent = valor ?? "Não informado";

                linha.append(dt, dd);
                ficha.appendChild(linha);
            };

            adicionarInformacao("Autor", livro.autor);
            adicionarInformacao("Editora", livro.editora || "Não informado");
            adicionarInformacao(
                "Páginas",
                livro.numeroPaginas != null
                    ? `${livro.numeroPaginas} páginas`
                    : "Não informado"
            );
            adicionarInformacao("Idioma", livro.idioma || "Não informado");
            adicionarInformacao("Categoria", nomeCategoria);
            adicionarInformacao("Formato", livro.formato || "Não informado");
            adicionarInformacao(
                "Ano de publicação",
                livro.anoPublicacao ?? "Não informado"
            );
        }

        // Exibe as informações somente após preencher os dados reais
        const secaoDetalhe = selecionar(".detalhe-livro");
        const secaoInformacoes = selecionar(".informacoes-produto");

        if (secaoDetalhe) {
            secaoDetalhe.style.visibility = "visible";
        }

        if (secaoInformacoes) {
            secaoInformacoes.style.visibility = "visible";
        }

        console.log("Detalhes carregados do SQL Server:", livro);

        // Registra o livro visualizado no navegador
        const chaveVistos = "nextpage-vistos-recentemente";

        const vistos = JSON.parse(
            localStorage.getItem(chaveVistos) || "[]"
        );

        // Remove o livro caso já esteja na lista
        const listaAtualizada = vistos.filter(
            livroId => String(livroId) !== String(livro.id)
        );

        // Adiciona o livro atual no início da lista
        listaAtualizada.unshift(String(livro.id));

        // Mantém somente os últimos 6 livros visualizados
        localStorage.setItem(
            chaveVistos,
            JSON.stringify(listaAtualizada.slice(0, 6))
        );

        await carregarLivrosRelacionados(livro);

    } catch (erro) {
        console.error("Erro ao carregar detalhes:", erro);

        const secaoDetalhe = pagina.querySelector(".detalhe-livro");
        const secaoInformacoes = pagina.querySelector(".informacoes-produto");

        if (secaoDetalhe) secaoDetalhe.remove();
        if (secaoInformacoes) secaoInformacoes.remove();

        const mensagem = document.createElement("div");
        mensagem.className = "mensagem-erro-livro";
        mensagem.style.textAlign = "center";
        mensagem.style.padding = "60px 20px";

        const titulo = document.createElement("h2");
        titulo.textContent = "Não foi possível carregar este livro.";

        const texto = document.createElement("p");
        texto.textContent = "O livro pode não estar disponível ou ocorreu um erro de conexão.";

        const link = document.createElement("a");
        link.href = "livros.html";
        link.textContent = "Voltar ao catálogo";

        mensagem.append(titulo, texto, link);

        const relacionados = pagina.querySelector(".livros-relacionados");
        if (relacionados) relacionados.remove();

        pagina.appendChild(mensagem);
    }
}

async function carregarLivrosRelacionados(livroAtual) {
    const grade = document.getElementById("grade-livros-relacionados");
    if (!grade) return;

    try {
        const resposta = await fetch("/api/Livros");

        if (!resposta.ok) {
            throw new Error("Não foi possível carregar os livros.");
        }

        const livros = await resposta.json();

        // Remove o livro que o cliente está visualizando
        const outrosLivros = livros.filter(
            livro => livro.id !== livroAtual.id
        );

        // Prioriza livros do mesmo gênero
        outrosLivros.sort((a, b) => {
            const mesmoGeneroA = a.generoId === livroAtual.generoId ? 1 : 0;
            const mesmoGeneroB = b.generoId === livroAtual.generoId ? 1 : 0;

            return mesmoGeneroB - mesmoGeneroA;
        });

        // Exibe até três livros relacionados
        const relacionados = outrosLivros.slice(0, 3);

        grade.replaceChildren();

        if (relacionados.length === 0) {
            grade.textContent = "Nenhum livro relacionado disponível.";
            return;
        }

        relacionados.forEach(livro => {
            const card = document.createElement("article");
            card.className = "card-livro";

            const imagem = document.createElement("img");
            imagem.src = livro.imagemUrl
                ? "/" + livro.imagemUrl.replace(/^\/+/, "")
                : "/assets/img/sem-capa.png";
            imagem.alt = `Capa do livro ${livro.titulo}`;

            const informacoes = document.createElement("div");
            informacoes.className = "informacoes-livro";

            const categoria = document.createElement("span");
            categoria.className = "categoria-livro";
            categoria.textContent = livro.genero?.nome || "Livros";

            const titulo = document.createElement("h3");
            titulo.textContent = livro.titulo;

            const autor = document.createElement("p");
            autor.textContent = livro.autor;

            const areaPreco = document.createElement("div");
            areaPreco.className = "area-preco";

            const preco = document.createElement("span");
            preco.className = "preco-livro";
            preco.textContent = Number(livro.preco).toLocaleString("pt-BR", {
                style: "currency",
                currency: "BRL"
            });

            const botao = document.createElement("button");
            botao.type = "button";
            botao.textContent = "Ver detalhes";

            botao.addEventListener("click", () => {
                window.location.href = `livro.html?id=${livro.id}`;
            });

            card.addEventListener("click", evento => {
                if (evento.target.closest("button, a")) return;

                window.location.href = `livro.html?id=${livro.id}`;
            });

            areaPreco.appendChild(preco);
            informacoes.append(categoria, titulo, autor, areaPreco, botao);
            card.append(imagem, informacoes);

            grade.appendChild(card);
        });

    } catch (erro) {
        console.error("Erro ao carregar livros relacionados:", erro);
        grade.textContent = "Não foi possível carregar os livros relacionados.";
    }
}