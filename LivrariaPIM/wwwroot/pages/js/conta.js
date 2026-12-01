// conta.js
// Módulo principal da área "Minha Conta" da NextPage.
// Gerencia dashboard, histórico, biblioteca, favoritos, configurações e relatórios de leitura.

// ── Constantes de storage ──────────────────────────────────────────
const PEDIDOS_KEY = "nextpage-historico-pedidos";
const FAVORITOS_KEY = "nextpage-favoritos";
const LEITURA_KEY = "nextpage-leitura";
const VISTOS_KEY = "nextpage-vistos-recentemente";


// ── Favoritos ──────────────────────────────────────────────────────

function obterFavoritos() {
  return JSON.parse(localStorage.getItem(FAVORITOS_KEY) || "[]");
}

function salvarFavoritos(lista) {
  localStorage.setItem(FAVORITOS_KEY, JSON.stringify(lista));
}

function alternarFavorito(livroId) {
  const favoritos = obterFavoritos();
  const idx = favoritos.indexOf(livroId);
  if (idx === -1) {
    favoritos.push(livroId);
  } else {
    favoritos.splice(idx, 1);
  }
  salvarFavoritos(favoritos);
  return idx === -1; // true = adicionado
}

function ehFavorito(livroId) {
  return obterFavoritos().includes(livroId);
}

// ── Livros vistos recentemente ─────────────────────────────────────

function registrarLivroVisto(livroId) {
  const vistos = JSON.parse(localStorage.getItem(VISTOS_KEY) || "[]");
  const novo = [livroId, ...vistos.filter(id => id !== livroId)].slice(0, 6);
  localStorage.setItem(VISTOS_KEY, JSON.stringify(novo));
}

function obterLivrosVistos() {
  return JSON.parse(localStorage.getItem(VISTOS_KEY) || "[]");
}

// ── Helpers ────────────────────────────────────────────────────────

function obterTodosLivrosComprados(pedidos) {
  const todos = {};
  pedidos.filter(p => p.status !== "cancelado").forEach(p => p.itens.forEach(item => {
    todos[item.id] = { ...item, dataCompra: p.data, pedidoId: p.id };
  }));
  return Object.values(todos);
}

function categoriasMaisCompradas(pedidos) {
  const contagem = {};
  pedidos.filter(p => p.status !== "cancelado").forEach(p => p.itens.forEach(item => {
    contagem[item.categoria] = (contagem[item.categoria] || 0) + 1;
  }));
  return Object.entries(contagem).sort((a, b) => b[1] - a[1]);
}

function calcularNivel(quantidadeLivros) {
    const nivelNumero = Math.floor(quantidadeLivros / 3) + 1;
    const progresso = quantidadeLivros % 3;
    const xp = Math.round((progresso / 3) * 100);

    const nomes = [
        { nome: "Novo Leitor", icone: "🌱" },
        { nome: "Leitor Iniciante", icone: "📖" },
        { nome: "Leitor Frequente", icone: "⭐" },
        { nome: "Leitor Experiente", icone: "🏅" },
        { nome: "Leitor Mestre", icone: "🏆" }
    ];

    const categoria = nomes[Math.min(nivelNumero - 1, nomes.length - 1)];

    return {
        nome: `Nível ${nivelNumero} — ${categoria.nome}`,
        icone: categoria.icone,
        xp: xp,
        proximo: (nivelNumero * 3)
    };
}

function statusLabel(status) {
    const map = {
        "pendente": { texto: "Pendente", cor: "amarelo" },
        "em preparação": { texto: "Em preparação", cor: "amarelo" },
        "enviado": { texto: "Enviado", cor: "azul" },
        "entregue": { texto: "Entregue", cor: "verde" },
        "cancelado": { texto: "Cancelado", cor: "vermelho" }
    };

    return map[status?.toLowerCase()] ||
    { texto: status || "Desconhecido", cor: "cinza" };
}

function formatarMinutos(min) {
  if (min < 60) return `${min}min`;
  const h = Math.floor(min / 60);
  const m = min % 60;
  return m > 0 ? `${h}h ${m}min` : `${h}h`;
}

// ── Histórico de pedidos ───────────────────────────────────────────

function obterHistoricoPedidos() {
  const salvo = JSON.parse(localStorage.getItem(PEDIDOS_KEY) || "[]");
  const ultimo = JSON.parse(localStorage.getItem("nextpage-last-order") || "null");

  if (ultimo) {
    const jaSalvo = salvo.some(p => p.id === ultimo.numero);
    if (!jaSalvo) {
      const pedidoFormatado = {
        id: ultimo.numero,
        data: ultimo.data,
        status: "processando",
        total: ultimo.total,
        itens: (ultimo.itens || []).map(item => ({
          id: item.id,
          titulo: item.titulo,
          autor: item.autor || "",
          preco: item.preco,
          imagem: item.imagem || "",
          categoria: item.categoria || "Livro",
          quantidade: item.quantidade,
        })),
      };
      salvo.unshift(pedidoFormatado);
      localStorage.setItem(PEDIDOS_KEY, JSON.stringify(salvo));
    }
  }

  return salvo;
}

function obterHistoricoCompleto(usuario) {
    return pedidosReais;
}

// ── Renderização do painel ─────────────────────────────────────────
// Consulta o perfil real do cliente no SQL Server
async function carregarPerfilCliente() {
    const token = obterTokenCliente();

    if (!token) return;

    try {
        const resposta = await fetch("/api/Cliente/meu-perfil", {
            headers: {
                "Authorization": `Bearer ${token}`
            }
        });

        if (!resposta.ok) {
            throw new Error(`Erro HTTP: ${resposta.status}`);
        }

        const cliente = await resposta.json();

        // Atualiza as informações exibidas no perfil
        const nome = document.querySelector(".perfil-nome");
        const email = document.querySelector(".perfil-email");
        const data = document.querySelector(".perfil-data");
        const avatar = document.querySelector(".avatar-conta");

        if (nome) nome.textContent = cliente.nome;
        if (email) email.textContent = cliente.email;

        if (data) {
            const cadastro = new Date(cliente.dataCadastro);

            data.textContent = "Membro desde " +
                cadastro.toLocaleDateString("pt-BR");
        }

        if (avatar) {
            const iniciais = cliente.nome
                .split(" ")
                .filter(Boolean)
                .slice(0, 2)
                .map(parte => parte[0])
                .join("")
                .toUpperCase();

            avatar.textContent = iniciais;
        }

        // Atualiza os campos das configurações
        const campoNome = document.getElementById("config-nome");
        const campoEmail = document.getElementById("config-email");

        if (campoNome) campoNome.value = cliente.nome;
        if (campoEmail) campoEmail.value = cliente.email;

        const campoTelefone = document.getElementById("config-telefone");

        if (campoTelefone) {
            campoTelefone.value = cliente.telefone || "";
        }

        console.log("Perfil real carregado com sucesso.");

    } catch (erro) {
        console.error("Erro ao carregar perfil:", erro);
        mostrarMensagem("Não foi possível carregar os dados do perfil.");
    }
}

// Pedidos reais do cliente autenticado
let pedidosReais = [];
let avaliacoesCliente = [];

async function carregarAvaliacoesCliente() {
    const token = obterTokenCliente();

    if (!token) {
        avaliacoesCliente = [];
        return;
    }

    const resposta = await fetch("/api/Avaliacao/minhas", {
        headers: {
            Authorization: `Bearer ${token}`
        }
    });

    if (!resposta.ok) {
        throw new Error(`Erro ao carregar avaliações: HTTP ${resposta.status}`);
    }

    avaliacoesCliente = await resposta.json();
}

async function carregarPedidosReais() {
    const token = obterTokenCliente();

    if (!token) {
        throw new Error("Cliente não autenticado.");
    }

    const resposta = await fetch("/api/Pedido/meus", {
        headers: {
            "Authorization": `Bearer ${token}`
        }
    });

    if (!resposta.ok) {
        throw new Error(
            `Não foi possível carregar os pedidos. HTTP ${resposta.status}`
        );
    }

    const dados = await resposta.json();

    // Busca as informações atuais dos livros no SQL Server
    const respostaLivros = await fetch("/api/Livros");

    if (!respostaLivros.ok) {
        throw new Error("Não foi possível carregar as capas dos livros.");
    }

    const catalogo = await respostaLivros.json();

    // Organiza os livros por ID para facilitar a consulta
    const livrosPorId = new Map(
        catalogo.map(livro => [String(livro.id), livro])
    );

    pedidosReais = dados.map(pedido => ({
        id: String(pedido.id),
        data: new Date(pedido.data).toLocaleDateString("pt-BR"),
        status: pedido.status.toLowerCase(),
        total: pedido.total,
        frete: pedido.frete,
        tipoEntrega: pedido.tipoEntrega,
        checkout: pedido.checkout,

        itens: pedido.itens.map(item => {
            const livro = livrosPorId.get(String(item.livroId));

            return {
                id: String(item.livroId),
                titulo: item.titulo,
                autor: item.autor,
                preco: item.precoUnitario,
                quantidade: item.quantidade,
                categoria: item.genero,

                imagem: livro?.imagemUrl
                    ? "/" + livro.imagemUrl.replace(/^\/+/, "")
                    : "/assets/img/sem-capa.svg"
            };
        })
    }));
}
function renderizarPainel() {
  const usuario = obterUsuarioLogado();
  if (!usuario) return;

  const pedidos = obterHistoricoCompleto(usuario);
    const livros = obterTodosLivrosComprados(pedidos);

    // Conta as unidades compradas, desconsiderando pedidos cancelados
    const quantidadeLivros = pedidos
        .filter(p => p.status?.toLowerCase() !== "cancelado")
        .reduce((total, pedido) => {
            return total + pedido.itens.reduce((soma, item) => {
                return soma + Number(item.quantidade || 0);
            }, 0);
        }, 0);

  const nivel = calcularNivel(quantidadeLivros);
  const categorias = categoriasMaisCompradas(pedidos);
  const ultimoPedido = pedidos[0];
  const iniciais = usuario.nome.split(" ").map(p => p[0]).slice(0, 2).join("").toUpperCase();

  // Perfil
  document.querySelector(".avatar-conta")?.setAttribute("data-iniciais", iniciais);
  const avatarEl = document.querySelector(".avatar-conta");
  if (avatarEl) avatarEl.textContent = iniciais;
  const setTexto = (sel, val) => { const el = document.querySelector(sel); if (el) el.textContent = val; };

  setTexto(".perfil-nome", usuario.nome);
  setTexto(".perfil-email", usuario.email);
  setTexto(".perfil-nivel", `${nivel.icone} ${nivel.nome}`);
  setTexto(".perfil-data", `Membro desde ${formatarData(usuario.dataCriacao)}`);
  setTexto(".stat-pedidos", pedidos.length);
  setTexto(".stat-livros", livros.length);
  setTexto(".stat-gasto", moeda.format(pedidos.filter(p => p.status !== "cancelado").reduce((s, p) => s + p.total, 0)));

  // Barra de nível
  const barra = document.querySelector(".barra-nivel-fill");
  if (barra) barra.style.width = nivel.xp + "%";
  setTexto(".nivel-xp", `${nivel.xp}% para o próximo nível`);
    setTexto(
        ".nivel-proximo",
        `Faltam ${nivel.proximo - quantidadeLivros} livros para o próximo nível`
    );

  // Dashboard cards
  setTexto(".dash-total-compras", moeda.format(pedidos.filter(p => p.status !== "cancelado").reduce((s, p) => s + p.total, 0)));
  setTexto(".dash-livros", quantidadeLivros);
  setTexto(".dash-ultima-compra", ultimoPedido ? ultimoPedido.data : "-");
  setTexto(".dash-categoria", categorias[0]?.[0] || "-");

    renderizarHistorico(pedidos);
    renderizarVistoRecentemente();
    renderizarConfiguracoes(usuario);
    configurarNavegacaoConta();
}

function formatarData(iso) {
  if (!iso) return "-";
  const partes = iso.split("-");
  if (partes.length === 3) {
    const meses = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
    return `${partes[2]} de ${meses[parseInt(partes[1]) - 1]} de ${partes[0]}`;
  }
  return iso;
}

// ── Histórico de compras ───────────────────────────────────────────

function renderizarHistorico(pedidos) {
  const lista = document.querySelector(".lista-historico");
  if (!lista) return;

  if (!pedidos.length) {
    lista.innerHTML = `<p class="estado-vazio">Nenhum pedido realizado ainda.</p>`;
    return;
  }

  lista.innerHTML = pedidos.map(pedido => {
    const st = statusLabel(pedido.status);
    const capas = pedido.itens.slice(0, 3).map(item =>
      `<img src="${item.imagem}" alt="${item.titulo}" title="${item.titulo}">`
    ).join("");
    return `
      <article class="card-pedido" data-id="${pedido.id}">
        <div class="pedido-header">
          <div class="pedido-id-data">
            <span class="pedido-id">${pedido.id}</span>
            <span class="pedido-data">📅 ${pedido.data}</span>
          </div>
          <span class="badge-status badge-${st.cor}">${st.texto}</span>
        </div>
        <div class="pedido-capas">${capas}${pedido.itens.length > 3 ? `<span class="mais-capas">+${pedido.itens.length - 3}</span>` : ""}</div>
        <div class="pedido-footer">
          <span class="pedido-livros">${pedido.itens.length} ${pedido.itens.length === 1 ? "livro" : "livros"}</span>
          <strong class="pedido-total">${moeda.format(pedido.total)}</strong>
        </div>
        <button class="btn-ver-pedido" data-id="${pedido.id}">Ver detalhes</button>
      </article>
    `;
  }).join("");

  lista.querySelectorAll(".btn-ver-pedido").forEach(btn => {
    btn.addEventListener("click", () => {
      const id = btn.dataset.id;
      const pedido = pedidos.find(p => p.id === id);
      if (pedido) abrirModalPedido(pedido);
    });
  });
}

function abrirModalPedido(pedido) {
    const st = statusLabel(pedido.status);

    const pedidoEntregue =
        String(pedido.status).trim().toLowerCase() === "entregue";

    const modal = document.createElement("div");
    modal.className = "modal-overlay";

    modal.innerHTML = `
    <div class="modal-caixa" role="dialog" aria-modal="true">
      <div class="modal-header">
        <h3>Detalhes do Pedido</h3>
        <button class="fechar-modal" aria-label="Fechar">×</button>
      </div>
      <div class="modal-corpo">
        <div class="modal-info-pedido">
          <div><span>Pedido</span><strong>${pedido.id}</strong></div>
          <div><span>Data</span><strong>${pedido.data}</strong></div>
          <div><span>Status</span><span class="badge-status badge-${st.cor}">${st.texto}</span></div>
          <div><span>Total</span><strong>${moeda.format(pedido.total)}</strong></div>
        </div>
        <h4>Livros</h4>
        <div class="modal-livros">
          ${pedido.itens.map(item => `
            <div class="modal-item-livro">
              <img src="${item.imagem}" alt="${item.titulo}">
              <div>
                  <strong>${item.titulo}</strong>
                  <span>${item.autor}</span>
                  <span>${moeda.format(item.preco)}</span>

                  ${pedidoEntregue ? (() => {
                  const avaliacao = avaliacoesCliente.find(
                      a => Number(a.livroId) === Number(item.id)
                  );

                  return `
                    ${avaliacao ? `
                      <div class="livro-avaliacao-atual">
                        <span class="avaliacao-estrelas-salvas">
                          ${"★".repeat(avaliacao.nota)}${"☆".repeat(5 - avaliacao.nota)}
                        </span>
                        <span class="avaliacao-nota-salva">
                          ${avaliacao.nota}/5
                        </span>
                      </div>
                    ` : ""}

                    <button
                      type="button"
                      class="btn-avaliar-livro"
                      data-livro-id="${item.id}">
                      ${avaliacao ? "✏️ Editar avaliação" : "⭐ Avaliar livro"}
                    </button>
                  `;
                              })() : ""}
              </div>
            </div>
          `).join("")}
        </div>
      </div>
    </div>
  `;

  document.body.appendChild(modal);
    modal.querySelectorAll(".btn-avaliar-livro").forEach(botao => {
        botao.addEventListener("click", () => {
            const livroId = Number(botao.dataset.livroId);

            const livro = pedido.itens.find(
                item => Number(item.id) === livroId
            );

            if (!livro) return;

            abrirModalAvaliacao(livro);

            // Na próxima etapa, abriremos o formulário de avaliação.
        });
    });
  adicionarEntregaPedido(modal, pedido);
  modal.querySelector(".fechar-modal").addEventListener("click", () => modal.remove());
  modal.addEventListener("click", e => { if (e.target === modal) modal.remove(); });
}


async function abrirModalAvaliacao(livro) {
    const modal = document.createElement("div");
    modal.className = "modal-overlay modal-avaliacao-overlay";

    modal.innerHTML = `
    <div class="modal-caixa modal-avaliacao" role="dialog" aria-modal="true">
      <div class="modal-header">
        <h3>Avaliar livro</h3>
        <button type="button" class="fechar-modal" aria-label="Fechar">×</button>
      </div>

      <div class="modal-corpo">
        <h4 class="avaliacao-titulo"></h4>

        <form id="form-avaliacao">
          <label>Sua nota</label>

          <div class="avaliacao-estrelas">
            ${[1, 2, 3, 4, 5].map(n => `
              <button type="button" class="estrela-avaliacao"
                data-nota="${n}" aria-label="${n} estrelas">☆</button>
            `).join("")}
          </div>

          <p class="avaliacao-nota-texto">Selecione uma nota</p>

          <label for="comentario-avaliacao">Comentário (opcional)</label>
          <textarea id="comentario-avaliacao" maxlength="1000"
            rows="4" placeholder="O que você achou do livro?"></textarea>

          <p class="avaliacao-mensagem" role="status"></p>

          <button type="submit" class="btn-salvar-avaliacao">
            Salvar avaliação
          </button>
        </form>
      </div>
    </div>
  `;

    document.body.appendChild(modal);

    modal.querySelector(".avaliacao-titulo").textContent = livro.titulo;

    let notaSelecionada = 0;
    const estrelas = [...modal.querySelectorAll(".estrela-avaliacao")];
    const textoNota = modal.querySelector(".avaliacao-nota-texto");
    const mensagem = modal.querySelector(".avaliacao-mensagem");
    const botaoSalvar = modal.querySelector(".btn-salvar-avaliacao");

    let avaliacaoExistente = null;

    try {
        const token = obterTokenCliente();

        const resposta = await fetch("/api/Avaliacao/minhas", {
            headers: {
                Authorization: `Bearer ${token}`
            }
        });

        if (!resposta.ok) {
            throw new Error("Não foi possível consultar suas avaliações.");
        }

        const avaliacoes = await resposta.json();

        avaliacaoExistente = avaliacoes.find(
            a => Number(a.livroId) === Number(livro.id)
        );

        if (avaliacaoExistente) {
            notaSelecionada = avaliacaoExistente.nota;

            modal.querySelector("#comentario-avaliacao").value =
                avaliacaoExistente.comentario || "";

            modal.querySelector(".modal-header h3").textContent =
                "Editar avaliação";

            botaoSalvar.textContent = "Atualizar avaliação";

            atualizarEstrelas();
        }

    } catch (erro) {
        mensagem.textContent = erro.message;
        botaoSalvar.disabled = true;
    }

    function atualizarEstrelas() {
        estrelas.forEach(estrela => {
            const nota = Number(estrela.dataset.nota);
            estrela.textContent = nota <= notaSelecionada ? "★" : "☆";
            estrela.classList.toggle("ativa", nota <= notaSelecionada);
        });

        textoNota.textContent = `${notaSelecionada} de 5 estrelas`;
    }

    estrelas.forEach(estrela => {
        estrela.addEventListener("click", () => {
            notaSelecionada = Number(estrela.dataset.nota);
            atualizarEstrelas();
        });
    });

    function fechar() {
        modal.remove();
    }

    modal.querySelector(".fechar-modal").addEventListener("click", fechar);
    modal.addEventListener("click", e => {
        if (e.target === modal) fechar();
    });

    modal.querySelector("#form-avaliacao").addEventListener("submit", async e => {
        e.preventDefault();

        if (!notaSelecionada) {
            mensagem.textContent = "Selecione uma nota de 1 a 5 estrelas.";
            return;
        }

        const token = obterTokenCliente();

        if (!token) {
            mensagem.textContent = "Sua sessão expirou. Faça login novamente.";
            return;
        }

        botaoSalvar.disabled = true;
        mensagem.textContent = "Salvando avaliação...";

        try {
            const url = avaliacaoExistente
                ? `/api/Avaliacao/${avaliacaoExistente.id}`
                : "/api/Avaliacao";

            const resposta = await fetch(url, {
                method: avaliacaoExistente ? "PUT" : "POST",
                headers: {
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${token}`
                },
                body: JSON.stringify({
                    ...(avaliacaoExistente
                        ? {}
                        : { livroId: Number(livro.id) }),

                    nota: notaSelecionada,
                    comentario: modal.querySelector("#comentario-avaliacao").value.trim()
                })
            });

            const resultado = await resposta.json();

            if (!resposta.ok) {
                throw new Error(resultado.mensagem || "Erro ao salvar avaliação.");
            }

            mensagem.textContent = avaliacaoExistente
                ? "Avaliação atualizada com sucesso!"
                : "Avaliação salva com sucesso!";

            try {
                await carregarAvaliacoesCliente();
            } catch (erro) {
                console.error("Erro ao atualizar avaliações:", erro);
            }

            setTimeout(() => {
                fechar();

                const modalPedidoAberto = document.querySelector(
                    ".modal-overlay:not(.modal-avaliacao-overlay)"
                );

                if (modalPedidoAberto) {
                    modalPedidoAberto.remove();

                    const pedido = pedidosReais.find(p =>
                        p.itens.some(item => Number(item.id) === Number(livro.id))
                    );

                    if (pedido) abrirModalPedido(pedido);
                }
            }, 900);

        } catch (erro) {
            mensagem.textContent = erro.message;
        } finally {
            botaoSalvar.disabled = false;
        }
    });
}

// ── Vistos recentemente ────────────────────────────────────────────

async function renderizarVistoRecentemente() {
    const lista = document.querySelector(".lista-vistos");
    if (!lista) return;

    const vistos = JSON.parse(
        localStorage.getItem("nextpage-vistos-recentemente") || "[]"
    );

    if (!vistos.length) {
        lista.innerHTML = `
            <p class="estado-vazio">
                Nenhum livro visualizado recentemente.
            </p>
        `;
        return;
    }

    lista.innerHTML = `<p>Carregando livros recentes...</p>`;

    try {
        const resposta = await fetch("/api/Livros");

        if (!resposta.ok) {
            throw new Error(`Erro HTTP ${resposta.status}`);
        }

        const catalogo = await resposta.json();

        // Localiza os livros reais e mantém a ordem de visualização
        const livros = vistos
            .map(id => catalogo.find(
                livro => String(livro.id) === String(id)
            ))
            .filter(Boolean);

        if (!livros.length) {
            lista.innerHTML = `
                <p class="estado-vazio">
                    Nenhum livro recente disponível no catálogo.
                </p>
            `;
            return;
        }

        lista.replaceChildren();

        livros.forEach(livro => {
            const card = document.createElement("a");
            card.className = "card-visto";
            card.href = `livro.html?id=${livro.id}`;

            const imagem = document.createElement("img");
            imagem.src = livro.imagemUrl
                ? "/" + livro.imagemUrl.replace(/^\/+/, "")
                : "/assets/img/sem-capa.svg";
            imagem.alt = `Capa do livro ${livro.titulo}`;

            const informacoes = document.createElement("div");

            const titulo = document.createElement("strong");
            titulo.textContent = livro.titulo;

            const preco = document.createElement("span");
            preco.textContent = Number(livro.preco).toLocaleString("pt-BR", {
                style: "currency",
                currency: "BRL"
            });

            informacoes.append(titulo, preco);
            card.append(imagem, informacoes);
            lista.appendChild(card);
        });

    } catch (erro) {
        console.error("Erro ao carregar livros recentes:", erro);

        lista.innerHTML = `
            <p class="estado-vazio">
                Não foi possível carregar os livros recentes.
            </p>
        `;
    }
}

// ── Recomendações ──────────────────────────────────────────────────

async function renderizarRecomendacoes(pedidos) {
    const lista = document.querySelector(".lista-recomendacoes");
    if (!lista) return;

    lista.textContent = "Carregando recomendações...";

    try {
        const resposta = await fetch("/api/Livros");

        if (!resposta.ok) {
            throw new Error(`Erro HTTP ${resposta.status}`);
        }

        const catalogo = await resposta.json();

        // Desconsidera compras canceladas
        const pedidosValidos = pedidos.filter(
            pedido => pedido.status?.toLowerCase() !== "cancelado"
        );

        // Identifica os livros já comprados
        const idsComprados = new Set(
            pedidosValidos.flatMap(pedido =>
                pedido.itens.map(item => String(item.id))
            )
        );

        // Conta a preferência por gênero, considerando quantidades
        const preferencias = {};

        pedidosValidos.forEach(pedido => {
            pedido.itens.forEach(item => {
                const genero = (item.categoria || "").trim().toLowerCase();

                if (genero) {
                    preferencias[genero] =
                        (preferencias[genero] || 0) +
                        Number(item.quantidade || 0);
                }
            });
        });

        // Prioriza os gêneros mais comprados
        const recomendados = catalogo
            .filter(livro => !idsComprados.has(String(livro.id)))
            .map(livro => {
                const genero = (livro.genero?.nome || "")
                    .trim()
                    .toLowerCase();

                return {
                    ...livro,
                    pontuacao: preferencias[genero] || 0
                };
            })
            .sort((a, b) =>
                b.pontuacao - a.pontuacao ||
                a.titulo.localeCompare(b.titulo, "pt-BR")
            )
            .slice(0, 4);

        if (!recomendados.length) {
            lista.innerHTML = `
                <p class="estado-vazio">
                    Nenhum outro livro disponível para recomendar.
                </p>
            `;
            return;
        }

        lista.replaceChildren();

        recomendados.forEach(livro => {
            const card = document.createElement("a");
            card.className = "card-recomendado";
            card.href = `livro.html?id=${livro.id}`;

            const imagem = document.createElement("img");
            imagem.src = livro.imagemUrl
                ? "/" + livro.imagemUrl.replace(/^\/+/, "")
                : "/assets/img/sem-capa.svg";
            imagem.alt = `Capa do livro ${livro.titulo}`;

            const informacoes = document.createElement("div");

            const categoria = document.createElement("span");
            categoria.className = "categoria-livro";
            categoria.textContent = livro.genero?.nome || "Livros";

            const titulo = document.createElement("strong");
            titulo.textContent = livro.titulo;

            const preco = document.createElement("span");
            preco.textContent = Number(livro.preco).toLocaleString("pt-BR", {
                style: "currency",
                currency: "BRL"
            });

            informacoes.append(categoria, titulo, preco);
            card.append(imagem, informacoes);
            lista.appendChild(card);
        });

    } catch (erro) {
        console.error("Erro ao carregar recomendações:", erro);

        lista.innerHTML = `
            <p class="estado-vazio">
                Não foi possível carregar as recomendações.
            </p>
        `;
    }
}

// ── Configurações ──────────────────────────────────────────────────

function renderizarConfiguracoes(usuario) {
  const nomeInput = document.querySelector("#config-nome");
  const emailInput = document.querySelector("#config-email");
  if (nomeInput) nomeInput.value = usuario.nome;
  if (emailInput) emailInput.value = usuario.email;
}

function configurarFormConfiguracoes() {
    const form = document.querySelector(".form-configuracoes");
    if (!form) return;

    form.addEventListener("submit", async (e) => {
        e.preventDefault();

        const nome = document.querySelector("#config-nome").value.trim();
        const email = document.querySelector("#config-email").value.trim();
        const telefone = document.querySelector("#config-telefone").value.trim();
        const senhaAtual = document.querySelector("#config-senha-atual").value;
        const senhaNova = document.querySelector("#config-senha-nova").value;

        const token = obterTokenCliente();

        if (!nome || !email) {
            mostrarMensagem("Preencha nome e e-mail.");
            return;
        }

        if (!token) {
            mostrarMensagem("Sua sessão expirou. Faça login novamente.");
            return;
        }

        const botao = form.querySelector(".btn-salvar");
        botao.disabled = true;
        botao.textContent = "Salvando...";

        try {
            const resposta = await fetch("/api/Cliente/meu-perfil", {
                method: "PUT",
                headers: {
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${token}`
                },
                body: JSON.stringify({
                    nome: nome,
                    email: email,
                    telefone: telefone
                })                
            });

            const dados = await resposta.json();

            if (!resposta.ok) {
                throw new Error(dados.mensagem || "Erro ao atualizar perfil.");
            }

            // Atualiza as informações armazenadas na sessão
            const usuario = obterUsuarioLogado();
            const lembrar = !!localStorage.getItem("nextpage-usuario");

            salvarSessao({
                ...usuario,
                nome: dados.nome,
                email: dados.email
            }, lembrar);

            // Atualiza os dados exibidos na página
            // Atualiza os dados exibidos na página
            await carregarPerfilCliente();
            atualizarNavbarAuth();

            // Altera a senha somente quando os campos forem preenchidos
            if (senhaAtual || senhaNova) {

                if (!senhaAtual || !senhaNova) {
                    throw new Error("Preencha a senha atual e a nova senha.");
                }

                if (senhaNova.length < 8) {
                    throw new Error("A nova senha deve ter pelo menos 8 caracteres.");
                }

                const respostaSenha = await fetch("/api/Cliente/alterar-senha", {
                    method: "PUT",
                    headers: {
                        "Content-Type": "application/json",
                        "Authorization": `Bearer ${token}`
                    },
                    body: JSON.stringify({
                        senhaAtual: senhaAtual,
                        senhaNova: senhaNova
                    })
                });

                const textoResposta = await respostaSenha.text();

                let dadosSenha = {};

                if (textoResposta) {
                    try {
                        dadosSenha = JSON.parse(textoResposta);
                    } catch {
                        console.error("Resposta inesperada da API:", textoResposta);
                    }
                }

                console.log("Status da alteração de senha:", respostaSenha.status);

                if (!respostaSenha.ok) {
                    throw new Error(
                        dadosSenha.mensagem ||
                        `Não foi possível alterar a senha. Erro HTTP ${respostaSenha.status}.`
                    );
                }

                // Limpa os campos após a alteração
                document.querySelector("#config-senha-atual").value = "";
                document.querySelector("#config-senha-nova").value = "";

                mostrarMensagem("Perfil e senha atualizados com sucesso!");

            } else {
                mostrarMensagem("Perfil atualizado com sucesso!");
            }

        } catch (erro) {
            console.error("Erro ao atualizar perfil:", erro);
            mostrarMensagem(erro.message);
        } finally {
            botao.disabled = false;
            botao.textContent = "Salvar alterações";
        }
    });

    document.querySelector(".btn-logout-conta")
        ?.addEventListener("click", fazerLogout);
}

// ── Navegação por abas ─────────────────────────────────────────────

function configurarNavegacaoConta() {
  const abas = document.querySelectorAll(".aba-conta");
  const secoes = document.querySelectorAll(".secao-conta");

  abas.forEach(aba => {
    if (!aba.dataset.aba || aba.dataset.navegacaoConfigurada) return;
    aba.dataset.navegacaoConfigurada="true";
    aba.addEventListener("click", () => {
      const alvo = aba.dataset.aba;

      abas.forEach(a => a.classList.remove("ativa"));
      secoes.forEach(s => s.classList.remove("ativa"));

      aba.classList.add("ativa");
      document.querySelector(`.secao-conta[data-secao="${alvo}"]`)?.classList.add("ativa");
    });
  });

  // Ativa por hash na URL
  const hash = window.location.hash.replace("#", "");
  if (hash) {
    const abaHash = document.querySelector(`.aba-conta[data-aba="${hash}"]`);
    abaHash?.click();
  }
}

// ── Inicialização ──────────────────────────────────────────────────

document.addEventListener("DOMContentLoaded", async () => {
    protegerPagina();
    configurarBotoesMostrarSenha();

    const usuario = obterUsuarioLogado();
    if (!usuario) return;

    configurarFormConfiguracoes();

    try {
        await carregarPedidosReais();

        try {
            await carregarAvaliacoesCliente();
        } catch (erro) {
            console.error("Erro ao carregar avaliações:", erro);
            avaliacoesCliente = [];
        }

        const pedidos = obterHistoricoCompleto(usuario);

        renderizarPainel();
        renderizarRecomendacoes(pedidos);

        await carregarPerfilCliente();

        console.log("Pedidos reais carregados:", pedidosReais);

    } catch (erro) {
        console.error("Erro ao carregar pedidos:", erro);
        mostrarMensagem("Não foi possível carregar o histórico de pedidos.");
    }
});

function configurarBotoesMostrarSenha() {
    const campos = [
        "config-senha-atual",
        "config-senha-nova"
    ];

    campos.forEach(id => {
        const campo = document.getElementById(id);

        if (!(campo instanceof HTMLInputElement)) return;

        const botao = document.querySelector(
            `.btn-mostrar-senha[aria-label*="${id === "config-senha-atual" ? "senha atual" : "nova senha"}"]`
        );

        if (!botao) return;

        botao.addEventListener("click", () => {
            const mostrar = campo.type === "password";

            campo.type = mostrar ? "text" : "password";

            botao.setAttribute("aria-pressed", String(mostrar));

            const descricao = id === "config-senha-atual"
                ? "senha atual"
                : "nova senha";

            botao.setAttribute(
                "aria-label",
                `${mostrar ? "Ocultar" : "Mostrar"} ${descricao}`
            );

            const icone = botao.querySelector("span");

            if (icone) {
                icone.textContent = mostrar ? "🙈" : "👁";
            }
        });
    });
}


function adicionarEntregaPedido(modal, pedido) {
  const body=modal.querySelector(".modal-corpo");
  const section=document.createElement("section");section.className="pedido-entrega-dados";
  section.style.cssText="padding:16px 0;border-top:1px solid #e2e8f0;margin-top:16px";
  const heading=document.createElement("h4");heading.textContent="Entrega e pagamento";section.append(heading);
  const line=text=>{const p=document.createElement("p");p.textContent=text;section.append(p);};
  line(`Frete: ${moeda.format(pedido.frete||0)} • ${pedido.tipoEntrega==="expressa"?"Entrega expressa":"Entrega padrão"}`);
  const data=pedido.checkout;
  if(data){line(`Destinatário: ${data.nome}`);line(`${data.rua}, ${data.numero}${data.complemento?" • "+data.complemento:""}`);line(`${data.bairro} • ${data.cidade}/${data.estado} • CEP ${data.cep}`);line(`Pagamento demonstrativo: ${{cartao:"Cartão de crédito",pix:"Pix",boleto:"Boleto"}[data.metodoPagamento]||"Não informado"}${data.cartaoFinal?" • final "+data.cartaoFinal:""}`);}
  else line("Pedido antigo sem dados de endereço registrados.");
  if(["pendente","em preparação"].includes(pedido.status)){
    const cancel=document.createElement("button");cancel.className="btn-ver-pedido";cancel.type="button";cancel.textContent="Cancelar pedido";
    cancel.addEventListener("click",async()=>{
      if(!confirm(`Cancelar o pedido #${pedido.id}? Os itens voltarão ao estoque.`))return;
      cancel.disabled=true;
      try{const response=await fetch(`/api/Pedido/${pedido.id}/cancelar`,{method:"POST",headers:{Authorization:`Bearer ${obterTokenCliente()}`}});const data=await response.json();if(!response.ok)throw new Error(data.mensagem||"Não foi possível cancelar.");modal.remove();await carregarPedidosReais();renderizarPainel();mostrarMensagem(data.mensagem);}
      catch(error){mostrarMensagem(error.message);}finally{cancel.disabled=false;}
    });section.append(cancel);
  }
  body.append(section);
}
