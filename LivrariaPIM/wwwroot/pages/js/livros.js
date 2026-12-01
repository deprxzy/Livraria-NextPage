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
  const select=document.getElementById("filtro-genero");
  if(!select || select.dataset.configurado) return;
  const response=await fetch("/api/Genero");
  if(!response.ok){select.innerHTML='<option value="">Todos os gêneros</option>';return;}
  const generos=await response.json();select.replaceChildren(new Option("Todos os gêneros",""));
  for(const genero of generos) select.add(new Option(genero.nome,String(genero.id)));
  const params=new URLSearchParams(location.search);
  const slug=params.get("categoria");
  const aliases={ficcao:"literatura",classicos:"literatura",programacao:"tecnologia"};
  const categoria=generos.find(g=>criarId(g.nome)===(aliases[slug]||slug));
  const id=params.get("generoId")||(categoria?String(categoria.id):"");
  if([...select.options].some(o=>o.value===id)) select.value=id;
  select.addEventListener("change",()=>{
    const url=new URL(location.href);if(select.value)url.searchParams.set("generoId",select.value);else url.searchParams.delete("generoId");url.searchParams.delete("categoria");history.replaceState({},"",url);
    filtrarCards(document.getElementById("campo-pesquisa")?.value||"");
  });select.dataset.configurado="true";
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

    let livros;
    try { livros = await buscarLivrosDaAPI(); }
    catch { grade.textContent="Não foi possível carregar o catálogo. Confira a conexão e atualize a página."; return; }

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
            : "/assets/img/sem-capa.svg";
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
        botaoComprar.dataset.carrinhoConfigurado="true";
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
    configurarCardsLivros();
    configurarBotoesAdicionar();
    filtrarCards(document.getElementById("campo-pesquisa")?.value || new URLSearchParams(location.search).get("q") || "");
    grade.dataset.carregado="true";
}

// Executa automaticamente quando a página carregar
document.addEventListener("DOMContentLoaded", exibirLivrosDoBanco);
