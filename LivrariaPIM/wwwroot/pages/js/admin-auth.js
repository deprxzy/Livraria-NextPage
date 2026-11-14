
// admin-auth.js
// Autenticação do painel administrativo utilizando JWT.

const ADMIN_TOKEN_KEY = "nextpage-admin-token";

// Retorna o token armazenado na sessão.
function adminObterToken() {
    return sessionStorage.getItem(ADMIN_TOKEN_KEY);
}

// Verifica se existe um token JWT válido e não expirado.
function adminEstaLogado() {
    const token = adminObterToken();

    if (!token) return false;

    try {
        const partes = token.split(".");
        if (partes.length !== 3) return false;

        const payload = JSON.parse(
            atob(
                partes[1]
                    .replace(/-/g, "+")
                    .replace(/_/g, "/")
                    .padEnd(Math.ceil(partes[1].length / 4) * 4, "=")
            )
        );

        if (!payload.exp || payload.exp * 1000 <= Date.now()) {
            sessionStorage.removeItem(ADMIN_TOKEN_KEY);
            return false;
        }

        return true;
    } catch {
        sessionStorage.removeItem(ADMIN_TOKEN_KEY);
        return false;
    }
}

// Faz login utilizando a API ASP.NET Core.
async function adminFazerLogin(email, senha) {
    const resposta = await fetch("/api/Auth/login-funcionario", {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify({
            email: email,
            senha: senha
        })
    });

    if (!resposta.ok) {
        return false;
    }

    const dados = await resposta.json();

    if (!dados.token) {
        return false;
    }

    sessionStorage.setItem(ADMIN_TOKEN_KEY, dados.token);

    return true;
}

// Encerra a sessão administrativa.
function adminFazerLogout() {
    sessionStorage.removeItem(ADMIN_TOKEN_KEY);
    sessionStorage.removeItem("nextpage-admin-sessao");
    window.location.reload();
}

// Exibe a tela de login.
function criarOverlayLogin() {
    const overlay = document.createElement("div");
    overlay.id = "admin-login-overlay";

    overlay.innerHTML = `
    <div class="admin-login-box">
      <div class="admin-login-logo">
        Next<span>Page</span> <em>Admin</em>
      </div>

      <h2>Acesso restrito</h2>
      <p>Insira suas credenciais para continuar.</p>

      <div class="admin-login-campo">
        <label for="adm-usuario">E-mail</label>
        <input
          type="email"
          id="adm-usuario"
          placeholder="seuemail@exemplo.com"
          autocomplete="username"
        />
      </div>

      <div class="admin-login-campo">
        <label for="adm-senha">Senha</label>
        <input
          type="password"
          id="adm-senha"
          placeholder="••••••••"
          autocomplete="current-password"
        />
      </div>

      <div
        class="admin-login-erro"
        id="adm-erro"
        style="display:none;"
      >
        E-mail ou senha incorretos.
      </div>

      <button id="adm-btn-entrar">
        Entrar no painel
      </button>
    </div>
  `;

    const style = document.createElement("style");

    style.textContent = `
    #admin-login-overlay {
      position: fixed;
      inset: 0;
      background: #0f172a;
      display: flex;
      align-items: center;
      justify-content: center;
      z-index: 99999;
    }

    .admin-login-box {
      background: #1e293b;
      border: 1px solid #334155;
      border-radius: 18px;
      padding: 40px 36px;
      width: 100%;
      max-width: 400px;
      text-align: center;
      box-shadow: 0 20px 60px rgba(0,0,0,0.5);
    }

    .admin-login-logo {
      font-size: 1.5rem;
      font-weight: 800;
      color: #f8fafc;
      margin-bottom: 6px;
      letter-spacing: -0.5px;
    }

    .admin-login-logo span {
      color: #2563eb;
    }

    .admin-login-logo em {
      font-style: normal;
      font-size: 0.7rem;
      font-weight: 700;
      background: #2563eb;
      color: #fff;
      padding: 2px 8px;
      border-radius: 20px;
      vertical-align: middle;
      margin-left: 6px;
      text-transform: uppercase;
      letter-spacing: 1px;
    }

    .admin-login-box h2 {
      color: #f1f5f9;
      font-size: 1.25rem;
      margin: 18px 0 6px;
    }

    .admin-login-box p {
      color: #94a3b8;
      font-size: 0.88rem;
      margin-bottom: 28px;
    }

    .admin-login-campo {
      text-align: left;
      margin-bottom: 16px;
    }

    .admin-login-campo label {
      display: block;
      color: #cbd5e1;
      font-size: 0.82rem;
      font-weight: 600;
      margin-bottom: 6px;
    }

    .admin-login-campo input {
      width: 100%;
      padding: 11px 14px;
      background: #0f172a;
      border: 1px solid #334155;
      border-radius: 10px;
      color: #f1f5f9;
      font-size: 0.95rem;
      outline: none;
      box-sizing: border-box;
    }

    .admin-login-campo input:focus {
      border-color: #2563eb;
    }

    .admin-login-erro {
      background: #450a0a;
      border: 1px solid #7f1d1d;
      color: #fca5a5;
      border-radius: 8px;
      padding: 9px 14px;
      font-size: 0.84rem;
      margin-bottom: 16px;
    }

    #adm-btn-entrar {
      width: 100%;
      padding: 12px;
      background: #2563eb;
      color: #fff;
      border: none;
      border-radius: 10px;
      font-size: 0.95rem;
      font-weight: 700;
      cursor: pointer;
      margin-top: 4px;
    }

    #adm-btn-entrar:hover {
      background: #1d4ed8;
    }

    #adm-btn-entrar:disabled {
      opacity: 0.65;
      cursor: wait;
    }
  `;

    document.head.appendChild(style);
    document.body.appendChild(overlay);

    const campoEmail = document.getElementById("adm-usuario");
    const campoSenha = document.getElementById("adm-senha");
    const botaoEntrar = document.getElementById("adm-btn-entrar");
    const mensagemErro = document.getElementById("adm-erro");

    campoEmail.focus();

    async function tentarEntrar() {
        const email = campoEmail.value.trim();
        const senha = campoSenha.value;

        mensagemErro.style.display = "none";

        if (!email || !senha) {
            mensagemErro.textContent = "Preencha o e-mail e a senha.";
            mensagemErro.style.display = "block";
            return;
        }

        botaoEntrar.disabled = true;
        botaoEntrar.textContent = "Entrando...";

        try {
            const sucesso = await adminFazerLogin(email, senha);

            if (sucesso) {
                overlay.remove();
                style.remove();
                adicionarBotaoLogoutAdmin();

                // Atualiza os indicadores reais após o login
                if (typeof carregarTotalPedidosDashboard === "function") {
                    carregarTotalPedidosDashboard();
                }

                if (typeof carregarTotalUsuariosDashboard === "function") {
                    carregarTotalUsuariosDashboard();
                }

                if (typeof carregarRankingLivrosDashboard === "function") {
                    carregarRankingLivrosDashboard();
                }

                if (typeof carregarAtividadesRecentesDashboard === "function") {
                    carregarAtividadesRecentesDashboard();
                }
                
            } else {
                mensagemErro.textContent = "E-mail ou senha incorretos.";
                mensagemErro.style.display = "block";
                campoSenha.value = "";
                campoSenha.focus();
            }
        } catch (erro) {
            mensagemErro.textContent =
                "Não foi possível conectar ao servidor.";
            mensagemErro.style.display = "block";
            console.error("Erro no login:", erro);
        } finally {
            botaoEntrar.disabled = false;
            botaoEntrar.textContent = "Entrar no painel";
        }
    }

    botaoEntrar.addEventListener("click", tentarEntrar);

    campoSenha.addEventListener("keydown", (e) => {
        if (e.key === "Enter") tentarEntrar();
    });

    campoEmail.addEventListener("keydown", (e) => {
        if (e.key === "Enter") campoSenha.focus();
    });
}

// Adiciona o botão Sair.
function adicionarBotaoLogoutAdmin() {
    const logo = document.querySelector(".admin-logo");

    if (!logo || document.getElementById("btn-logout-admin")) {
        return;
    }

    const btn = document.createElement("button");

    btn.id = "btn-logout-admin";
    btn.textContent = "Sair";
    btn.title = "Sair do painel administrativo";

    btn.style.cssText = `
    margin-top: 8px;
    padding: 5px 14px;
    background: transparent;
    border: 1px solid #475569;
    border-radius: 8px;
    color: #94a3b8;
    font-size: 0.78rem;
    cursor: pointer;
    display: block;
    width: 100%;
  `;

    btn.addEventListener("click", adminFazerLogout);

    logo.appendChild(btn);
}

// Inicialização.
(function () {
    // Remove a sessão antiga, que era apenas simulada.
    sessionStorage.removeItem("nextpage-admin-sessao");

    if (!adminEstaLogado()) {
        document.body.style.visibility = "hidden";

        document.addEventListener("DOMContentLoaded", () => {
            document.body.style.visibility = "visible";
            criarOverlayLogin();
        });
    } else {
        document.addEventListener(
            "DOMContentLoaded",
            adicionarBotaoLogoutAdmin
        );
    }
})();
