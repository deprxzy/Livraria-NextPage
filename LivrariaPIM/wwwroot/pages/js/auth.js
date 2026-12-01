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

function limparSessaoCliente(limparDados = false) {
  if(limparDados){for(const key of ["nextpage-cart","nextpage-last-order","nextpage-historico-pedidos"]) localStorage.removeItem(key);}
  localStorage.removeItem(AUTH_KEY);
  sessionStorage.removeItem(AUTH_KEY);
}
function obterUsuarioLogado() {
  try {
    const dados = localStorage.getItem(AUTH_KEY) || sessionStorage.getItem(AUTH_KEY);
    if (!dados) return null;
    const usuario = JSON.parse(dados);
    const parte = usuario.token?.split(".")[1];
    if (!parte) { limparSessaoCliente(true); return null; }
    const payload = JSON.parse(atob(parte.replace(/-/g,"+").replace(/_/g,"/").padEnd(Math.ceil(parte.length/4)*4,"=")));
    if (!payload.exp || payload.exp * 1000 <= Date.now()) { limparSessaoCliente(true); return null; }
    return { ...usuario, nome: usuario.nome || usuario.email?.split("@")[0] || "Cliente" };
  } catch { limparSessaoCliente(true); return null; }
}
function destinoSeguroLogin(destino) {
  try {
    const url = new URL(destino || "minha-conta.html", location.href);
    if (url.origin !== location.origin || !/^\/pages\/[a-z-]+\.html$/.test(url.pathname) || /\/(login|cadastro)\.html$/.test(url.pathname)) return "minha-conta.html";
    return url.pathname.split("/").pop() + url.search + url.hash;
  } catch { return "minha-conta.html"; }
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
  const anterior = obterUsuarioLogado();
  if (anterior && (anterior.id && usuario.id ? String(anterior.id) !== String(usuario.id) : anterior.email !== usuario.email)) {
    localStorage.removeItem("nextpage-cart");
    localStorage.removeItem("nextpage-last-order");
    localStorage.removeItem("nextpage-historico-pedidos");
  }
  limparSessaoCliente();
  const storage = lembrar ? localStorage : sessionStorage;
  storage.setItem(AUTH_KEY, JSON.stringify(usuario));
}

function fazerLogout() {
  localStorage.removeItem(AUTH_KEY);
  sessionStorage.removeItem(AUTH_KEY);
  localStorage.removeItem(SESSION_KEY);
  localStorage.removeItem("nextpage-cart");
  localStorage.removeItem("nextpage-last-order");
  localStorage.removeItem("nextpage-historico-pedidos");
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

        const perfilResposta = await fetch("/api/Cliente/meu-perfil", { headers: { Authorization: `Bearer ${dados.token}` } });
        if (!perfilResposta.ok) return false;
        const perfil = await perfilResposta.json();
        Object.assign(usuario, { id: perfil.id, nome: perfil.nome, email: perfil.email, telefone: perfil.telefone, dataCriacao: perfil.dataCadastro?.split("T")[0] });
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
    window.location.href = "login.html?redirect=" + encodeURIComponent(window.location.pathname.split("/").pop() + window.location.search + window.location.hash);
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
    const avatar = document.createElement("span"); avatar.className = "avatar-nav"; avatar.textContent = iniciais;
    const nome = document.createElement("span"); nome.className = "nome-nav"; nome.textContent = usuario.nome.split(" ")[0];
    linkLogin.replaceChildren(avatar, nome);
    linkLogin.classList.add("link-usuario-logado");
  } else {
    linkLogin.href = "login.html";
    linkLogin.textContent = "Login";
    linkLogin.classList.remove("link-usuario-logado");
  }
}

// Inicializa automaticamente
document.addEventListener("DOMContentLoaded", atualizarNavbarAuth);
