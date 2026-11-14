document.addEventListener("DOMContentLoaded", () => {

  // Página de detalhe do livro (livro.html)
  // Pega o ?id= da URL e popula a página com os dados do catálogo
  renderizarDetalheLivroDinamico();

  // Corrige os links de categorias e coleções nas páginas que têm isso
  atualizarLinksCategorias();

  // Configura o clique nos cards e o botão "Ver detalhes"
  configurarCardsLivros();

  // Botões "Adicionar ao carrinho" em qualquer página
  configurarBotoesAdicionar();

  // Atualiza o número do carrinho no header
  atualizarContadorCarrinho();

  // Renderiza os itens do carrinho (só roda em carrinho.html)
  renderizarCarrinho();

  // Resumo e confirmação do pedido (só roda em checkout.html)
  renderizarCheckout();

  // Validações e máscaras específicas do checkout
  configurarValidacoesCheckout();

  // Opções de entrega e formas de pagamento
    configurarOpcoesSelecionaveis();
    configurarPagamentoSimulado();

  // Máscaras de campo em qualquer página (CPF, CEP, telefone, etc.)
  configurarMascarasGerais();

  // Página de pedido confirmado
  renderizarPedidoConfirmado();

});
