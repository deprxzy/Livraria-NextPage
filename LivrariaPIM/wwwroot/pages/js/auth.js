// auth.js
// Módulo de autenticação da NextPage.
// Gerencia sessão, login simulado e proteção de páginas.

const AUTH_KEY = "nextpage-usuario";
const SESSION_KEY = "nextpage-sessao";

// Usuário demo para desenvolvimento
const USUARIO_DEMO = {
  id: "usr-001",
  nome: "João Silva",
  email: "joao@email.com",
  senha: "123456",
  dataCriacao: "2024-03-15",
  avatar: null,
  nivel: "Leitor Frequente",
};

// ── Funções de sessão ──────────────────────────────────────────────

function obterUsuarioLogado() {
  const dados = localStorage.getItem(AUTH_KEY) || sessionStorage.getItem(AUTH_KEY);
  return dados ? JSON.parse(dados) : null;
}

function estaLogado() {
  return obterUsuarioLogado() !== null;
}

// Retorna o token JWT do cliente autenticado
function obterTokenCliente() {
    const usuario = obterUsuarioLogado();

    if (!usuario || !usuario.token) {
        return null;
    }

    return usuario.token;
}

function salvarSessao(usuario, lembrar = false) {
  const storage = lembrar ? localStorage : sessionStorage;
  storage.setItem(AUTH_KEY, JSON.stringify(usuario));
}

function fazerLogout() {
  localStorage.removeItem(AUTH_KEY);
  sessionStorage.removeItem(AUTH_KEY);
  localStorage.removeItem(SESSION_KEY);
  window.location.href = "login.html";
}

// ── Login simulado ─────────────────────────────────────────────────

async function tentarLogin(email, senha, lembrar) {
    try {
        const resposta = await fetch("/api/Auth/login", {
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

        const usuario = {
            email: email,
            nome: email.split("@")[0],
            token: dados.token,
            lembrar: lembrar
        };

        salvarSessao(usuario, lembrar);

        return true;

    } catch (erro) {
        console.error("Erro ao realizar login:", erro);
        return false;
    }
}

// ── Cadastro simulado ──────────────────────────────────────────────

async function registrarUsuario(dados) {
    try {
        const resposta = await fetch("/api/Cliente", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                nome: dados.nome,
                email: dados.email,
                telefone: dados.telefone || "",
                senha: dados.senha
            })
        });

        const resultado = await resposta.json();

        if (!resposta.ok) {
            return {
                sucesso: false,
                mensagem: resultado.mensagem || "Erro ao cadastrar cliente."
            };
        }

        return {
            sucesso: true,
            mensagem: "Cliente cadastrado com sucesso."
        };

    } catch (erro) {
        console.error("Erro ao cadastrar cliente:", erro);

        return {
            sucesso: false,
            mensagem: "Não foi possível conectar ao servidor."
        };
    }
}

// ── Atualizar perfil ───────────────────────────────────────────────

function atualizarPerfil(campos) {
  const usuario = obterUsuarioLogado();
  if (!usuario) return false;

  const atualizado = { ...usuario, ...campos };
  const lembrar = !!localStorage.getItem(AUTH_KEY);
  salvarSessao(atualizado, lembrar);

  // Atualiza também no cadastro
  const cadastros = JSON.parse(localStorage.getItem("nextpage-cadastros") || "[]");
  const idx = cadastros.findIndex(u => u.id === usuario.id);
  if (idx !== -1) {
    cadastros[idx] = { ...cadastros[idx], ...campos };
    localStorage.setItem("nextpage-cadastros", JSON.stringify(cadastros));
  }

  return true;
}

// ── Proteção de página ─────────────────────────────────────────────

function protegerPagina() {
  if (!estaLogado()) {
    window.location.href = "login.html?redirect=" + encodeURIComponent(window.location.pathname.split("/").pop());
  }
}

// ── Navbar dinâmica ────────────────────────────────────────────────

function atualizarNavbarAuth() {
  const linkLogin = document.querySelector(".link-login");
  if (!linkLogin) return;

  if (estaLogado()) {
    const usuario = obterUsuarioLogado();
    const iniciais = usuario.nome.split(" ").map(p => p[0]).slice(0, 2).join("").toUpperCase();

    linkLogin.href = "minha-conta.html";
    linkLogin.innerHTML = `
      <span class="avatar-nav">${iniciais}</span>
      <span class="nome-nav">${usuario.nome.split(" ")[0]}</span>
    `;
    linkLogin.classList.add("link-usuario-logado");
  } else {
    linkLogin.href = "login.html";
    linkLogin.textContent = "Login";
    linkLogin.classList.remove("link-usuario-logado");
  }
}

// Inicializa automaticamente
document.addEventListener("DOMContentLoaded", atualizarNavbarAuth);
