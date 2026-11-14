async function buscarLivrosDaAPI() {
    const resposta = await fetch("/api/Livros");

    if (!resposta.ok) {
        throw new Error("Não foi possível carregar os livros.");
    }

    return await resposta.json();
}


function configurarCardsLivros() {
    document.querySelectorAll(".card-livro").forEach((card) => {

        // Identifica o livro pelo ID real do SQL Server
        const livroId = Number(card.dataset.bancoId);

        // Ignora cards que não possuem um ID válido
        if (!Number.isInteger(livroId) || livroId <= 0) {
            return;
        }

        const urlDetalhes = `livro.html?id=${livroId}`;

        card.dataset.livroId = String(livroId);

        // Atualiza links existentes
        card.querySelectorAll(
            "a[href='livro.html'], .link-detalhes-livro"
        ).forEach((link) => {
            link.href = urlDetalhes;
        });

        // Cria o botão Ver detalhes, caso não exista
        if (!card.querySelector(".link-detalhes-livro")) {
            const linkDetalhes = document.createElement("a");

            linkDetalhes.className = "link-detalhes-livro";
            linkDetalhes.href = urlDetalhes;
            linkDetalhes.textContent = "Ver detalhes";
            linkDetalhes.setAttribute(
                "aria-label",
                "Ver detalhes do livro"
            );

            card.appendChild(linkDetalhes);
        }

        // Evita cadastrar o mesmo evento várias vezes
        if (card.dataset.cliqueConfigurado === "true") {
            return;
        }

        card.dataset.cliqueConfigurado = "true";

        card.addEventListener("click", (evento) => {
            if (evento.target.closest("button, a")) {
                return;
            }

            window.location.href = urlDetalhes;
        });
    });
}


// ── Filtros ───────────────────────────────────────────────────────

// Configura os botões de filtro por categoria em livros.html.
// Se a URL tiver ?categoria=..., já aplica o filtro automaticamente ao carregar.


async function configurarFiltrosLivros() {
    const select = document.getElementById("filtro-genero");
    const grade = document.querySelector(".catalogo-livros");

    if (!select || !grade) return;

    // Evita configurar o filtro mais de uma vez
    if (select.dataset.configurado === "true") return;
    select.dataset.configurado = "true";

    let mensagemVazia = grade.querySelector(".mensagem-filtro-vazio");

    if (!mensagemVazia) {
        mensagemVazia = document.createElement("p");
        mensagemVazia.className = "mensagem-filtro-vazio oculto";
        mensagemVazia.textContent = "Nenhum livro encontrado nessa categoria.";
        grade.appendChild(mensagemVazia);
    }

    function aplicarFiltro() {
        const generoSelecionado = select.value;
        let totalVisivel = 0;

        grade.querySelectorAll(".card-livro").forEach(card => {
            const generoLivro = card.dataset.generoId;

            const mostrar =
                generoSelecionado === "" ||
                generoLivro === generoSelecionado;

            card.classList.toggle("oculto", !mostrar);

            if (mostrar) totalVisivel++;
        });

        if (mensagemVazia) {
            mensagemVazia.classList.toggle(
                "oculto",
                totalVisivel > 0
            );
        }
    }

    try {
        const resposta = await fetch("/api/Genero");

        if (!resposta.ok) {
            throw new Error(`Erro HTTP: ${resposta.status}`);
        }

        const generos = await resposta.json();

        select.innerHTML = "";

        const opcaoTodos = document.createElement("option");
        opcaoTodos.value = "";
        opcaoTodos.textContent = "Todos os gêneros";
        select.appendChild(opcaoTodos);

        generos.forEach(genero => {
            const opcao = document.createElement("option");
            opcao.value = String(genero.id);
            opcao.textContent = genero.nome;
            select.appendChild(opcao);
        });

        // Recupera o gênero escolhido na página de categorias
        const parametros = new URLSearchParams(window.location.search);
        const generoIdUrl = parametros.get("generoId");

        if (
            generoIdUrl &&
            Array.from(select.options).some(
                opcao => opcao.value === generoIdUrl
            )
        ) {
            select.value = generoIdUrl;
        }

        select.addEventListener("change", () => {
            aplicarFiltro();

            // Atualiza a URL sem recarregar a página
            const url = new URL(window.location.href);

            if (select.value) {
                url.searchParams.set("generoId", select.value);
            } else {
                url.searchParams.delete("generoId");
            }

            url.searchParams.delete("categoria");
            window.history.replaceState({}, "", url);
        });

        aplicarFiltro();

    } catch (erro) {
        console.error("Erro ao carregar gêneros:", erro);
        select.innerHTML = '<option value="">Erro ao carregar gêneros</option>';
        select.disabled = true;
    }
}



// ── Links de categorias ───────────────────────────────────────────

// Atualiza os links das categorias e coleções pra apontar pra livros.html
// com o filtro correto na URL. Roda em categorias.html e index.html.
function atualizarLinksCategorias() {
  // Links de categoria individual na página categorias.html
  document.querySelectorAll(".categoria-detalhada").forEach((link) => {
    const categoria = link.querySelector("h2")?.textContent.trim();
    if (categoria) {
      link.href = `livros.html?categoria=${encodeURIComponent(criarId(categoria))}`;
    }
  });

  // Cards de coleção na home (ex: "Para começar em programação")
  document.querySelectorAll(".colecao-card").forEach((card) => {
    const titulo = textoNormalizado(card.querySelector("h3")?.textContent || "");
    const link   = card.querySelector("a");
    if (!link) return;

    if (titulo.includes("programacao"))       link.href = "livros.html?categoria=programacao";
    else if (titulo.includes("classicos"))    link.href = "livros.html?categoria=ficcao";
    else if (titulo.includes("produtividade")) link.href = "livros.html?categoria=produtividade";
  });
}

// ── Formulários ────────────────────────────────────────────────

// Teste de integração do catálogo com a API
async function testarCatalogoBanco() {
    const livros = await buscarLivrosDaAPI();

    console.log("Catálogo da NextPage conectado ao banco:");

    livros.forEach(livro => {
        console.log(
            `${livro.titulo} - R$ ${livro.preco.toFixed(2)}`
        );
    });
}

// Exibe os livros cadastrados no SQL Server
async function exibirLivrosDoBanco() {
    const grade = document.querySelector(".catalogo-livros");

    if (!grade) return;

    const livros = await buscarLivrosDaAPI();

    // Evita apagar o catálogo caso a API falhe
    if (!Array.isArray(livros)) return;

    // Remove a mensagem de carregamento após consultar o banco
    const mensagemCarregamento = grade.querySelector(".mensagem-carregamento");

    if (mensagemCarregamento) {
        mensagemCarregamento.remove();
    }


    // Remove os livros demonstrativos da grade
    grade.querySelectorAll(".card-livro").forEach(card => card.remove());

    // Utiliza a grade principal do catálogo
    const novaGrade = grade;

    // Remove apenas os livros que vieram anteriormente do banco
    novaGrade.querySelectorAll(".card-livro[data-banco-id]")
        .forEach(card => card.remove());

    livros.forEach(livro => {
        const card = document.createElement("article");
        card.className = "card-livro";
        card.dataset.bancoId = livro.id;
        card.dataset.generoId = livro.generoId;

        // Utiliza a capa cadastrada no banco de dados
        const imagem = document.createElement("img");

        imagem.src = livro.imagemUrl
            ? "/" + livro.imagemUrl.replace(/^\/+/, "")
            : "/assets/img/sem-capa.png";
        imagem.alt = `Capa do livro ${livro.titulo}`;

        const informacoes = document.createElement("div");
        informacoes.className = "informacoes-livro";

        const categoria = document.createElement("span");
        categoria.className = "categoria-livro";
        categoria.textContent = livro.genero?.nome || "Sem categoria";

        const nome = document.createElement("h3");
        nome.textContent = livro.titulo;

        const autor = document.createElement("p");
        autor.className = "autor-livro";
        autor.textContent = livro.autor;

        const preco = document.createElement("span");
        preco.className = "preco-livro";
        preco.textContent = livro.preco.toLocaleString("pt-BR", {
            style: "currency",
            currency: "BRL"
        });

        const estoque = document.createElement("p");
        estoque.textContent = livro.estoque > 0
            ? `Estoque: ${livro.estoque} unidades`
            : "Esgotado";

        // Botão para adicionar o livro ao carrinho
        const botaoComprar = document.createElement("button");
        botaoComprar.type = "button";
        botaoComprar.textContent = "Adicionar ao carrinho";

        // Impede a compra de livros sem estoque
        if (livro.estoque <= 0) {
            botaoComprar.disabled = true;
            botaoComprar.textContent = "Esgotado";
        }

        // Adiciona o produto ao carrinho
        botaoComprar.addEventListener("click", () => {
            const produto = buscarDadosDoCard(botaoComprar);

            if (produto) {
                adicionarAoCarrinho(produto);
            }
        });

        informacoes.append(
            categoria,
            nome,
            autor,
            preco,
            estoque,
            botaoComprar
        );

        card.append(imagem, informacoes);

        // Abre a página de detalhes ao clicar no livro
        card.addEventListener("click", (evento) => {
            // Não redireciona quando clicar no botão de comprar
            if (evento.target.closest("button, a")) return;

            window.location.href = `livro.html?id=${livro.id}`;
        });

        novaGrade.appendChild(card);
    });
    // Os livros já estão na tela; agora podemos aplicar o filtro
    await configurarFiltrosLivros();
}

// Executa automaticamente quando a página carregar
document.addEventListener("DOMContentLoaded", exibirLivrosDoBanco);