// catalogo.js
// Aqui ficam todos os dados dos livros e as funções pra buscar por eles.
// Depende de: utils.js (criarId)

// Array com todos os livros da loja

const LIVROS_CATALOGO = [
  {
    id: "clean-code",
    titulo: "Clean Code",
    autor: "Robert C. Martin",
    categoria: "Programação",
    preco: 79.9,
    imagem: "assets/img/clean-code.jpg",
    parcelamento: "ou 2x de R$ 39,95 sem juros",
    avaliacao: "4.9",
    avaliacoes: "245 avaliações de clientes",
    badge: "Mais vendido",
    editora: "Alta Books",
    paginas: "425 páginas",
    idioma: "Português",
    formato: "Capa comum",
    descricao: "Um guia essencial para escrever código mais claro, organizado e fácil de manter. Indicado para desenvolvedores que querem melhorar a qualidade dos próprios projetos.",
    sobre: [
      "Clean Code apresenta princípios, práticas e exemplos para transformar código confuso em código legível.",
      "O livro mostra como nomear variáveis, organizar funções, evitar duplicação, escrever testes e construir sistemas mais fáceis de evoluir.",
    ],
  },
  {
    id: "entendendo-algoritmos",
    titulo: "Entendendo Algoritmos",
    autor: "Aditya Bhargava",
    categoria: "Tecnologia",
    preco: 64.9,
    imagem: "assets/img/algoritmos.jpg",
    parcelamento: "ou 2x de R$ 32,45 sem juros",
    avaliacao: "4.8",
    avaliacoes: "198 avaliações de clientes",
    badge: "Popular",
    editora: "Novatec",
    paginas: "264 páginas",
    idioma: "Português",
    formato: "Capa comum",
    descricao: "Introdução visual e acessível aos principais algoritmos, ideal para fortalecer lógica e resolver problemas com mais segurança.",
    sobre: [
      "A obra explica busca, ordenação, recursão, grafos e outros conceitos com linguagem simples.",
      "É uma ótima escolha para quem quer aprender algoritmos sem começar por uma abordagem excessivamente teórica.",
    ],
  },
  {
    id: "python-fluente",
    titulo: "Python Fluente",
    autor: "Luciano Ramalho",
    categoria: "Python",
    preco: 89.9,
    imagem: "assets/img/python-fluente.jpg",
    parcelamento: "ou 3x de R$ 29,97 sem juros",
    avaliacao: "4.9",
    avaliacoes: "176 avaliações de clientes",
    badge: "Novo",
    editora: "Novatec",
    paginas: "792 páginas",
    idioma: "Português",
    formato: "Capa comum",
    descricao: "Obra avançada para quem quer dominar recursos modernos da linguagem Python e escrever programas mais expressivos.",
    sobre: [
      "Python Fluente aprofunda coleções, funções, classes, protocolos, concorrência e idiomatismos da linguagem.",
      "É recomendado para quem já conhece Python e quer escrever código mais elegante e profissional.",
    ],
  },
  {
    id: "arquitetura-limpa",
    titulo: "Arquitetura Limpa",
    autor: "Robert C. Martin",
    categoria: "Back-end",
    preco: 72.9,
    imagem: "assets/img/arquitetura-limpa.jpg",
    parcelamento: "ou 2x de R$ 36,45 sem juros",
    avaliacao: "4.8",
    avaliacoes: "221 avaliações de clientes",
    badge: "Destaque",
    editora: "Alta Books",
    paginas: "432 páginas",
    idioma: "Português",
    formato: "Capa comum",
    descricao: "Apresenta princípios de arquitetura de software para criar sistemas mais organizados, testáveis e preparados para evoluir.",
    sobre: [
      "O livro discute limites, dependências, componentes e decisões arquiteturais duradouras.",
      "É uma leitura útil para desenvolvedores que querem pensar além da implementação imediata.",
    ],
  },
  {
    id: "habitos-atomicos",
    titulo: "Hábitos Atômicos",
    autor: "James Clear",
    categoria: "Desenvolvimento pessoal",
    preco: 59.9,
    imagem: "assets/img/habitos-atomicos.png",
    parcelamento: "ou 2x de R$ 29,95 sem juros",
    avaliacao: "4.9",
    avaliacoes: "310 avaliações de clientes",
    badge: "Destaque",
    editora: "Alta Life",
    paginas: "320 páginas",
    idioma: "Português",
    formato: "Capa comum",
    descricao: "Livro sobre construção de hábitos consistentes, melhoria contínua e pequenas mudanças com grande impacto no dia a dia.",
    sobre: [
      "A obra mostra como sistemas, ambiente e repetição ajudam a transformar comportamentos.",
      "É indicada para quem quer melhorar rotina, foco, produtividade e disciplina pessoal.",
    ],
  },
  {
    id: "o-hobbit",
    titulo: "O Hobbit",
    autor: "J.R.R. Tolkien",
    categoria: "Fantasia",
    preco: 49.9,
    imagem: "assets/img/o-hobbit.png",
    parcelamento: "ou 2x de R$ 24,95 sem juros",
    avaliacao: "4.9",
    avaliacoes: "287 avaliações de clientes",
    badge: "Clássico",
    editora: "HarperCollins",
    paginas: "336 páginas",
    idioma: "Português",
    formato: "Capa comum",
    descricao: "Aventura de fantasia clássica com jornada, descoberta e personagens marcantes em um universo rico e imaginativo.",
    sobre: [
      "Bilbo Bolseiro parte em uma jornada inesperada ao lado de anões e do mago Gandalf.",
      "A narrativa combina aventura, humor, fantasia e a construção de um mundo literário inesquecível.",
    ],
  },
  {
    id: "pai-rico-pai-pobre",
    titulo: "Pai Rico Pai Pobre",
    autor: "Robert Kiyosaki",
    categoria: "Negócios",
    preco: 39.9,
    imagem: "assets/img/pai-rico-pai-pobre.png",
    parcelamento: "ou 2x de R$ 19,95 sem juros",
    avaliacao: "4.7",
    avaliacoes: "192 avaliações de clientes",
    badge: "Popular",
    editora: "Alta Books",
    paginas: "336 páginas",
    idioma: "Português",
    formato: "Capa comum",
    descricao: "Introdução popular à educação financeira, mentalidade sobre dinheiro, ativos, passivos e independência financeira.",
    sobre: [
      "O livro compara diferentes formas de pensar sobre trabalho, renda e patrimônio.",
      "É uma leitura introdutória para quem quer repensar hábitos financeiros e planejamento pessoal.",
    ],
  },
  {
    id: "dom-casmurro",
    titulo: "Dom Casmurro",
    autor: "Machado de Assis",
    categoria: "Romance",
    preco: 29.9,
    imagem: "assets/img/dom-casmurro.jpg",
    parcelamento: "à vista",
    avaliacao: "4.8",
    avaliacoes: "144 avaliações de clientes",
    badge: "Clássico",
    editora: "Principis",
    paginas: "240 páginas",
    idioma: "Português",
    formato: "Capa comum",
    descricao: "Romance clássico brasileiro marcado por narrador ambíguo, memória, ciúme e relações complexas.",
    sobre: [
      "Bentinho reconstrói sua juventude e sua relação com Capitu por meio de lembranças e suspeitas.",
      "A obra é uma das mais discutidas da literatura brasileira pela força de sua ambiguidade.",
    ],
  },
  {
    id: "1984",
    titulo: "1984",
    autor: "George Orwell",
    categoria: "Ficção",
    preco: 34.9,
    imagem: "assets/img/1984.jpg",
    parcelamento: "à vista",
    avaliacao: "4.8",
    avaliacoes: "187 avaliações de clientes",
    badge: "Clássico",
    editora: "Companhia das Letras",
    paginas: "416 páginas",
    idioma: "Português",
    formato: "Capa comum",
    descricao: "Distopia política sobre vigilância, controle social e liberdade individual, uma das obras mais influentes da literatura moderna.",
    sobre: [
      "Winston Smith vive em uma sociedade controlada pelo Partido e pelo Grande Irmão.",
      "O livro segue atual por discutir manipulação da verdade, vigilância e autoritarismo.",
    ],
  },
  {
    id: "essencialismo",
    titulo: "Essencialismo",
    autor: "Greg McKeown",
    categoria: "Produtividade",
    preco: 44.9,
    imagem: "assets/img/essencialismo.jpg",
    parcelamento: "à vista",
    avaliacao: "4.7",
    avaliacoes: "165 avaliações de clientes",
    badge: "Produtividade",
    editora: "Sextante",
    paginas: "272 páginas",
    idioma: "Português",
    formato: "Capa comum",
    descricao: "Livro de produtividade que ajuda a priorizar o que realmente importa e eliminar excessos na rotina.",
    sobre: [
      "A proposta central é fazer menos, porém melhor, escolhendo conscientemente onde investir energia.",
      "É indicado para quem se sente sobrecarregado e quer organizar prioridades com mais clareza.",
    ],
  },
  {
    id: "javascript-definitivo",
    titulo: "JavaScript Definitivo",
    autor: "David Flanagan",
    categoria: "Front-end",
    preco: 94.9,
    imagem: "assets/img/javascript-definitivo.jpg",
    parcelamento: "ou 3x de R$ 31,63 sem juros",
    avaliacao: "4.8",
    avaliacoes: "204 avaliações de clientes",
    badge: "Front-end",
    editora: "Bookman",
    paginas: "704 páginas",
    idioma: "Português",
    formato: "Capa comum",
    descricao: "Referência abrangente para aprender JavaScript em profundidade, cobrindo fundamentos e recursos da linguagem.",
    sobre: [
      "O livro aborda tipos, objetos, funções, módulos, APIs e padrões importantes do ecossistema JavaScript.",
      "É uma boa referência para estudo contínuo e consulta durante projetos web.",
    ],
  },
  {
    id: "o-programador-pragmatico",
    titulo: "O Programador Pragmático",
    autor: "Andrew Hunt",
    categoria: "Programação",
    preco: 84.9,
    imagem: "assets/img/programador-pragmatico.jpg",
    parcelamento: "ou 2x de R$ 42,45 sem juros",
    avaliacao: "4.9",
    avaliacoes: "212 avaliações de clientes",
    badge: "Destaque",
    editora: "Bookman",
    paginas: "352 páginas",
    idioma: "Português",
    formato: "Capa comum",
    descricao: "Conjunto de conselhos práticos para evoluir como desenvolvedor, tomar melhores decisões técnicas e cuidar da qualidade.",
    sobre: [
      "A obra combina filosofia de trabalho, práticas de código e postura profissional.",
      "É recomendada para quem quer desenvolver autonomia, senso crítico e consistência na carreira.",
    ],
  },
  {
    id: "harry-potter",
    titulo: "Harry Potter",
    autor: "J.K. Rowling",
    categoria: "Fantasia",
    preco: 69.9,
    imagem: "assets/img/harry-potter.jpg",
    parcelamento: "ou 2x de R$ 34,95 sem juros",
    avaliacao: "4.9",
    avaliacoes: "340 avaliações de clientes",
    badge: "Fantasia",
    editora: "Rocco",
    paginas: "264 páginas",
    idioma: "Português",
    formato: "Capa comum",
    descricao: "Fantasia sobre amizade, magia e amadurecimento, acompanhando a descoberta de um mundo extraordinário.",
    sobre: [
      "Harry descobre sua origem e entra em uma escola de magia cheia de mistérios.",
      "A história combina aventura, laços de amizade e conflitos que crescem junto com o protagonista.",
    ],
  },
  {
    id: "o-homem-mais-rico-da-babilonia",
    titulo: "O Homem Mais Rico da Babilônia",
    autor: "George S. Clason",
    categoria: "Finanças",
    preco: 32.9,
    imagem: "assets/img/homem-rico-babilonia.jpg",
    parcelamento: "à vista",
    avaliacao: "4.7",
    avaliacoes: "173 avaliações de clientes",
    badge: "Finanças",
    editora: "HarperCollins",
    paginas: "160 páginas",
    idioma: "Português",
    formato: "Capa comum",
    descricao: "Clássico de finanças pessoais com lições simples sobre poupar, investir e administrar dinheiro.",
    sobre: [
      "Por meio de parábolas, o livro ensina princípios de organização financeira pessoal.",
      "É uma leitura curta e direta para quem quer começar a cuidar melhor do próprio dinheiro.",
    ],
  },
  {
    id: "orgulho-e-preconceito",
    titulo: "Orgulho e Preconceito",
    autor: "Jane Austen",
    categoria: "Romance",
    preco: 42.9,
    imagem: "assets/img/orgulho-preconceito.jpg",
    parcelamento: "à vista",
    avaliacao: "4.8",
    avaliacoes: "201 avaliações de clientes",
    badge: "Romance",
    editora: "Penguin",
    paginas: "424 páginas",
    idioma: "Português",
    formato: "Capa comum",
    descricao: "Romance clássico de Jane Austen sobre amor, orgulho, aparências e relações sociais.",
    sobre: [
      "Elizabeth Bennet e Mr. Darcy protagonizam uma narrativa marcada por ironia e transformação pessoal.",
      "A obra observa costumes, classe social e expectativas familiares com inteligência e humor.",
    ],
  },
];

// ── Funções de busca ─────────────────────────────────────────────

// Busca um livro pelo ID exato (ex: "clean-code")
function buscarLivroPorId(id) {
  return LIVROS_CATALOGO.find((livro) => livro.id === id);
}
// Busca um livro pelo ID utilizado no SQL Server
async function buscarLivroNoBanco(id) {
    try {
        const resposta = await fetch(`/api/Livros/${id}`);

        if (!resposta.ok) {
            throw new Error(`Erro HTTP: ${resposta.status}`);
        }

        return await resposta.json();
    } catch (erro) {
        console.error("Erro ao buscar livro no banco:", erro);
        return null;
    }
}

// Busca um livro pelo título — converte pra slug antes de procurar
// Ex: "Clean Code" vira "clean-code" e aí faz o find
function buscarLivroPorTitulo(titulo) {
  return buscarLivroPorId(criarId(titulo));
}

// Monta o objeto do livro só com o que o carrinho precisa
// Evita carregar dados desnecessários como "sobre", "ficha técnica", etc.
function livroParaCarrinho(livro) {
  return {
    id: livro.id,
    titulo: livro.titulo,
    autor: livro.autor,
    categoria: livro.categoria,
    preco: livro.preco,
    imagem: livro.imagem,
    quantidade: 1,
  };
}

// Retorna a descrição de um livro pelo título.
// Se não achar, devolve uma descrição genérica pra não quebrar nada.
function obterDescricaoLivro(titulo, categoria) {
  const descricoes = {
    "Clean Code": "Um guia pratico para escrever codigo mais claro, legivel e facil de manter, com foco em boas praticas de desenvolvimento.",
    "Entendendo Algoritmos": "Introducao visual e acessivel aos principais algoritmos, ideal para fortalecer logica e resolver problemas com mais seguranca.",
    "Python Fluente": "Obra avancada para quem quer dominar recursos modernos da linguagem Python e escrever programas mais expressivos.",
    "Arquitetura Limpa": "Apresenta principios de arquitetura de software para criar sistemas mais organizados, testaveis e preparados para evoluir.",
    "Habitos Atomicos": "Livro sobre construcao de habitos consistentes, melhoria continua e pequenas mudancas com grande impacto no dia a dia.",
    "O Hobbit": "Aventura de fantasia classica com jornada, descoberta e personagens marcantes em um universo rico e imaginativo.",
    "Pai Rico Pai Pobre": "Introducao popular a educacao financeira, mentalidade sobre dinheiro, ativos, passivos e independencia financeira.",
    "Dom Casmurro": "Romance classico brasileiro de Machado de Assis, marcado por narrador ambiguo, memoria e relacoes complexas.",
    "1984": "Distopia politica sobre vigilancia, controle social e liberdade individual, uma das obras mais influentes da literatura moderna.",
    "Essencialismo": "Livro de produtividade que ajuda a priorizar o que realmente importa e eliminar excessos na rotina.",
    "JavaScript Definitivo": "Referencia abrangente para aprender JavaScript em profundidade, cobrindo fundamentos e recursos da linguagem.",
    "O Programador Pragmatico": "Conjunto de conselhos praticos para evoluir como desenvolvedor, tomar melhores decisoes tecnicas e cuidar da qualidade.",
    "Harry Potter": "Fantasia sobre amizade, magia e amadurecimento, acompanhando a descoberta de um mundo extraordinario.",
    "O Homem Mais Rico da Babilonia": "Classico de financas pessoais com licoes simples sobre poupar, investir e administrar dinheiro.",
    "Orgulho e Preconceito": "Romance classico de Jane Austen sobre amor, orgulho, aparencias e relacoes sociais.",
  };

  const chave = removerAcentos(titulo);
  return descricoes[chave]
    || `Livro da categoria ${categoria}, selecionado no catalogo da NextPage com informacoes de autor, preco e detalhes para apoiar sua escolha.`;
}

// Busca os livros cadastrados no banco de dados
async function buscarLivrosDaAPI() {
    try {
        const resposta = await fetch("/api/Livros");

        if (!resposta.ok) {
            throw new Error(
                `Erro ao consultar livros: ${resposta.status}`
            );
        }

        const livros = await resposta.json();

        console.log("Livros recebidos do SQL Server:", livros);

        return livros;

    } catch (erro) {
        console.error("Erro na conexão com a API:", erro);
        return [];
    }
}