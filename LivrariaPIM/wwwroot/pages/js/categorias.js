// NextPage - Categorias cadastradas no SQL Server

async function carregarCategorias() {
    const grade = document.getElementById("grade-categorias");

    if (!grade) return;

    try {
        const [respostaGeneros, respostaLivros] = await Promise.all([
            fetch("/api/Genero"),
            fetch("/api/Livros")
        ]);

        if (!respostaGeneros.ok || !respostaLivros.ok) {
            throw new Error("Erro ao consultar os dados.");
        }

        const generos = await respostaGeneros.json();
        const livros = await respostaLivros.json();

        grade.innerHTML = "";

        if (generos.length === 0) {
            grade.textContent = "Nenhuma categoria cadastrada.";
            return;
        }

        generos.slice(0, 8).forEach((genero, indice) => {
            const quantidade = livros.filter(
                livro => Number(livro.generoId) === Number(genero.id)
            ).length;

            const card = document.createElement("a");
            card.className = "categoria-detalhada";

            // O filtro será integrado ao catálogo na próxima etapa.
            card.href = `livros.html?generoId=${encodeURIComponent(genero.id)}`;

            const numero = document.createElement("span");
            numero.textContent = String(indice + 1).padStart(2, "0");

            const titulo = document.createElement("h2");
            titulo.textContent = genero.nome;

            const descricao = document.createElement("p");
            descricao.textContent = `Explore os livros de ${genero.nome}.`;

            const total = document.createElement("strong");
            total.textContent = `${quantidade} ${quantidade === 1 ? "livro" : "livros"}`;

            card.append(numero, titulo, descricao, total);
            grade.appendChild(card);
        });

    } catch (erro) {
        console.error("Erro ao carregar categorias:", erro);
        grade.textContent = "Não foi possível carregar as categorias.";
    }
}

document.addEventListener("DOMContentLoaded", carregarCategorias);


async function carregarLivrosMaisVendidos() {
    const grade = document.getElementById("livros-mais-vendidos");

    if (!grade) return;

    try {
        const resposta = await fetch("/api/Pedido/mais-vendidos");

        if (!resposta.ok) {
            throw new Error(`Erro HTTP: ${resposta.status}`);
        }

        const livros = await resposta.json();

        grade.innerHTML = "";

        if (livros.length === 0) {
            const mensagem = document.createElement("p");
            mensagem.textContent = "Ainda não há livros mais vendidos.";
            grade.appendChild(mensagem);
            return;
        }

        livros.forEach(livro => {
            const card = document.createElement("article");
            card.className = "card-livro";
            card.dataset.bancoId = livro.id;
            card.dataset.generoId = livro.generoId;

            const imagem = document.createElement("img");
            imagem.src = livro.imagemUrl
                ? "/" + livro.imagemUrl.replace(/^\/+/, "")
                : "/assets/img/sem-capa.png";
            imagem.alt = `Capa do livro ${livro.titulo}`;

            const informacoes = document.createElement("div");
            informacoes.className = "informacoes-livro";

            const categoria = document.createElement("span");
            categoria.className = "categoria-livro";
            categoria.textContent = livro.genero;

            const titulo = document.createElement("h3");
            titulo.textContent = livro.titulo;

            const autor = document.createElement("p");
            autor.className = "autor-livro";
            autor.textContent = livro.autor;

            const preco = document.createElement("span");
            preco.className = "preco-livro";
            preco.textContent = Number(livro.preco).toLocaleString("pt-BR", {
                style: "currency",
                currency: "BRL"
            });

            const quantidade = document.createElement("p");
            quantidade.className = "quantidade-vendida";
            quantidade.textContent =
                `${livro.quantidadeVendida} ${livro.quantidadeVendida === 1
                    ? "unidade vendida"
                    : "unidades vendidas"
                }`;

            const botao = document.createElement("button");
            botao.type = "button";
            botao.textContent = "Adicionar ao carrinho";

            informacoes.append(
                categoria,
                titulo,
                autor,
                preco,
                quantidade,
                botao
            );

            card.append(imagem, informacoes);

            // Abre a página de detalhes ao clicar no card
            card.addEventListener("click", evento => {
                if (evento.target.closest("button, a")) return;

                window.location.href = `livro.html?id=${livro.id}`;
            });

            // Adiciona ao carrinho utilizando o código existente
            botao.addEventListener("click", () => {
                const produto = buscarDadosDoCard(botao);

                if (produto) {
                    adicionarAoCarrinho(produto);
                }
            });

            grade.appendChild(card);
        });

    } catch (erro) {
        console.error("Erro ao carregar os mais vendidos:", erro);
        grade.textContent = "Não foi possível carregar os destaques.";
    }
}

document.addEventListener("DOMContentLoaded", carregarLivrosMaisVendidos);
