// Central de Suporte — NextPage

document.addEventListener("DOMContentLoaded", () => {
    const token = obterTokenCliente();

    if (!token) {
        window.location.href =
            "login.html?redirect=" + encodeURIComponent("suporte.html");
        return;
    }

    carregarMeusChamados();

    document.getElementById("form-chamado")
        .addEventListener("submit", enviarChamado);
});

// Enviar novo chamado ao SQL Server
async function enviarChamado(evento) {
    evento.preventDefault();

    const botao = document.getElementById("btn-enviar");
    const aviso = document.getElementById("aviso");

    const dados = {
        titulo: document.getElementById("titulo").value.trim(),
        categoria: document.getElementById("categoria").value,
        mensagem: document.getElementById("mensagem").value.trim()
    };

    try {
        botao.disabled = true;
        aviso.textContent = "Enviando chamado...";

        const resposta = await fetch("/api/Chamado", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${obterTokenCliente()}`
            },
            body: JSON.stringify(dados)
        });

        if (!resposta.ok) {
            throw new Error(`Erro HTTP: ${resposta.status}`);
        }

        aviso.textContent = "Chamado enviado com sucesso!";
        document.getElementById("form-chamado").reset();

        await carregarMeusChamados();

    } catch (erro) {
        console.error("Erro ao enviar chamado:", erro);
        aviso.textContent = "Não foi possível enviar o chamado.";

    } finally {
        botao.disabled = false;
    }
}

// Consultar chamados do cliente autenticado
async function carregarMeusChamados() {
    const lista = document.getElementById("lista-chamados");

    try {
        const resposta = await fetch("/api/Chamado/meus", {
            headers: {
                "Authorization": `Bearer ${obterTokenCliente()}`
            }
        });

        if (!resposta.ok) {
            throw new Error(`Erro HTTP: ${resposta.status}`);
        }

        const chamados = await resposta.json();

        lista.replaceChildren();

        if (chamados.length === 0) {
            lista.textContent = "Você ainda não possui chamados.";
            return;
        }

        chamados.forEach(chamado => {
            const card = document.createElement("div");
            card.className = "chamado";

            const titulo = document.createElement("h3");
            titulo.textContent = `#${chamado.id} — ${chamado.titulo}`;

            const status = document.createElement("p");
            status.textContent = `Status: ${chamado.status}`;

            const categoria = document.createElement("p");
            categoria.textContent = `Categoria: ${chamado.categoria}`;

            const data = document.createElement("p");
            data.textContent =
                `Aberto em: ${new Date(chamado.dataAbertura).toLocaleString("pt-BR")}`;

            const mensagem = document.createElement("p");
            mensagem.className = "mensagem";
            mensagem.textContent = chamado.mensagem;

            card.append(titulo, status, categoria, data, mensagem);

            if (chamado.resposta) {
                const respostaAdmin = document.createElement("div");
                respostaAdmin.className = "resposta";

                const subtitulo = document.createElement("strong");
                subtitulo.textContent = "Resposta da NextPage:";

                const texto = document.createElement("p");
                texto.className = "mensagem";
                texto.textContent = chamado.resposta;

                respostaAdmin.append(subtitulo, texto);
                card.appendChild(respostaAdmin);
            }

            lista.appendChild(card);
        });

    } catch (erro) {
        console.error("Erro ao carregar chamados:", erro);
        lista.textContent = "Não foi possível carregar seus chamados.";
    }
}