/**
 * checkout.js — NextPage Livraria
 * ─────────────────────────────────────────────────────────────────
 * Renderização do checkout, validações de formulário, máscaras
 * de input e renderização da página de pedido confirmado.
 * Depende de: utils.js, carrinho.js
 * ─────────────────────────────────────────────────────────────────
 */

// ─── Renderização do checkout ─────────────────────────────────────

/**
 * Renderiza o resumo do pedido na sidebar do checkout.
 * Registra o evento de confirmação com validações.
 */
function renderizarCheckout() {
  const resumo = document.querySelector(".resumo-checkout");
  if (!resumo) return;

    const carrinho = lerCarrinho();

    const opcoesEntrega = document.querySelectorAll(
        '.opcoes-entrega input[type="radio"]'
    );

    const tipoEntrega = opcoesEntrega[1]?.checked
        ? "expressa"
        : "padrao";

    const { subtotal, frete, desconto, total } =
        calcularTotais(carrinho, tipoEntrega);

  resumo.innerHTML = `
    <h2>Resumo do pedido</h2>

    ${carrinho.length > 0
      ? carrinho.map(criarItemResumo).join("")
      : "<p class='checkout-vazio'>Nenhum item no carrinho.</p>"
    }

    <div class="linhas-resumo">
      <div>
        <span>Subtotal</span>
        <strong>${moeda.format(subtotal)}</strong>
      </div>
      <div>
        <span>Frete</span>
        <strong>${frete === 0 ? "Grátis" : moeda.format(frete)}</strong>
      </div>
      <div>
        <span>Desconto</span>
        <strong>- ${moeda.format(desconto)}</strong>
      </div>
    </div>

    <div class="total-checkout">
      <span>Total</span>
      <strong>${moeda.format(total)}</strong>
    </div>

    <a class="botao-confirmar-pedido ${carrinho.length === 0 ? "desabilitado" : ""}" href="pedido-confirmado.html">
      Confirmar pedido
    </a>

    <p class="mensagem-segura">Demonstração acadêmica: nenhuma cobrança real será realizada.</p>
  `;

  // Evento de confirmação do pedido
  const botaoConfirmar = resumo.querySelector(".botao-confirmar-pedido");
    botaoConfirmar?.addEventListener("click", async (evento) => {
        evento.preventDefault();
    if (carrinho.length === 0) {
      evento.preventDefault();
      mostrarMensagem("Adicione livros ao carrinho antes de finalizar.");
      return;
    }

    if (!validarFormulariosCheckout()) {
      evento.preventDefault();
      mostrarMensagem("Preencha os dados obrigatorios antes de confirmar.");
      return;
    }

    // Salva o pedido e limpa o carrinho
        // Identifica o cliente autenticado
        const usuario = obterUsuarioLogado();

        if (!usuario?.token) {
            mostrarMensagem("Faça login para finalizar sua compra.");
            return;
        }

        // Prepara os livros para enviar ao SQL Server
        const itens = carrinho.map(item => ({
            livroId: Number(String(item.id).replace("db-", "")),
            quantidade: item.quantidade
        }));

        // Verifica se todos os livros possuem ID do banco
        if (itens.some(item =>
            !Number.isInteger(item.livroId) ||
            item.livroId <= 0 ||
            !Number.isInteger(item.quantidade) ||
            item.quantidade <= 0
        )) {
            mostrarMensagem("Existem livros inválidos no carrinho.");
            return;
        }

        botaoConfirmar.style.pointerEvents = "none";
        botaoConfirmar.textContent = "Finalizando pedido...";

        try {

            const opcoesEntregaSelecionadas = document.querySelectorAll(
                '.opcoes-entrega input[type="radio"]'
            );

            const tipoEntregaSelecionada = opcoesEntregaSelecionadas[1]?.checked
                ? "expressa"
                : "padrao";

            const resposta = await fetch("/api/Pedido/finalizar", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${usuario.token}`
                },
                body: JSON.stringify({
                    itens,
                    tipoEntrega: tipoEntregaSelecionada,
                    origem: "web",
                    checkout: lerDadosCheckout()
                })
            });


            const resultado = await resposta.json();

            if (!resposta.ok) {
                mostrarMensagem(resultado.mensagem || "Erro ao finalizar pedido.");
                return;
            }

            // Guarda os dados para a página de confirmação


            const opcoesPagamento = document.querySelectorAll(
                '.metodos-pagamento input[type="radio"]'
            );

            let formaPagamento = "Cartão de crédito";

            if (opcoesPagamento[1]?.checked) {
                formaPagamento = "Pix";
            } else if (opcoesPagamento[2]?.checked) {
                formaPagamento = "Boleto";
            }

            localStorage.setItem(ORDER_KEY, JSON.stringify({
                numero: `#NP-${resultado.pedidoId}`,
                data: new Date().toLocaleDateString("pt-BR"),
                itens: carrinho,
                tipoEntrega: resultado.tipoEntrega,
                formaPagamento,
                total: resultado.total,
                frete: resultado.frete,
                subtotal,
                checkout: resultado.checkout
            }));



            // Limpa o carrinho somente após o pedido ser registrado
            localStorage.removeItem(CART_KEY);

            // Abre a página de confirmação
            window.location.href = "pedido-confirmado.html";

        } catch (erro) {
            console.error("Erro ao finalizar pedido:", erro);
            mostrarMensagem("Não foi possível conectar ao servidor.");
        } finally {
            botaoConfirmar.style.pointerEvents = "";
            botaoConfirmar.textContent = "Confirmar pedido";
        }
  });
}

// ─── Renderização do pedido confirmado ───────────────────────────

/**
 * Renderiza os detalhes do pedido na página de confirmação.
 * Lê os dados salvos pelo checkout via localStorage.
 */
function renderizarPedidoConfirmado() {
  const pagina = document.querySelector(".pagina-confirmacao");
  if (!pagina) return;

  let pedido;
  try { pedido = JSON.parse(localStorage.getItem(ORDER_KEY)); } catch { localStorage.removeItem(ORDER_KEY); }
  if (!pedido || !Array.isArray(pedido.itens) || !Number.isFinite(Number(pedido.total))) {
    pagina.replaceChildren();
    const section=document.createElement("section");section.className="detalhes-pedido";
    const title=document.createElement("h1");title.textContent="Nenhum pedido para exibir";
    const text=document.createElement("p");text.textContent="Finalize uma compra ou consulte os pedidos da sua conta.";
    const link=document.createElement("a");link.href="minha-conta.html#pedidos";link.textContent="Ver meus pedidos";
    section.append(title,text,link);pagina.append(section);return;
  }

  // Detalhes do pedido (número, data, total, etc.)
  const detalhes = pagina.querySelector(".detalhes-pedido dl");
  if (detalhes) {
    detalhes.innerHTML = `
      <div>
        <dt>Número do pedido</dt>
        <dd>${pedido.numero}</dd>
      </div>
      <div>
        <dt>Data</dt>
        <dd>${pedido.data}</dd>
      </div>

    <div>
        <dt>Pagamento (simulado)</dt>
        <dd>${pedido.formaPagamento || "Não informado"}</dd>
    </div>


    <div>
        <dt>Entrega</dt>
        <dd>
            ${pedido.tipoEntrega === "expressa"
                ? "Expressa - até 2 dias úteis"
                : "Padrão - até 5 dias úteis"}
        </dd>
    </div>

      <div>
        <dt>Total</dt>
        <dd>${moeda.format(pedido.total)}</dd>
      </div>
    `;
  }

  // Lista de livros comprados
  const lista = pagina.querySelector(".lista-livros-confirmados");
  if (lista) {
    lista.innerHTML = pedido.itens.map((item) => `
      <article>
        <img src="${item.imagem}" alt="Capa do livro ${item.titulo}">
        <div>
          <h3>${item.titulo}</h3>
          <p>${item.autor}</p>
        </div>
        <strong>${moeda.format(item.preco * item.quantidade)}</strong>
      </article>
    `).join("");
  }
}

// ─── Validações de formulário ────────────────────────────────────

/**
 * Valida todos os formulários do checkout.
 * Verifica também a validade do cartão de crédito.
 * @returns {boolean}
 */
function validarFormulariosCheckout() {
  const formularios = document.querySelectorAll(".pagina-checkout form");
  const validade    = document.querySelector(".pagina-checkout #validade");

  if (validade) {
    const ehValida = validadeCartaoEhAtualOuFutura(validade.value);
    validade.setCustomValidity(validade.disabled || ehValida ? "" : "Informe uma validade presente ou futura.");
  }

  for (const formulario of formularios) {
    if (!formulario.checkValidity()) {
      formulario.reportValidity();
      return false;
    }
  }

  return true;
}

/**
 * Verifica se a validade do cartão é presente ou futura.
 * @param {string} valor — Formato MM/AA
 * @returns {boolean}
 */
function validadeCartaoEhAtualOuFutura(valor) {
  const resultado = valor.match(/^(0[1-9]|1[0-2])\/(\d{2})$/);
  if (!resultado) return false;

  const mes          = Number(resultado[1]);
  const ano          = 2000 + Number(resultado[2]);
  const hoje = new Date();
  const dataMinima = new Date(hoje.getFullYear(), hoje.getMonth(), 1);
  const dataInformada = new Date(ano, mes - 1, 1);

  return dataInformada >= dataMinima;
}

// ─── Máscaras de input ────────────────────────────────────────────

/**
 * Remove caracteres não alfabéticos (exceto espaços) de um input.
 * @param {HTMLInputElement} input
 */
function manterSomenteLetras(input) {
  input.value = input.value.replace(/[^\p{L}\s]/gu, "");
}

/**
 * Remove não-dígitos e limita o comprimento de um input numérico.
 * @param {HTMLInputElement} input
 * @param {number} limite
 */
function manterSomenteNumeros(input, limite) {
  input.value = input.value.replace(/\D/g, "").slice(0, limite);
}

/**
 * Aplica a máscara de validade de cartão (MM/AA).
 * @param {HTMLInputElement} input
 */
function formatarValidade(input) {
  const numeros = input.value.replace(/\D/g, "").slice(0, 4);
  input.value   = numeros.length > 2 ? `${numeros.slice(0, 2)}/${numeros.slice(2)}` : numeros;
}

/**
 * Aplica a máscara de CEP (00000-000).
 * @param {HTMLInputElement} input
 */
function formatarCep(input) {
  const numeros = input.value.replace(/\D/g, "").slice(0, 8);
  input.value   = numeros.length > 5 ? `${numeros.slice(0, 5)}-${numeros.slice(5)}` : numeros;
}

/**
 * Aplica a máscara de CPF (000.000.000-00).
 * @param {HTMLInputElement} input
 */
function formatarCpf(input) {
  const numeros = input.value.replace(/\D/g, "").slice(0, 11);
  input.value   = numeros
    .replace(/^(\d{3})(\d)/, "$1.$2")
    .replace(/^(\d{3})\.(\d{3})(\d)/, "$1.$2.$3")
    .replace(/^(\d{3})\.(\d{3})\.(\d{3})(\d)/, "$1.$2.$3-$4");
}

/**
 * Valida o formato de e-mail.
 * @param {string} valor
 * @returns {boolean}
 */
function emailEhValido(valor) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(valor);
}

// ─── Configurações de eventos ─────────────────────────────────────

/**
 * Registra validações e máscaras nos campos específicos do checkout.
 */
function configurarValidacoesCheckout() {
  const pagina = document.querySelector(".pagina-checkout");
  if (!pagina) return;

  // Campos que aceitam apenas letras
  ["#nome", "#cidade", "#titular"].forEach((seletor) => {
    const input = pagina.querySelector(seletor);
    input?.addEventListener("input", () => manterSomenteLetras(input));
  });

  // Campos que aceitam apenas números com limite de caracteres
  [
    ["#numero", 12],
    ["#cartao", 16],
    ["#cvv", 3],
    ["#telefone", 11],
  ].forEach(([seletor, limite]) => {
    const input = pagina.querySelector(seletor);
    input?.addEventListener("input", () => manterSomenteNumeros(input, limite));
  });

  // CPF com máscara
  const cpf = pagina.querySelector("#cpf");
  cpf?.addEventListener("input", () => formatarCpf(cpf));

  // CEP com máscara
  const cep = pagina.querySelector("#cep");
  cep?.addEventListener("input", () => formatarCep(cep));

  // E-mail com validação customizada
  const email = pagina.querySelector("#email");
  email?.addEventListener("input", () => {
    email.setCustomValidity(
      !email.value || emailEhValido(email.value)
        ? ""
        : "Digite um e-mail valido, como nome@dominio.com."
    );
  });

  // Validade do cartão: máscara + validação no blur
  const validade = pagina.querySelector("#validade");
  validade?.addEventListener("input", () => {
    formatarValidade(validade);
    validade.setCustomValidity("");
  });

  validade?.addEventListener("blur", () => {
    if (validade.value && !validadeCartaoEhAtualOuFutura(validade.value)) {
      validade.setCustomValidity("Informe uma validade presente ou futura.");
    } else {
      validade.setCustomValidity("");
    }
  });
}

/**
 * Registra máscaras globais para campos comuns em qualquer página
 * (email, telefone, CPF, CEP — fora do checkout).
 */
function configurarMascarasGerais() {
  document.querySelectorAll("input[type='email']").forEach((email) => {
    email.addEventListener("input", () => {
      email.setCustomValidity(
        !email.value || emailEhValido(email.value)
          ? ""
          : "Digite um e-mail valido, como nome@dominio.com."
      );
    });
  });

  document.querySelectorAll("input[type='tel']").forEach((telefone) => {
    telefone.addEventListener("input", () => manterSomenteNumeros(telefone, 11));
  });

  document.querySelectorAll("input[id*='cpf']").forEach((cpf) => {
    cpf.addEventListener("input", () => formatarCpf(cpf));
  });

  document.querySelectorAll("input[id*='cep']").forEach((cep) => {
    cep.addEventListener("input", () => formatarCep(cep));
  });
}

/**
 * Configura seleção visual de opções de entrega e métodos de pagamento.
 */
function configurarOpcoesSelecionaveis() {
  document.querySelectorAll(".opcoes-entrega, .metodos-pagamento").forEach((grupo) => {
    const opcoes = grupo.querySelectorAll(".opcao-entrega, .metodo-pagamento");

    opcoes.forEach((opcao) => {
      const radio = opcao.querySelector("input[type='radio']");

      opcao.addEventListener("click", () => {
          radio.checked = true;
          if (grupo.classList.contains("opcoes-entrega")) {
              renderizarCheckout();
          }
        opcoes.forEach((item) => item.classList.remove("ativa"));
        opcao.classList.add("ativa");
      });

      radio?.addEventListener("change", () => {
        opcoes.forEach((item) => item.classList.remove("ativa"));
        opcao.classList.add("ativa");
      });
    });
  });
}


function configurarPagamentoSimulado() {
    const opcoesPagamento = document.querySelectorAll(
        '.metodos-pagamento input[type="radio"]'
    );

    const camposCartao = document.querySelectorAll(
        '#cartao, #validade, #cvv, #titular'
    );

    const formularioCartao = document.querySelector(
        '#cartao'
    )?.closest('form');

    function atualizarPagamento() {
        const cartaoSelecionado = opcoesPagamento[0]?.checked === true;

        camposCartao.forEach(campo => {
            campo.required = cartaoSelecionado;
            campo.disabled = !cartaoSelecionado;
            campo.setCustomValidity("");
        });

        if (formularioCartao) {
            formularioCartao.style.display = cartaoSelecionado
                ? ""
                : "none";
        }
    }

    opcoesPagamento.forEach(opcao => {
        opcao.addEventListener("change", atualizarPagamento);
        opcao.addEventListener("click", atualizarPagamento);
    });

    atualizarPagamento();
}



function lerDadosCheckout() {
  const value=id=>document.getElementById(id)?.value.trim()||"";
  const radios=[...document.querySelectorAll('.metodos-pagamento input[type="radio"]')];
  const method=["cartao","pix","boleto"][radios.findIndex(input=>input.checked)]||"";
  const card=value("cartao").replace(/\D/g,"");
  return {nome:value("nome"),email:value("email"),telefone:value("telefone"),cpf:value("cpf"),cep:value("cep"),rua:value("rua"),numero:value("numero"),complemento:value("complemento"),bairro:value("bairro"),cidade:value("cidade"),estado:value("estado"),metodoPagamento:method,cartaoFinal:method==="cartao"?card.slice(-4):null,parcelas:method==="cartao"?1:null};
}
document.addEventListener("DOMContentLoaded",async()=>{
  if(!document.querySelector(".pagina-checkout")||typeof obterTokenCliente!=="function"||!obterTokenCliente()) return;
  try { const response=await fetch("/api/Cliente/meu-perfil",{headers:{Authorization:`Bearer ${obterTokenCliente()}`}}); if(!response.ok) return; const data=await response.json();
    for(const id of ["nome","email","telefone"]){const input=document.getElementById(id);if(input&&!input.value) input.value=data[id]||"";}
  } catch { /* Manual entry remains available if profile loading fails. */ }
});
