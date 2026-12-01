// ==========================================
// NextPage - Livros em destaque na página inicial
// ==========================================

async function carregarLivrosDestaque() {
    const grade = document.getElementById("livros-destaque");

    if (!grade) return;

    try {
        const resposta = await fetch("/api/Livros");

        if (!resposta.ok) {
            throw new Error(`Erro HTTP: ${resposta.status}`);
        }

        const livros = await resposta.json();

        // Exibe até 4 livros cadastrados no banco
        const destaques = livros.slice(0, 4);

        if (destaques.length === 0) {
            grade.innerHTML = `
                <p class="estado-vazio">
                    Nenhum livro disponível no momento.
                </p>
            `;
            return;
        }

        grade.innerHTML = "";

        destaques.forEach(livro => {
            const card = document.createElement("article");

            card.className = "card-livro";

            // Identificação utilizada pelo carrinho
            card.dataset.bancoId = livro.id;

            const imagem = livro.imagemUrl
                ? "/" + livro.imagemUrl.replace(/^\/+/, "")
                : "/assets/img/sem-capa.svg";
            const categoria = livro.genero?.nome || "Livro";

            const preco = Number(livro.preco).toLocaleString("pt-BR", {
                style: "currency",
                currency: "BRL"
            });

            const link = document.createElement("a");
            link.href = `livro.html?id=${encodeURIComponent(livro.id)}`;

            const capa = document.createElement("img");
            capa.src = imagem;
            capa.alt = `Capa do livro ${livro.titulo}`;
            link.appendChild(capa);

            const informacoes = document.createElement("div");
            informacoes.className = "informacoes-livro";

            const categoriaElemento = document.createElement("span");
            categoriaElemento.className = "categoria-livro";
            categoriaElemento.textContent = categoria;

            const titulo = document.createElement("h3");
            titulo.textContent = livro.titulo;

            const autor = document.createElement("p");
            autor.className = "autor-livro";
            autor.textContent = livro.autor;

            const areaPreco = document.createElement("div");
            areaPreco.className = "area-preco";

            const precoElemento = document.createElement("span");
            precoElemento.className = "preco-livro";
            precoElemento.textContent = preco;

            areaPreco.appendChild(precoElemento);

            const botao = document.createElement("button");
            botao.type = "button";
            botao.textContent = "Adicionar ao carrinho";

            informacoes.append(
                categoriaElemento,
                titulo,
                autor,
                areaPreco,
                botao
            );

            card.append(link, informacoes);
            grade.appendChild(card);
        });

        // Configura os botões dos cards recém-criados
        if (typeof configurarCardsLivros === "function") {
            configurarCardsLivros();
        }

        if (typeof configurarBotoesAdicionar === "function") {
            configurarBotoesAdicionar();
        }

    } catch (erro) {
        console.error("Erro ao carregar destaques:", erro);

        grade.innerHTML = `
            <p class="estado-vazio">
                Não foi possível carregar os livros em destaque.
            </p>
        `;
    }
}

document.addEventListener("DOMContentLoaded", carregarLivrosDestaque);
