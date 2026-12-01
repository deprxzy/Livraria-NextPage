// admin.js
// Toda a lógica do painel admin da NextPage.
// Dados simulados mas estruturados pra substituir por uma API real depois.

// ── Dados simulados ──────────────────────────────────────────────




// Pega o status atual do localStorage (pra persistir entre reloads)
let chamadosReais = [];

function obterChamados() {
    return chamadosReais;
}

async function carregarChamadosAdmin() {
    const token = adminObterToken();

    if (!token) return;

    try {
        const resposta = await fetch("/api/Chamado", {
            headers: {
                "Authorization": `Bearer ${token}`
            }
        });

        if (!resposta.ok) {
            throw new Error(`Erro HTTP: ${resposta.status}`);
        }

        const dados = await resposta.json();

        chamadosReais = dados.map(chamado => ({
            id: chamado.id,
            titulo: chamado.titulo,
            usuario: chamado.cliente?.nome || "Cliente",
            email: chamado.cliente?.email || "",
            prioridade: chamado.prioridade,
            categoria: chamado.categoria,
            data: chamado.dataAbertura,
            mensagem: chamado.mensagem,
            resposta: chamado.resposta,
            status: chamado.status
        }));

        renderizarSuporteKPIs();

        renderizarChamados(
            document.getElementById("filtro-suporte")?.value || "todos"
        );

        renderizarRelatorio();

        console.log("Chamados reais carregados:", chamadosReais);

    } catch (erro) {
        console.error("Erro ao carregar chamados:", erro);
        notificarAdmin("Não foi possível carregar os chamados.", "erro");
    }
}

// ── Navegação entre seções ───────────────────────────────────────

let chamadoAberto = null; // guarda qual chamado está no modal

function iniciarNavegacao() {
  const botoes = document.querySelectorAll(".admin-nav-item");
  const secoes = document.querySelectorAll(".admin-secao");
  const titulo  = document.getElementById("admin-titulo");
  const sub     = document.getElementById("admin-subtitulo");

  const titulos = {
      dashboard: ["Dashboard", "Visão geral da NextPage"],
      livros: ["Gerenciar livros", "Cadastre e gerencie os livros da livraria"],
      usuarios: ["Usuários", "Gerencie os usuários cadastrados"],
      pedidos: ["Pedidos", "Histórico e status de pedidos"],
      suporte: ["Suporte", "Chamados e solicitações dos clientes"],
      relatorio: ["Relatório", "Dados consolidados da plataforma"],
  };

  botoes.forEach(btn => {
    btn.addEventListener("click", () => {
      const secao = btn.dataset.secao;

      botoes.forEach(b => b.classList.remove("ativo"));
      btn.classList.add("ativo");

      secoes.forEach(s => s.classList.remove("ativa"));
      document.getElementById(`secao-${secao}`)?.classList.add("ativa");

      const [t, s] = titulos[secao] || ["", ""];
      titulo.textContent = t;
      sub.textContent    = s;

        // Carrega os pedidos reais ao abrir a seção Pedidos
        if (secao === "pedidos") {
            carregarPedidosAdmin();
        }
        if (secao === "usuarios") {
            carregarClientesAdmin();
        }
        if (secao === "dashboard") {
            carregarTotalPedidosDashboard();
            carregarTotalUsuariosDashboard();
            carregarRankingLivrosDashboard();
            carregarAtividadesRecentesDashboard();
        }
        if (secao === "relatorio") {
            carregarRelatorioReal();
        }

        if (secao === "suporte") {
    carregarChamadosAdmin();
}

      // Fecha sidebar no mobile ao navegar
      document.getElementById("sidebar").classList.remove("aberta");
    });
  });

  // Menu hamburguer no mobile
  document.getElementById("btn-menu-mobile")?.addEventListener("click", () => {
    document.getElementById("sidebar").classList.toggle("aberta");
  });
}

// ── Dashboard ───────────────────────────────────────────────────
async function carregarRankingLivrosDashboard() {
    const lista = document.getElementById("ranking-livros");
    const token = adminObterToken();

    if (!lista || !token) return;

    lista.innerHTML = "<li>Carregando ranking...</li>";

    try {
        const resposta = await fetch("/api/Pedido", {
            headers: {
                "Authorization": `Bearer ${token}`
            }
        });

        if (!resposta.ok) {
            throw new Error(`Erro HTTP: ${resposta.status}`);
        }

        const pedidos = await resposta.json();

        const contagem = new Map();

        pedidos.forEach(pedido => {
            if (pedido.status === "Cancelado") return;

            (pedido.itens || []).forEach(item => {
                const id = Number(item.livroId);
                const quantidade = Number(item.quantidade) || 0;

                if (!contagem.has(id)) {
                    contagem.set(id, {
                        titulo: item.titulo,
                        vendas: 0
                    });
                }

                contagem.get(id).vendas += quantidade;
            });
        });

        const ranking = [...contagem.values()]
            .sort((a, b) => b.vendas - a.vendas)
            .slice(0, 6);

        const medalhas = ["ouro", "prata", "bronze"];

        lista.innerHTML = "";

        ranking.forEach((livro, indice) => {
            const item = document.createElement("li");
            item.className = "ranking-item";

            const posicao = document.createElement("div");
            posicao.className =
                `ranking-pos ${medalhas[indice] || ""}`;
            posicao.textContent = indice + 1;

            const info = document.createElement("div");
            info.className = "ranking-info";

            const titulo = document.createElement("p");
            titulo.className = "ranking-titulo";
            titulo.textContent = livro.titulo;

            const categoria = document.createElement("p");
            categoria.className = "ranking-categoria";
            categoria.textContent = "Livro cadastrado";

            info.append(titulo, categoria);

            const vendas = document.createElement("span");
            vendas.className = "ranking-vendas";
            vendas.textContent =
                `${livro.vendas} venda${livro.vendas !== 1 ? "s" : ""}`;

            item.append(posicao, info, vendas);
            lista.appendChild(item);
        });

        if (ranking.length === 0) {
            lista.innerHTML = "<li>Nenhuma venda registrada.</li>";
        }

    } catch (erro) {
        console.error("Erro ao carregar ranking:", erro);
        lista.innerHTML = "<li>Não foi possível carregar o ranking.</li>";
    }
}

async function carregarAtividadesRecentesDashboard() {
    const lista = document.getElementById("atividade-lista");
    const token = adminObterToken();

    if (!lista || !token) return;

    lista.innerHTML = "<li>Carregando atividades...</li>";

    try {
        const [respostaPedidos, respostaClientes] = await Promise.all([
            fetch("/api/Pedido", {
                headers: {
                    "Authorization": `Bearer ${token}`
                }
            }),
            fetch("/api/Cliente", {
                headers: {
                    "Authorization": `Bearer ${token}`
                }
            })
        ]);

        if (!respostaPedidos.ok || !respostaClientes.ok) {
            throw new Error("Erro ao consultar atividades no servidor.");
        }

        const pedidos = await respostaPedidos.json();
        const clientes = await respostaClientes.json();

        const atividades = [];

        // Pedidos reais
        pedidos.forEach(pedido => {
            atividades.push({
                icone: "🛒",
                tipo: "pedido",
                nome: pedido.cliente?.nome || "Cliente",
                id: pedido.id,
                data: pedido.data
            });
        });

        // Cadastros reais
        clientes.forEach(cliente => {
            atividades.push({
                icone: "👤",
                tipo: "cadastro",
                nome: cliente.nome,
                data: cliente.dataCadastro
            });
        });

        // Ordena os acontecimentos mais recentes
        atividades.sort((a, b) =>
            new Date(b.data) - new Date(a.data)
        );

        const recentes = atividades.slice(0, 6);

        lista.innerHTML = "";

        recentes.forEach(atividade => {
            const item = document.createElement("li");
            item.className = "atividade-item";

            const icone = document.createElement("div");
            icone.className = "atividade-icone";
            icone.textContent = atividade.icone;

            const conteudo = document.createElement("div");

            const texto = document.createElement("p");
            texto.className = "atividade-texto";

            const nome = document.createElement("strong");
            nome.textContent = atividade.nome;

            if (atividade.tipo === "pedido") {
                texto.append(
                    nome,
                    ` realizou o pedido #${atividade.id}`
                );
            } else {
                texto.append(
                    "Novo cadastro: ",
                    nome
                );
            }

            const tempo = document.createElement("p");
            tempo.className = "atividade-tempo";

            const data = new Date(atividade.data);

            tempo.textContent = Number.isNaN(data.getTime())
                ? "Data indisponível"
                : data.toLocaleString("pt-BR", {
                    day: "2-digit",
                    month: "2-digit",
                    year: "numeric",
                    hour: "2-digit",
                    minute: "2-digit"
                });

            conteudo.append(texto, tempo);
            item.append(icone, conteudo);

            lista.appendChild(item);
        });

        if (recentes.length === 0) {
            lista.innerHTML = "<li>Nenhuma atividade registrada.</li>";
        }

    } catch (erro) {
        console.error("Erro ao carregar atividades:", erro);
        lista.innerHTML =
            "<li>Não foi possível carregar as atividades.</li>";
    }
}

function renderizarDashboard() {
    // Atualiza os indicadores de suporte
    // utilizando os chamados carregados da API.
    renderizarSuporteKPIs();

    // Busca os chamados atualizados no SQL Server.
    carregarChamadosAdmin();
}

async function carregarTotalPedidosDashboard() {
    const elemento = document.getElementById("kpi-pedidos");
    const token = adminObterToken();

    if (!elemento || !token) return;

    try {
        const resposta = await fetch("/api/Pedido", {
            headers: {
                "Authorization": `Bearer ${token}`
            }
        });

        if (!resposta.ok) {
            throw new Error(`Erro HTTP: ${resposta.status}`);
        }

        const pedidos = await resposta.json();

        elemento.textContent = pedidos.length;

        // Calcula o faturamento dos pedidos reais
        const faturamento = pedidos
            .filter(pedido => pedido.status !== "Cancelado")
            .reduce((total, pedido) => total + Number(pedido.total), 0);

        // Calcula a quantidade real de livros vendidos
        const livrosVendidos = pedidos
            .filter(pedido => pedido.status !== "Cancelado")
            .reduce((total, pedido) => {
                const quantidade = (pedido.itens || [])
                    .reduce((soma, item) => soma + Number(item.quantidade), 0);

                return total + quantidade;
            }, 0);

        // Atualiza o indicador do Dashboard
        document.getElementById("kpi-livros").textContent = livrosVendidos;

        // Exibe o faturamento em reais
        document.getElementById("kpi-receita").textContent =
            faturamento.toLocaleString("pt-BR", {
                style: "currency",
                currency: "BRL"
            });

        console.log("Total real de pedidos:", pedidos.length);

    } catch (erro) {
        console.error("Erro ao carregar total de pedidos:", erro);
        elemento.textContent = "—";
    }
}

async function carregarTotalUsuariosDashboard() {
    const elemento = document.getElementById("kpi-usuarios");
    const token = adminObterToken();

    if (!elemento || !token) return;

    try {
        const resposta = await fetch("/api/Cliente", {
            headers: {
                "Authorization": `Bearer ${token}`
            }
        });

        if (!resposta.ok) {
            throw new Error(`Erro HTTP: ${resposta.status}`);
        }

        const clientes = await resposta.json();

        elemento.textContent = clientes.length;
        console.log("Indicador atualizado para:", elemento.textContent);

        console.log("Total real de usuários:", clientes.length);

    } catch (erro) {
        console.error("Erro ao carregar usuários:", erro);
        elemento.textContent = "—";
    }
}
// ── Usuários ────────────────────────────────────────────────────
let clientesReais = [];

async function carregarClientesAdmin() {
    const token = adminObterToken();

    if (!token) return;

    try {
        const resposta = await fetch("/api/Cliente", {
            headers: {
                "Authorization": `Bearer ${token}`
            }
        });

        if (!resposta.ok) {
            throw new Error(`Erro HTTP: ${resposta.status}`);
        }

        clientesReais = await resposta.json();

        const respostaPedidos = await fetch("/api/Pedido", {
            headers: {
                "Authorization": `Bearer ${token}`
            }
        });

        if (!respostaPedidos.ok) {
            throw new Error(`Erro ao carregar pedidos: ${respostaPedidos.status}`);
        }

        const pedidosReais = await respostaPedidos.json();

        clientesReais.forEach(cliente => {
            cliente.quantidadePedidos = pedidosReais.filter(pedido =>
                Number(pedido.cliente?.id) === Number(cliente.id) &&
                pedido.status !== "Cancelado"
            ).length;
        });

        renderizarUsuarios(
            document.getElementById("busca-usuarios")?.value || ""
        );

        console.log("Clientes reais carregados:", clientesReais.length);

    } catch (erro) {
        console.error("Erro ao carregar clientes:", erro);
    }
}
async function alterarStatusCliente(idCliente) {
    const cliente = clientesReais.find(c =>
        Number(c.id) === Number(idCliente)
    );

    if (!cliente) {
        alert("Cliente não encontrado.");
        return;
    }

    const novoStatus = !cliente.ativo;

    const acao = novoStatus ? "ativar" : "desativar";

    const confirmar = await new Promise(resolve => {
        document.getElementById("modal-confirmar-cliente")?.remove();

        const modal = document.createElement("div");
        modal.id = "modal-confirmar-cliente";

        modal.style.cssText = `
        position: fixed;
        inset: 0;
        background: rgba(0, 0, 0, 0.7);
        display: flex;
        align-items: center;
        justify-content: center;
        z-index: 99999;
        padding: 20px;
    `;

        modal.innerHTML = `
        <div style="
            background: #1e293b;
            color: #f8fafc;
            padding: 30px;
            border-radius: 14px;
            width: 100%;
            max-width: 420px;
            text-align: center;
            box-shadow: 0 20px 60px rgba(0,0,0,0.4);
        ">
            <h2 style="margin-bottom: 14px;">
                Confirmar alteração
            </h2>

            <p id="mensagem-confirmacao-cliente" style="
                color: #cbd5e1;
                line-height: 1.6;
                margin-bottom: 26px;
            "></p>

            <div style="
                display: flex;
                justify-content: center;
                gap: 12px;
            ">
                <button id="cancelar-status-cliente" type="button" style="
                    background: #475569;
                    color: white;
                    border: none;
                    padding: 11px 20px;
                    border-radius: 8px;
                    cursor: pointer;
                    font-weight: 600;
                ">
                    Cancelar
                </button>

                <button id="confirmar-status-cliente" type="button" style="
                    background: ${novoStatus ? "#16a34a" : "#dc2626"};
                    color: white;
                    border: none;
                    padding: 11px 20px;
                    border-radius: 8px;
                    cursor: pointer;
                    font-weight: 600;
                ">
                    ${novoStatus ? "Ativar" : "Desativar"}
                </button>
            </div>
        </div>
    `;

        document.body.appendChild(modal);

        document.getElementById("mensagem-confirmacao-cliente")
            .textContent = `Deseja realmente ${acao} o cliente ${cliente.nome}?`;

        function fechar(resultado) {
            modal.remove();
            resolve(resultado);
        }

        document.getElementById("cancelar-status-cliente")
            .addEventListener("click", () => fechar(false));

        document.getElementById("confirmar-status-cliente")
            .addEventListener("click", () => fechar(true));

        modal.addEventListener("click", evento => {
            if (evento.target === modal) {
                fechar(false);
            }
        });
    });

    if (!confirmar) return;

    try {
        const resposta = await fetch(
            `/api/Cliente/${cliente.id}/status`,
            {
                method: "PATCH",
                headers: {
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${adminObterToken()}`
                },
                body: JSON.stringify({
                    ativo: novoStatus
                })
            }
        );

        if (!resposta.ok) {
            throw new Error(`Erro HTTP: ${resposta.status}`);
        }

        notificarAdmin(
            novoStatus
                ? "Cliente ativado com sucesso!"
                : "Cliente desativado com sucesso!"
        );

        await carregarClientesAdmin();

    } catch (erro) {
        console.error("Erro ao alterar status:", erro);
        alert("Não foi possível alterar o status do cliente.");
    }
}
function abrirDetalhesCliente(idCliente) {
    const cliente = clientesReais.find(c =>
        Number(c.id) === Number(idCliente)
    );

    if (!cliente) {
        alert("Cliente não encontrado.");
        return;
    }

    // Impede a abertura de várias janelas
    document.getElementById("modal-detalhes-cliente")?.remove();

    const dataCadastro = cliente.dataCadastro
        ? new Date(cliente.dataCadastro).toLocaleDateString("pt-BR")
        : "Não informada";

    const status = cliente.ativo ? "Ativo" : "Inativo";

    // Evita interpretar dados do cliente como código HTML
    const escapar = valor => String(valor ?? "Não informado")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");

    const modal = document.createElement("div");
    modal.id = "modal-detalhes-cliente";

    modal.style.cssText = `
        position: fixed;
        inset: 0;
        background: rgba(0, 0, 0, 0.65);
        display: flex;
        justify-content: center;
        align-items: center;
        z-index: 99999;
        padding: 20px;
    `;

    modal.innerHTML = `
        <div style="
            background: #1e293b;
            color: #f8fafc;
            padding: 30px;
            border-radius: 14px;
            width: 100%;
            max-width: 460px;
            box-shadow: 0 15px 50px rgba(0,0,0,0.4);
        ">
            <h2 style="margin-bottom: 20px;">
                Detalhes do Cliente
            </h2>

            <p><strong>ID:</strong> ${escapar(cliente.id)}</p>
            <p><strong>Nome:</strong> ${escapar(cliente.nome)}</p>
            <p><strong>E-mail:</strong> ${escapar(cliente.email)}</p>
            <p><strong>Telefone:</strong> ${escapar(cliente.telefone)}</p>
            <p><strong>Data de cadastro:</strong> ${escapar(dataCadastro)}</p>
            <p><strong>Pedidos realizados:</strong> ${escapar(cliente.quantidadePedidos ?? 0)}</p>
            <p><strong>Status:</strong> ${escapar(status)}</p>

            <button id="fechar-detalhes-cliente" style="
                margin-top: 24px;
                width: 100%;
                padding: 12px;
                background: #2563eb;
                color: white;
                border: none;
                border-radius: 8px;
                cursor: pointer;
                font-weight: 600;
            ">
                Fechar
            </button>
        </div>
    `;

    document.body.appendChild(modal);

    document.getElementById("fechar-detalhes-cliente")
        .addEventListener("click", () => modal.remove());

    modal.addEventListener("click", evento => {
        if (evento.target === modal) {
            modal.remove();
        }
    });
}
function renderizarUsuarios(filtro = "") {
    const tbody = document.getElementById("tbody-usuarios");
    const vazio = document.getElementById("vazio-usuarios");

    if (!tbody) return;

    const termo = textoNormalizado(filtro);

    const filtrados = clientesReais.filter(cliente =>
        textoNormalizado(cliente.nome || "").includes(termo) ||
        textoNormalizado(cliente.email || "").includes(termo)
    );

    tbody.innerHTML = filtrados.map(cliente => {
        const data = cliente.dataCadastro
            ? new Date(cliente.dataCadastro).toLocaleDateString("pt-BR")
            : "—";

        const status = cliente.ativo ? "Ativo" : "Inativo";

        return `
            <tr>
                <td>${cliente.nome}</td>
                <td>${cliente.email}</td>
                <td>Cliente</td>
                <td>${data}</td>
                <td>${cliente.quantidadePedidos ?? "—"}</td>
                <td>${status}</td>
                <td>
                    <button
                        type="button"
                        onclick="abrirDetalhesCliente(${Number(cliente.id)})"
                        style="
                            background: #2563eb;
                            color: white;
                            border: none;
                            border-radius: 6px;
                            padding: 8px 12px;
                            cursor: pointer;
                            font-weight: 600;
                        "
                    >
                        Ver detalhes
                    </button>
                    <button
                        type="button"
                        onclick="alterarStatusCliente(${Number(cliente.id)})"
                        style="
                            background: ${cliente.ativo ? "#dc2626" : "#16a34a"};
                            color: white;
                            border: none;
                            border-radius: 6px;
                            padding: 8px 12px;
                            margin-left: 6px;
                            cursor: pointer;
                            font-weight: 600;
                        "
                    >
                        ${cliente.ativo ? "Desativar" : "Ativar"}
                    </button>
                </td>
                            </tr>
                        `;
    }).join("");

    vazio?.classList.toggle("oculto", filtrados.length > 0);
}

function iniciarBuscaUsuarios() {
  document.getElementById("busca-usuarios")?.addEventListener("input", function () {
    renderizarUsuarios(this.value);
  });
}

// ── Pedidos ─────────────────────────────────────────────────────

async function carregarPedidosAdmin() {
    const tbody = document.getElementById("tbody-pedidos");
    const token = adminObterToken();

    if (!tbody) return;

    tbody.innerHTML = `
        <tr>
            <td colspan="6">Carregando pedidos...</td>
        </tr>
    `;

    if (!token) {
        tbody.innerHTML = `
            <tr>
                <td colspan="6">Faça login como administrador.</td>
            </tr>
        `;
        return;
    }

    try {
        const resposta = await fetch("/api/Pedido", {
            headers: {
                "Authorization": `Bearer ${token}`
            }
        });

        if (!resposta.ok) {
            throw new Error(`Erro HTTP: ${resposta.status}`);
        }

        const pedidos = await resposta.json();

        console.log("Pedidos reais do SQL Server:", pedidos);

        if (pedidos.length === 0) {
            tbody.innerHTML = `
        <tr>
            <td colspan="6">Nenhum pedido encontrado.</td>
        </tr>
    `;
            return;
        }

        tbody.innerHTML = "";

        pedidos.forEach(pedido => {
            const linha = document.createElement("tr");

            const dados = [
                `#${pedido.id}`,
                pedido.cliente?.nome || "Cliente não identificado",
                `${(pedido.itens||[]).reduce((s,i)=>s+Number(i.quantidade||0),0)} livro(s)`,
                Number(pedido.total).toLocaleString("pt-BR", {
                    style: "currency",
                    currency: "BRL"
                }),
                new Date(pedido.data).toLocaleDateString("pt-BR"),
                pedido.status
            ];

            // Preenche as informações do pedido
            dados.forEach(valor => {
                const celula = document.createElement("td");
                celula.textContent = valor;
                linha.appendChild(celula);
            });

            // Cria a coluna de ações
            const celulaAcoes = document.createElement("td");

            // Cria o botão Alterar status
            const botaoStatus = document.createElement("button");
            botaoStatus.type = "button";
            botaoStatus.className = "btn-acao ver";
            botaoStatus.textContent = "Alterar status";

            // Clique no botão
            botaoStatus.addEventListener("click", () => {

                // Cria a janela dentro do site
                const overlay = document.createElement("div");

                overlay.style.cssText = `
        position: fixed;
        inset: 0;
        background: rgba(0, 0, 0, 0.6);
        display: flex;
        align-items: center;
        justify-content: center;
        z-index: 9999;
        padding: 20px;
    `;

                const janela = document.createElement("div");

                janela.style.cssText = `
        background: white;
        padding: 30px;
        border-radius: 12px;
        width: 100%;
        max-width: 420px;
        box-shadow: 0 10px 40px rgba(0,0,0,0.2);
    `;

                janela.innerHTML = `
        <h2 style="margin-bottom: 10px;">
            Alterar status do pedido #${pedido.id}
        </h2>

        <p style="margin-bottom: 20px;">
            Status atual:
            <strong id="status-atual-pedido"></strong>
        </p>

        <label for="novo-status-pedido">
            Novo status
        </label>

        <select id="novo-status-pedido"
                style="width:100%; padding:12px; margin-top:8px;
                       margin-bottom:25px; border-radius:8px;
                       border:1px solid #ccc;">

            <option value="Pendente">Pendente</option>
            <option value="Em preparação">Em preparação</option>
            <option value="Enviado">Enviado</option>
            <option value="Entregue">Entregue</option>
            <option value="Cancelado">Cancelado</option>

        </select>

        <div style="display:flex; justify-content:flex-end; gap:10px;">
            <button type="button" class="btn-acao" id="cancelar-status-pedido">
                Cancelar
            </button>

            <button type="button" id="salvar-status-pedido"
                style="
                background-color: #2563eb;
                color: #ffffff;
                border: none;
                padding: 12px 20px;
                border-radius: 8px;
                font-size: 14px;
                font-weight: 600;
                cursor: pointer;
                opacity: 1;
                visibility: visible;
                display: inline-block;
                ">
                Salvar status
            </button>
        </div>
    `;

            overlay.appendChild(janela);
            document.body.appendChild(overlay);

            // Mostra o status atual
            janela.querySelector("#status-atual-pedido").textContent = pedido.status;

            // Seleciona automaticamente o status atual
            const select = janela.querySelector("#novo-status-pedido");
            select.value = pedido.status;

            // Botão cancelar
            janela.querySelector("#cancelar-status-pedido")
                .addEventListener("click", () => {
                    overlay.remove();
                });

            // Fechar clicando fora da janela
            overlay.addEventListener("click", (evento) => {
                if (evento.target === overlay) {
                    overlay.remove();
                }
            });

            // Botão salvar (integraremos com a API na próxima etapa)
            // Salva o novo status no SQL Server
            janela.querySelector("#salvar-status-pedido")
                .addEventListener("click", async () => {

                    const novoStatus = select.value;
                    const botaoSalvar = janela.querySelector("#salvar-status-pedido");
                    const token = adminObterToken();

                    if (!token) {
                        notificarAdmin("Sessão expirada. Faça login novamente.", "erro");
                        return;
                    }

                    botaoSalvar.disabled = true;
                    botaoSalvar.textContent = "Salvando...";

                    try {
                        const resposta = await fetch(`/api/Pedido/${pedido.id}/status`, {
                            method: "PATCH",
                            headers: {
                                "Content-Type": "application/json",
                                "Authorization": `Bearer ${token}`
                            },
                            body: JSON.stringify({
                                status: novoStatus
                            })
                        });

                        if (resposta.status === 401) {
                            throw new Error("Sessão expirada. Faça login novamente.");
                        }

                        if (resposta.status === 403) {
                            throw new Error("Você não tem permissão para alterar pedidos.");
                        }

                        if (!resposta.ok) {
                            throw new Error(`Erro ao atualizar status. HTTP ${resposta.status}`);
                        }

                        overlay.remove();

                        notificarAdmin(
                            `Pedido #${pedido.id} atualizado para "${novoStatus}"!`,
                            "sucesso"
                        );

                        // Atualiza a tabela com os dados reais do banco
                        await carregarPedidosAdmin();

                        // Mantém o filtro selecionado
                        document.getElementById("filtro-status-pedido")
                            .dispatchEvent(new Event("change"));

                    } catch (erro) {
                        console.error("Erro ao atualizar pedido:", erro);

                        notificarAdmin(erro.message, "erro");

                    } finally {
                        botaoSalvar.disabled = false;
                        botaoSalvar.textContent = "Salvar status";
                    }
                });
        });

        // Adiciona o botão à tabela
            const detalhes=document.createElement("button");
            detalhes.type="button";detalhes.className="btn-acao ver";detalhes.textContent="Ver detalhes";
            detalhes.addEventListener("click",()=>abrirDetalhesPedidoAdmin(pedido));
            celulaAcoes.appendChild(detalhes);
            botaoStatus.disabled=pedido.status === "Cancelado";
        celulaAcoes.appendChild(botaoStatus);
        linha.appendChild(celulaAcoes);

        // Adiciona o pedido à tabela
        tbody.appendChild(linha);
    });

    } catch (erro) {
        console.error("Erro ao carregar pedidos:", erro);

        tbody.innerHTML = `
            <tr>
                <td colspan="6">Não foi possível carregar os pedidos.</td>
            </tr>
        `;
    }
}

function iniciarFiltroPedidos() {
    document.getElementById("filtro-status-pedido")
        ?.addEventListener("change", function () {

            const filtro = this.value;
            const linhas = document.querySelectorAll("#tbody-pedidos tr");

            linhas.forEach(linha => {
                const status = linha.cells[5]?.textContent.trim();

                if (filtro === "todos" || status === filtro) {
                    linha.style.display = "";
                } else {
                    linha.style.display = "none";
                }
            });
        });
}

// ── Suporte ─────────────────────────────────────────────────────

function renderizarSuporteKPIs() {
  const chamados  = obterChamados();
  const aberto    = chamados.filter(c => c.status === "aberto").length;
  const andamento = chamados.filter(c => c.status === "andamento").length;
  const resolvido = chamados.filter(c => c.status === "resolvido").length;

  document.getElementById("suporte-aberto").textContent    = aberto;
  document.getElementById("suporte-andamento").textContent = andamento;
  document.getElementById("suporte-resolvido").textContent = resolvido;
  document.getElementById("badge-suporte").textContent     = aberto;
  document.getElementById("kpi-chamados").textContent      = aberto;
}

function renderizarChamados(filtro = "todos") {
  const chamados  = obterChamados();
  const lista     = document.getElementById("chamados-lista");

  const filtrados = filtro === "todos"
    ? chamados
    : chamados.filter(c => c.status === filtro);

  lista.innerHTML = filtrados.map(c => `
    <div class="chamado-item" data-id="${c.id}">
      <div class="chamado-prioridade ${c.prioridade}" title="Prioridade ${c.prioridade}"></div>
      <div class="chamado-info">
        <p class="chamado-titulo">${c.titulo}</p>
        <p class="chamado-sub">${c.usuario} · ${c.categoria}</p>
      </div>
      <div class="chamado-meta">
        <span class="status-badge ${c.status}">${c.status === "andamento" ? "em andamento" : c.status}</span>
        <span class="chamado-data">${new Date(c.data).toLocaleDateString("pt-BR")}</span>
      </div>
    </div>
  `).join("");

    lista.querySelectorAll(".chamado-item").forEach(item => {
        item.addEventListener("click", () => {
            const id = Number(item.dataset.id);

            const chamado = obterChamados().find(c =>
                Number(c.id) === id
            );

            if (chamado) {
                abrirModalChamado(chamado);
            }
        });
    });
}

function iniciarFiltroSupporte() {
  document.getElementById("filtro-suporte")?.addEventListener("change", function () {
    renderizarChamados(this.value);
  });
}

// ── Modal de chamado ─────────────────────────────────────────────

function abrirModalChamado(chamado) {
  chamadoAberto = chamado;

  document.getElementById("modal-chamado-titulo").textContent = chamado.id + " — " + chamado.titulo;
  document.getElementById("modal-status-select").value = chamado.status;

  document.getElementById("modal-chamado-body").innerHTML = `
    <div class="modal-linha"><strong>Usuário</strong><span>${chamado.usuario}</span></div>
    <div class="modal-linha"><strong>E-mail</strong><span>${chamado.email}</span></div>
    <div class="modal-linha"><strong>Categoria</strong><span>${chamado.categoria}</span></div>
    <div class="modal-linha"><strong>Prioridade</strong><span>${chamado.prioridade}</span></div>
    <div class="modal-linha"><strong>Data</strong><span>${new Date(chamado.data).toLocaleDateString("pt-BR")}</span></div>
    <div class="modal-linha"><strong>Status atual</strong><span><span class="status-badge ${chamado.status}">${chamado.status}</span></span></div>
    <div class="modal-mensagem">${chamado.mensagem}</div>

        <div style="margin-top: 20px;">
            <label for="resposta-chamado" style="
                display: block;
                font-weight: 600;
                margin-bottom: 8px;
            ">
                Resposta do administrador
            </label>

            <textarea
                id="resposta-chamado"
                rows="5"
                placeholder="Digite aqui a resposta para o cliente..."
                style="
                    width: 100%;
                    padding: 12px;
                    border: 1px solid #ccc;s
                    border-radius: 8px;
                    resize: vertical;
                    box-sizing: border-box;
                    font-family: inherit;
                "
            ></textarea>
        </div>
          `;

  document.getElementById("resposta-chamado").value =
    chamado.resposta || "";

  document.getElementById("modal-chamado").classList.remove("oculto");
}

function iniciarModal() {
  document.getElementById("modal-fechar")?.addEventListener("click", () => {
    document.getElementById("modal-chamado").classList.add("oculto");
    chamadoAberto = null;
  });

  document.getElementById("modal-chamado")?.addEventListener("click", (e) => {
    if (e.target === e.currentTarget) {
      e.currentTarget.classList.add("oculto");
      chamadoAberto = null;
    }
  });

    document.getElementById("btn-salvar-status")?.addEventListener("click", async () => {
        if (!chamadoAberto) return;

        const novoStatus = document.getElementById("modal-status-select").value;
        const token = adminObterToken();
        const botao = document.getElementById("btn-salvar-status");

        if (!token) {
            notificarAdmin("Faça login como administrador.", "erro");
            return;
        }

        try {
            botao.disabled = true;
            botao.textContent = "Salvando...";

            const resposta = await fetch(
                `/api/Chamado/${chamadoAberto.id}/responder`,
                {
                    method: "PATCH",
                    headers: {
                        "Content-Type": "application/json",
                        "Authorization": `Bearer ${token}`
                    },
                    body: JSON.stringify({
                        status: novoStatus,
                        resposta: document.getElementById("resposta-chamado").value.trim() || null
                    })
                }
            );

            if (!resposta.ok) {
                throw new Error(`Erro HTTP: ${resposta.status}`);
            }

            document.getElementById("modal-chamado").classList.add("oculto");
            chamadoAberto = null;

            await carregarChamadosAdmin();

            notificarAdmin("Chamado atualizado com sucesso!", "sucesso");

        } catch (erro) {
            console.error("Erro ao atualizar chamado:", erro);
            notificarAdmin("Não foi possível atualizar o chamado.", "erro");

        } finally {
            botao.disabled = false;
            botao.textContent = "Salvar status";
        }
    });
}

// ── Relatório ────────────────────────────────────────────────────
async function carregarRelatorioReal() {
    const token = adminObterToken();
    const tbody = document.getElementById("tbody-relatorio");

    if (!token || !tbody) return;

    try {
        const resposta = await fetch("/api/Pedido", {
            headers: {
                "Authorization": `Bearer ${token}`
            }
        });

        if (!resposta.ok) {
            throw new Error(`Erro HTTP: ${resposta.status}`);
        }

        const pedidos = await resposta.json();

        // Busca os clientes reais cadastrados no SQL Server
        const respostaClientes = await fetch("/api/Cliente", {
            headers: {
                "Authorization": `Bearer ${token}`
            }
        });

        if (!respostaClientes.ok) {
            throw new Error(`Erro ao carregar clientes: ${respostaClientes.status}`);
        }

        const clientes = await respostaClientes.json();

        // Busca os chamados reais do SQL Server
        const respostaChamados = await fetch("/api/Chamado", {
            headers: {
                "Authorization": `Bearer ${token}`
            }
        });

        if (!respostaChamados.ok) {
            throw new Error(`Erro ao carregar chamados: ${respostaChamados.status}`);
        }

        const chamados = await respostaChamados.json();

        // Busca os livros cadastrados e seus gêneros
        const respostaLivros = await fetch("/api/Livros");

        if (!respostaLivros.ok) {
            throw new Error(`Erro ao carregar livros: ${respostaLivros.status}`);
        }

        const livros = await respostaLivros.json();

        // Relaciona os livros aos seus respectivos gêneros
        const mapaLivros = new Map(
            livros.map(livro => [
                Number(livro.id),
                livro.genero?.nome || "Outros"
            ])
        );

        // Calcula os exemplares vendidos por gênero
        const vendasPorCategoria = {};

        pedidos.forEach(pedido => {
            if (pedido.status === "Cancelado") return;

            (pedido.itens || []).forEach(item => {
                const categoria = mapaLivros.get(Number(item.livroId)) || "Outros";

                vendasPorCategoria[categoria] =
                    (vendasPorCategoria[categoria] || 0) +
                    Number(item.quantidade || 0);
            });
        });

        // Ordena as categorias por quantidade vendida
        const categoriasOrdenadas = Object.entries(vendasPorCategoria)
            .sort((a, b) => b[1] - a[1]);

        const maiorQuantidade = Math.max(
            1,
            ...categoriasOrdenadas.map(([, quantidade]) => quantidade)
        );

        // Atualiza o gráfico com dados reais
        const listaCategorias = document.getElementById("relatorio-categorias");

        if (listaCategorias) {
            listaCategorias.innerHTML = categoriasOrdenadas.length
                ? categoriasOrdenadas.map(([categoria, quantidade]) => `
            <li class="categoria-item">
                <span class="categoria-nome"></span>
                <div class="categoria-barra-wrap">
                    <div class="categoria-barra"
                         style="width:${Math.round((quantidade / maiorQuantidade) * 100)}%">
                    </div>
                </div>
                <span class="categoria-total">${quantidade}</span>
            </li>
        `).join("")
                : "<li>Nenhuma venda registrada.</li>";

            categoriasOrdenadas.forEach(([categoria], indice) => {
                listaCategorias.querySelectorAll(".categoria-nome")[indice]
                    .textContent = categoria;
            });
        }

        console.log("Pedidos carregados para o relatório:", pedidos.length);

        // Agrupa os pedidos reais por mês
        const meses = {};

        pedidos.forEach(pedido => {
            const data = new Date(pedido.data);

            if (Number.isNaN(data.getTime())) return;

            const chave = `${data.getFullYear()}-${String(data.getMonth() + 1).padStart(2, "0")}`;

            if (!meses[chave]) {
                meses[chave] = {
                    mes: data.toLocaleDateString("pt-BR", {
                        month: "long",
                        year: "numeric"
                    }),
                    pedidos: 0,
                    livros: 0,
                    receita: 0
                };
            }

            // Pedidos cancelados não entram nos totais de vendas
            if (pedido.status === "Cancelado") return;

            meses[chave].pedidos++;

            meses[chave].receita += Number(pedido.total) || 0;

            (pedido.itens || []).forEach(item => {
                meses[chave].livros += Number(item.quantidade) || 0;
            });
        });

        // Agrupa os chamados pelo mês de abertura
        chamados.forEach(chamado => {
            const data = new Date(chamado.dataAbertura);

            if (Number.isNaN(data.getTime())) return;

            const chave = `${data.getFullYear()}-${String(data.getMonth() + 1).padStart(2, "0")}`;

            if (!meses[chave]) {
                meses[chave] = {
                    mes: data.toLocaleDateString("pt-BR", {
                        month: "long",
                        year: "numeric"
                    }),
                    pedidos: 0,
                    livros: 0,
                    receita: 0
                };
            }

            meses[chave].chamados = (meses[chave].chamados || 0) + 1;

            if (chamado.status === "resolvido") {
                meses[chave].resolvidos = (meses[chave].resolvidos || 0) + 1;
            }
        });

        // Agrupa os novos clientes pelo mês de cadastro
        clientes.forEach(cliente => {
            const data = new Date(cliente.dataCadastro);

            if (Number.isNaN(data.getTime())) return;

            const chave = `${data.getFullYear()}-${String(data.getMonth() + 1).padStart(2, "0")}`;

            if (!meses[chave]) {
                meses[chave] = {
                    mes: data.toLocaleDateString("pt-BR", {
                        month: "long",
                        year: "numeric"
                    }),
                    pedidos: 0,
                    livros: 0,
                    receita: 0
                };
            }

            meses[chave].novosUsuarios =
                (meses[chave].novosUsuarios || 0) + 1;
        });        

        // Organiza os meses do mais recente para o mais antigo
        const relatorioMensal = Object.entries(meses)
            .sort((a, b) => b[0].localeCompare(a[0]))
            .map(([, dados]) => dados);

        // Exibe os dados reais na tabela
        tbody.innerHTML = relatorioMensal.map(m => `
            <tr>
                <td><strong>${m.mes}</strong></td>
                <td>${m.novosUsuarios || 0}</td>
                <td>${m.pedidos}</td>
                <td>${m.livros}</td>
                <td><strong>${m.receita.toLocaleString("pt-BR", {
                    style: "currency",
                    currency: "BRL"
                })}</strong></td>
                <td>${m.chamados || 0}</td>
                <td>${m.resolvidos || 0}</td>
            </tr>
        `).join("");

        if (relatorioMensal.length === 0) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="7" style="text-align:center;">
                        Nenhum pedido encontrado.
                    </td>
                </tr>
            `;
        }

    } catch (erro) {
        console.error("Erro ao carregar relatório:", erro);
    }
}

function renderizarRelatorio() {

  // Indicadores de suporte
  const chamados   = obterChamados();
  const total      = chamados.length;
  const resolvidos = chamados.filter(c => c.status === "resolvido").length;
    const taxaRes = total > 0
        ? Math.round((resolvidos / total) * 100)
        : 0;
  const abertos    = chamados.filter(c => c.status === "aberto").length;

  document.getElementById("indicadores-suporte").innerHTML = `
    <div class="indicador-item">
      <span class="indicador-label">Total de chamados</span>
      <span class="indicador-valor">${total}</span>
    </div>
    <div class="indicador-item">
      <span class="indicador-label">Resolvidos</span>
      <span class="indicador-valor bom">${resolvidos}</span>
    </div>
    <div class="indicador-item">
      <span class="indicador-label">Em aberto</span>
      <span class="indicador-valor ${abertos > 3 ? "ruim" : "atencao"}">${abertos}</span>
    </div>
    <div class="indicador-item">
      <span class="indicador-label">Taxa de resolução</span>
      <span class="indicador-valor ${taxaRes >= 70 ? "bom" : taxaRes >= 40 ? "atencao" : "ruim"}">${taxaRes}%</span>
    </div>
    <div class="indicador-item">
      <span class="indicador-label">Prioridade alta em aberto</span>
      <span class="indicador-valor ${chamados.filter(c => c.prioridade === "alta" && c.status !== "resolvido").length > 0 ? "ruim" : "bom"}">${chamados.filter(c => c.prioridade === "alta" && c.status !== "resolvido").length}</span>
    </div>
  `;
}

// ── Exportar CSV ─────────────────────────────────────────────────

function iniciarExportarCSV() {
    document.getElementById("btn-exportar")?.addEventListener("click", async () => {
        const botao = document.getElementById("btn-exportar");
        const textoOriginal = botao.textContent;

        try {
            botao.disabled = true;
            botao.textContent = "Exportando...";

            // Atualiza os dados reais do relatório
            await carregarRelatorioReal();

            const tabela = document.getElementById("tbody-relatorio");

            if (!tabela) {
                throw new Error("Tabela do relatório não encontrada.");
            }

            const linhas = [
                ["Mês", "Novos usuários", "Pedidos", "Livros vendidos",
                    "Receita", "Chamados", "Resolvidos"]
            ];

            // Lê os dados reais exibidos na tabela
            tabela.querySelectorAll("tr").forEach(tr => {
                const colunas = [...tr.querySelectorAll("td")];

                if (colunas.length !== 7) return;

                linhas.push(
                    colunas.map(td => td.textContent.trim())
                );
            });

            if (linhas.length === 1) {
                throw new Error("Não há dados para exportar.");
            }

            // Formata os dados para CSV
            const csv = linhas.map(linha =>
                linha.map(valor =>
                    `"${String(valor).replace(/"/g, '""')}"`
                ).join(";")
            ).join("\r\n");

            const blob = new Blob(
                ["\uFEFF" + csv],
                { type: "text/csv;charset=utf-8;" }
            );

            const url = URL.createObjectURL(blob);
            const link = document.createElement("a");

            link.href = url;
            link.download = "relatorio-nextpage.csv";

            document.body.appendChild(link);
            link.click();
            link.remove();

            URL.revokeObjectURL(url);

            notificarAdmin(
                "Relatório exportado com sucesso!",
                "sucesso"
            );

        } catch (erro) {
            console.error("Erro ao carregar relatório:", erro);
            throw erro;

        } finally {
            botao.disabled = false;
            botao.textContent = textoOriginal;
        }
    });
}

// ── Data no header ───────────────────────────────────────────────

function exibirData() {
  const agora = new Date();
  const opts  = { weekday: "long", day: "2-digit", month: "long", year: "numeric" };
  document.getElementById("admin-data").textContent =
    agora.toLocaleDateString("pt-BR", opts);
}

// ── Inicialização ────────────────────────────────────────────────

document.addEventListener("DOMContentLoaded", () => {
  exibirData();
  iniciarNavegacao();
  carregarLivrosAdmin();
  iniciarFormularioLivros();
  carregarGenerosFormulario();

  document.getElementById("form-cadastro-livro")
    ?.addEventListener("submit", salvarLivro);

    renderizarDashboard();
    // Atualiza o total real após a autenticação estar disponível
    // Aguarda o token do administrador ficar disponível
    async function iniciarIndicadoresDashboard() {
        for (let tentativa = 0; tentativa < 20; tentativa++) {

            if (adminObterToken()) {
                await Promise.all([
                    carregarTotalPedidosDashboard(),
                    carregarTotalUsuariosDashboard(),
                    carregarRankingLivrosDashboard(),
                    carregarAtividadesRecentesDashboard()
                ]);

                return;
            }

            // Aguarda 200 milissegundos antes de tentar novamente
            await new Promise(resolve => setTimeout(resolve, 200));
        }
    }

  iniciarIndicadoresDashboard();
  renderizarUsuarios();
  iniciarBuscaUsuarios();
  // carregarPedidosAdmin();
  iniciarFiltroPedidos();
  renderizarSuporteKPIs();
  renderizarChamados();
  iniciarFiltroSupporte();
  renderizarRelatorio();
  iniciarModal();
  iniciarExportarCSV();
});

// ── Gerenciamento de livros ───────────────────────────────────────

async function carregarLivrosAdmin() {
    const tbody = document.getElementById("tbody-livros");

    if (!tbody) return;

    tbody.innerHTML = `
        <tr>
            <td colspan="7">Carregando livros...</td>
        </tr>
    `;

    try {
        const resposta = await fetch("/api/Livros");

        if (!resposta.ok) {
            throw new Error(`Erro HTTP: ${resposta.status}`);
        }

        const livros = await resposta.json();

        tbody.innerHTML = "";

        if (livros.length === 0) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="7">Nenhum livro cadastrado.</td>
                </tr>
            `;
            return;
        }

        livros.forEach(livro => {
            const linha = document.createElement("tr");

            const valores = [
                livro.id,
                livro.titulo,
                livro.autor,
                livro.genero?.nome || "Sem gênero",
                Number(livro.preco).toLocaleString("pt-BR", {
                    style: "currency",
                    currency: "BRL"
                }),
                livro.estoque
            ];

            valores.forEach(valor => {
                const celula = document.createElement("td");
                celula.textContent = valor;
                linha.appendChild(celula);
            });

            const acoes = document.createElement("td");

            const editar = document.createElement("button");
            editar.type = "button";
            editar.className = "btn-acao ver";
            editar.textContent = "Editar";
            editar.disabled = false;

            editar.addEventListener("click", () => {
                livroEmEdicaoId = livro.id;

                const formulario = document.getElementById("card-cadastro-livro");
                formulario.hidden = false;

                // Preenche os dados existentes do livro
                document.getElementById("livro-titulo").value = livro.titulo;
                document.getElementById("livro-autor").value = livro.autor;
                document.getElementById("livro-genero").value = livro.generoId;
                document.getElementById("livro-preco").value = livro.preco;
                document.getElementById("livro-estoque").value = livro.estoque;
                // Carrega as informações adicionais do livro
                document.getElementById("livro-editora").value = livro.editora || "";
                document.getElementById("livro-paginas").value = livro.numeroPaginas ?? "";
                document.getElementById("livro-idioma").value = livro.idioma || "";
                document.getElementById("livro-formato").value = livro.formato || "";
                document.getElementById("livro-ano").value = livro.anoPublicacao ?? "";

                // Carrega a descrição cadastrada
                document.getElementById("livro-descricao").value = livro.descricao || "";

                // Limpa a seleção anterior de arquivo
                document.getElementById("livro-imagem").value = "";

                // Exibe a capa atual do livro
                const preview = document.getElementById("imagem-preview");

                if (livro.imagemUrl) {
                    preview.src = "/" + livro.imagemUrl.replace(/^\/+/, "");
                    preview.style.display = "block";
                } else {
                    preview.removeAttribute("src");
                    preview.style.display = "none";
                }

                formulario.scrollIntoView({ behavior: "smooth" });
            });

            const excluir = document.createElement("button");
            excluir.type = "button";
            excluir.className = "btn-acao bloquear";
            excluir.textContent = "Excluir";
            excluir.disabled = false;

            excluir.addEventListener("click", async () => {
                const confirmado = await confirmarExclusaoLivro(livro.titulo);

                if (!confirmado) return;

                const token = adminObterToken();

                if (!token) {
                    alert("Sua sessão expirou. Faça login novamente.");
                    return;
                }

                excluir.disabled = true;

                try {
                    const resposta = await fetch(`/api/Livros/${livro.id}`, {
                        method: "DELETE",
                        headers: {
                            "Authorization": `Bearer ${token}`
                        }
                    });

                    if (resposta.status === 401) {
                        throw new Error("Sessão expirada. Faça login novamente.");
                    }

                    if (resposta.status === 403) {
                        throw new Error("Você não tem permissão para excluir livros.");
                    }

                    if (!resposta.ok) {
                        const dadosErro=await resposta.json().catch(()=>({}));
                        throw new Error(dadosErro.mensagem || `Erro ao excluir livro: HTTP ${resposta.status}`);
                    }

                    notificarAdmin("Livro excluído com sucesso!", "sucesso");
                    await carregarLivrosAdmin();

                } catch (erro) {
                    console.error("Erro ao excluir livro:", erro);
                    notificarAdmin(erro.message, "erro");
                    excluir.disabled = false;
                }
            });

            acoes.append(editar, excluir);
            linha.appendChild(acoes);
            tbody.appendChild(linha);
        });

    } catch (erro) {
        console.error("Erro ao carregar livros:", erro);

        tbody.innerHTML = `
            <tr>
                <td colspan="7">
                    Não foi possível carregar os livros do banco.
                </td>
            </tr>
        `;
    }
}
function iniciarFormularioLivros() {
    const btnNovo = document.getElementById("btn-novo-livro");
    const btnCancelar = document.getElementById("btn-cancelar-livro");
    const formulario = document.getElementById("card-cadastro-livro");

    if (!btnNovo || !btnCancelar || !formulario) {
        console.error("Elementos do formulário de livros não encontrados.");
        return;
    }

    const imagemInput=document.getElementById("livro-imagem");
    const preview=document.getElementById("imagem-preview");
    let previaUrl;
    imagemInput?.addEventListener("change",()=>{
        const file=imagemInput.files[0];
        if(previaUrl){URL.revokeObjectURL(previaUrl);previaUrl=null;}
        if(!file)return;
        if(!["image/jpeg","image/png","image/webp"].includes(file.type)||file.size>5*1024*1024){imagemInput.value="";notificarAdmin("Selecione JPG, PNG ou WebP de até 5 MB.","erro");return;}
        previaUrl=URL.createObjectURL(file);preview.src=previaUrl;preview.style.display="block";
    });
    btnNovo.addEventListener("click", () => {
        preview.removeAttribute("src");preview.style.display="none";

        livroEmEdicaoId = null;

        document.getElementById("form-cadastro-livro").reset();
        document.getElementById("mensagem-cadastro-livro").textContent = "";

        formulario.hidden = false;
    });

    btnCancelar.addEventListener("click", () => {
        livroEmEdicaoId = null;

        document.getElementById("form-cadastro-livro").reset();
        document.getElementById("mensagem-cadastro-livro").textContent = "";

        formulario.hidden = true;
    });
}

async function carregarGenerosFormulario() {
    const select = document.getElementById("livro-genero");

    if (!select) return;

    select.innerHTML = '<option value="">Carregando gêneros...</option>';

    try {
        const resposta = await fetch("/api/Genero");

        if (!resposta.ok) {
            throw new Error(`Erro HTTP: ${resposta.status}`);
        }

        const generos = await resposta.json();

        select.innerHTML = '<option value="">Selecione um gênero</option>';

        generos.forEach(genero => {
            const option = document.createElement("option");

            option.value = genero.id;
            option.textContent = genero.nome;

            select.appendChild(option);
        });

    } catch (erro) {
        console.error("Erro ao carregar gêneros:", erro);
        select.innerHTML = '<option value="">Erro ao carregar gêneros</option>';
    }
}

let livroEmEdicaoId = null;

async function salvarLivro(evento) {
    evento.preventDefault();

    const formulario = document.getElementById("form-cadastro-livro");
    const mensagem = document.getElementById("mensagem-cadastro-livro");
    const botaoSalvar = formulario.querySelector('button[type="submit"]');
    const paginasValor = document.getElementById("livro-paginas").value;
    const anoValor = document.getElementById("livro-ano").value;

    const livro = {
        titulo: document.getElementById("livro-titulo").value.trim(),
        autor: document.getElementById("livro-autor").value.trim(),
        generoId: Number(document.getElementById("livro-genero").value),
        preco: Number(document.getElementById("livro-preco").value),
        estoque: Number(document.getElementById("livro-estoque").value),

        // Informações adicionais
        editora: document.getElementById("livro-editora").value.trim(),
        numeroPaginas: paginasValor === "" ? null : Number(paginasValor),
        idioma: document.getElementById("livro-idioma").value.trim(),
        formato: document.getElementById("livro-formato").value,
        anoPublicacao: anoValor === "" ? null : Number(anoValor),

        // Descrição e capa
        descricao: document.getElementById("livro-descricao").value.trim(),
        imagemUrl: null
    };

    const arquivoCapa = document.getElementById("livro-imagem")?.files[0] || null;

    mensagem.textContent = "";
    mensagem.style.color = "";

    if (
        !livro.titulo ||
        !livro.autor ||
        !livro.generoId ||
        !Number.isFinite(livro.preco) ||
        livro.preco < 0 ||
        !Number.isInteger(livro.estoque) ||
        livro.estoque < 0
    ) {
        mensagem.textContent = "Preencha corretamente todos os campos.";
        mensagem.style.color = "#dc2626";
        return;
    }

    const token = adminObterToken();

    if (!token) {
        mensagem.textContent = "Sua sessão expirou. Faça login novamente.";
        mensagem.style.color = "#dc2626";
        return;
    }

    botaoSalvar.disabled = true;
    botaoSalvar.textContent = "Salvando...";

    try {
        const editando = livroEmEdicaoId !== null;

        if (arquivoCapa) {
            const dadosImagem = new FormData();
            dadosImagem.append("arquivo", arquivoCapa);

            const respostaImagem = await fetch("/api/Livros/upload-capa", {
                method: "POST",
                headers: {
                    "Authorization": `Bearer ${token}`
                },
                body: dadosImagem
            });

            if (!respostaImagem.ok) {
                throw new Error(
                    `Não foi possível enviar a capa. HTTP ${respostaImagem.status}`
                );
            }

            const resultadoImagem = await respostaImagem.json();

            livro.imagemUrl = resultadoImagem.imagemUrl;
        }

        console.log("Livro em edição:", livroEmEdicaoId);
        console.log("Método utilizado:", editando ? "PUT" : "POST");
        console.log("Dados enviados para a API:", JSON.stringify(livro, null, 2));

        const resposta = await fetch(
            editando ? `/api/Livros/${livroEmEdicaoId}` : "/api/Livros",
            {
                method: editando ? "PUT" : "POST",
                headers: {
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${token}`
                },
                body: JSON.stringify(livro)
            }
        );

        if (resposta.status === 401) {
            throw new Error("Sessão expirada. Saia e entre novamente.");
        }

        if (resposta.status === 403) {
            throw new Error("Você não tem permissão para cadastrar livros.");
        }

        if (!resposta.ok) {
            throw new Error(`Não foi possível salvar o livro. HTTP ${resposta.status}`);
        }

        mensagem.textContent = editando
            ? "Livro atualizado com sucesso!"
            : "Livro cadastrado com sucesso!";

        mensagem.style.color = "#16a34a";

        formulario.reset();
        livroEmEdicaoId = null;

        await carregarLivrosAdmin();

    } catch (erro) {
        console.error("Erro ao cadastrar livro:", erro);
        mensagem.textContent = erro.message;
        mensagem.style.color = "#dc2626";
    } finally {
        botaoSalvar.disabled = false;
        botaoSalvar.textContent = "Salvar livro";
    }
}


function confirmarExclusaoLivro(titulo) {
    return new Promise((resolve) => {
        const overlay = document.createElement("div");

        overlay.className = "overlay-exclusao-livro";

        overlay.innerHTML = `
            <div class="modal-exclusao-livro" role="dialog"
                 aria-modal="true" aria-labelledby="titulo-exclusao">
                <div class="icone-exclusao">🗑️</div>

                <h2 id="titulo-exclusao">Excluir livro?</h2>

                <p>
                    Tem certeza de que deseja excluir
                    <strong id="nome-livro-exclusao"></strong>?
                </p>

                <span>Esta ação não poderá ser desfeita.</span>

                <div class="acoes-exclusao">
                    <button type="button" id="cancelar-exclusao">
                        Cancelar
                    </button>

                    <button type="button" id="confirmar-exclusao">
                        Sim, excluir
                    </button>
                </div>
            </div>
        `;

        document.body.appendChild(overlay);

        overlay.querySelector("#nome-livro-exclusao").textContent = titulo;

        const cancelar = overlay.querySelector("#cancelar-exclusao");
        const confirmar = overlay.querySelector("#confirmar-exclusao");

        function finalizar(resultado) {
            document.removeEventListener("keydown", aoPressionarTecla);
            overlay.remove();
            resolve(resultado);
        }

        function aoPressionarTecla(evento) {
            if (evento.key === "Escape") finalizar(false);
        }

        cancelar.addEventListener("click", () => finalizar(false));
        confirmar.addEventListener("click", () => finalizar(true));

        overlay.addEventListener("click", (evento) => {
            if (evento.target === overlay) finalizar(false);
        });

        document.addEventListener("keydown", aoPressionarTecla);
        cancelar.focus();
    });
}

function notificarAdmin(mensagem, tipo = "sucesso") {
    document.querySelector(".notificacao-admin")?.remove();

    const notificacao = document.createElement("div");
    notificacao.className = `notificacao-admin ${tipo}`;
    notificacao.textContent = mensagem;

    document.body.appendChild(notificacao);

    setTimeout(() => notificacao.remove(), 3500);
}

function abrirDetalhesPedidoAdmin(pedido) {
  const overlay=document.createElement("div");overlay.className="detalhes-pedido-admin";
  overlay.style.cssText="position:fixed;inset:0;z-index:10000;background:#0008;display:grid;place-items:center;padding:20px";
  const dialog=document.createElement("section");dialog.setAttribute("role","dialog");dialog.setAttribute("aria-modal","true");
  dialog.style.cssText="background:white;color:#172554;padding:24px;border-radius:14px;width:min(680px,100%);max-height:85vh;overflow:auto";
  const title=document.createElement("h2");title.textContent=`Pedido #${pedido.id}`;dialog.append(title);
  const line=text=>{const p=document.createElement("p");p.textContent=text;dialog.append(p);};
  line(`Cliente: ${pedido.cliente?.nome||"Não informado"} • ${pedido.cliente?.email||""}`);
  line(`Status: ${pedido.status}`);line(`Total: ${moeda.format(pedido.total)} • Frete: ${moeda.format(pedido.frete||0)}`);
  const data=pedido.checkout;
  if(data){line(`Destinatário: ${data.nome} • ${data.telefone}`);line(`${data.rua}, ${data.numero}${data.complemento?" • "+data.complemento:""}`);line(`${data.bairro} • ${data.cidade}/${data.estado} • CEP ${data.cep}`);line(`Pagamento demonstrativo: ${{cartao:"Cartão de crédito",pix:"Pix",boleto:"Boleto"}[data.metodoPagamento]||"Não informado"}${data.cartaoFinal?" • final "+data.cartaoFinal:""}`);}
  else line("Este pedido antigo não possui endereço registrado.");
  for(const item of pedido.itens||[])line(`${item.titulo}: ${item.quantidade} × ${moeda.format(item.precoUnitario)}`);
  const close=document.createElement("button");close.type="button";close.className="btn-acao";close.textContent="Fechar";close.addEventListener("click",()=>overlay.remove());dialog.append(close);
  overlay.append(dialog);overlay.addEventListener("click",event=>{if(event.target===overlay)overlay.remove();});overlay.addEventListener("keydown",event=>{if(event.key==="Escape")overlay.remove();});document.body.append(overlay);close.focus();
}
