# NextPage Web e API

Sistema de livraria desenvolvido para o Projeto Integrado Multidisciplinar (PIM) do curso de Análise e Desenvolvimento de Sistemas da UNIP. Reúne uma interface web para clientes, um painel administrativo e uma API REST compartilhada com o aplicativo NextPage Mobile.

O site é servido pelo próprio ASP.NET Core. Os dados de livros, usuários, pedidos, pagamentos, chamados e avaliações são armazenados no SQL Server por meio do Entity Framework Core.

## Tecnologias

- C# e .NET 10.
- ASP.NET Core Web API com controllers.
- Entity Framework Core 10 e SQL Server.
- Autenticação JWT Bearer.
- Swagger UI com Swashbuckle.
- HTML, CSS e JavaScript, sem etapa de compilação do frontend.

## Funcionalidades implementadas

### Área do cliente

- Consulta do catálogo, categorias e detalhes dos livros.
- Pesquisa e filtros na interface web.
- Cadastro, login, edição do perfil e alteração de senha.
- Carrinho mantido no navegador.
- Finalização de pedidos com validação de estoque e cálculo de frete no servidor.
- Consulta dos próprios pedidos.
- Abertura e acompanhamento de chamados de suporte.
- Registro e edição de avaliações de livros de pedidos entregues, com uma avaliação por cliente e livro.
- Favoritos e histórico de visualização mantidos no navegador.

### Administração e API

- Login de funcionários e painel administrativo.
- Cadastro, edição e exclusão de livros, incluindo envio de capas.
- Operações de manutenção de gêneros, clientes, funcionários, pedidos, itens e pagamentos.
- Ativação e desativação de clientes.
- Atualização do status dos pedidos.
- Consulta e resposta aos chamados.
- Indicadores e consulta de livros mais vendidos.
- Documentação interativa dos endpoints no Swagger.

A API diferencia os perfis `Cliente` e `Funcionario` nos endpoints que declaram essas permissões. As senhas novas usam PBKDF2-SHA256 com salt; hashes antigos em SHA-256 são atualizados após um login válido. Os tokens emitidos têm validade de duas horas.

## Organização

```text
LivrariaPIM.slnx
LivrariaPIM/
├── Controllers/       # Endpoints e regras das operações
├── Data/              # AppDbContext e mapeamentos do EF Core
├── DTOs/              # Objetos recebidos pela API
├── Models/            # Entidades do banco
├── Properties/        # Perfis e portas de execução
├── Utils/             # Geração e verificação de hashes de senha
├── wwwroot/
│   ├── pages/         # HTML, CSS, JavaScript e imagens do site
│   └── assets/        # Inclui capas enviadas pela API
├── appsettings.json
└── Program.cs
```

## Banco de dados

O contexto possui nove entidades principais:

| Tabela | Finalidade |
| --- | --- |
| `Genero` | Categorias dos livros |
| `Livro` | Catálogo, preços, estoque e informações das obras |
| `Cliente` | Cadastro dos clientes |
| `Funcionario` | Usuários da área administrativa |
| `Pedido` | Compras, status, entrega e valores |
| `ItemPedido` | Livros e quantidades de cada pedido |
| `Pagamento` | Registros de pagamento |
| `Chamado` | Solicitações e respostas do suporte |
| `Avaliacao` | Notas e comentários dos clientes |

Pedidos se relacionam a clientes e itens; cada item referencia um livro. Livros pertencem a gêneros. Avaliações relacionam clientes e livros, e chamados pertencem a clientes.

## Executar localmente

### Requisitos

- SDK e runtime do .NET 10.
- SQL Server acessível e uma conexão com permissão para usar o banco.
- Visual Studio com suporte ao .NET 10 e a carga **ASP.NET e desenvolvimento Web**, ou terminal com a CLI do .NET.
- SSMS para administrar o banco, se desejado.

### 1. Configurar a conexão e o JWT

O arquivo `LivrariaPIM/appsettings.json` recebido usa `localhost\SQLEXPRESS` e o banco `LivrariaDB`. Ajuste a instância conforme o ambiente. Por exemplo, para uma instância padrão local, use `Server=localhost`.

As configurações podem ser sobrescritas por variáveis de ambiente. No PowerShell, na raiz deste repositório:

```powershell
$env:ASPNETCORE_ENVIRONMENT = "Development"
$env:ConnectionStrings__DefaultConnection = "Server=localhost;Database=LivrariaDB;Trusted_Connection=True;TrustServerCertificate=True;"
$env:Jwt__Issuer = "NextPageLocal"
$env:Jwt__Audience = "NextPageClients"
$env:Jwt__Key = ([guid]::NewGuid().ToString("N") + [guid]::NewGuid().ToString("N"))
```

A chave gerada é local para desenvolvimento. Mantenha essa configuração no terminal usado para executar a API. Se a chave mudar, faça login novamente para obter outro token. A chave JWT foi removida da configuração versionada. Defina `Jwt__Key` no ambiente antes de executar; não publique chaves privadas ou credenciais reais.

### 2. Preparar o banco

O ambiente local passa a incluir uma migration inicial em `LivrariaPIM/Migrations`. A API não aplica migrations automaticamente ao iniciar. Se o banco já foi preparado com o script do grupo, utilize essa instância e confirme a conexão.

Para um **banco novo**, aplique as migrations versionadas. Não gere outra migration inicial. Com as variáveis acima configuradas, execute na raiz do repositório:

```powershell
dotnet restore .\LivrariaPIM\LivrariaPIM.csproj
dotnet tool install --global dotnet-ef --version 10.0.5
dotnet ef database update --project .\LivrariaPIM\LivrariaPIM.csproj
```

Se `dotnet-ef` já estiver instalado, utilize uma versão compatível com o EF Core 10 do projeto. As migrations geradas devem ser revisadas e versionadas caso essa seja a estratégia adotada pelo grupo. Aplique essa alternativa apenas ao banco novo; um banco existente criado por script não possui necessariamente o histórico de migrations correspondente.

O catálogo depende de dados cadastrados. O primeiro funcionário ativo também precisa ser provisionado no banco com uma senha no formato aceito por `HashHelper`: o endpoint de cadastro de funcionários exige autenticação de um funcionário existente. A API não cria contas automaticamente. O preparador local `.tools/DatabaseSetup`, na pasta pai, provisiona contas e livros de desenvolvimento de forma idempotente; as credenciais ficam em `.local/acessos.txt`, fora dos repositórios.

### 3. Iniciar a aplicação

```powershell
dotnet run --project .\LivrariaPIM\LivrariaPIM.csproj --launch-profile http
```

Abra os endereços abaixo manualmente; o perfil recebido usa `launchBrowser: false`.

| Recurso | Endereço local |
| --- | --- |
| Site | http://localhost:5177/pages/index.html |
| Administração | http://localhost:5177/pages/admin.html |
| Swagger | http://localhost:5177/swagger/index.html |
| Catálogo em JSON | http://localhost:5177/api/Livros |

No Visual Studio, abra `LivrariaPIM.slnx` ou `LivrariaPIM/LivrariaPIM.csproj` e execute o perfil `http`. Se usar o Visual Studio em vez do terminal, configure conexão e JWT no ambiente desse processo ou em uma configuração local de desenvolvimento.

Não abra os arquivos HTML diretamente pelo Explorador: as chamadas `/api/...` dependem do servidor da aplicação. A raiz `/` não possui um redirecionamento configurado para a página inicial; utilize `/pages/index.html`.

## Principais rotas

| Método e rota | Operação |
| --- | --- |
| `POST /api/Auth/login` | Login do cliente |
| `POST /api/Auth/login-funcionario` | Login do funcionário |
| `GET /api/Livros` | Listagem pública de livros |
| `GET /api/Livros/{id}` | Detalhes de um livro |
| `POST /api/Livros/upload-capa` | Envio de capa por funcionário |
| `GET /api/Genero` | Listagem de gêneros |
| `POST /api/Cliente` | Cadastro de cliente |
| `GET /api/Cliente/meu-perfil` | Perfil do cliente autenticado |
| `POST /api/Pedido/finalizar` | Finalização da compra pelo cliente |
| `GET /api/Pedido/meus` | Pedidos do cliente |
| `PATCH /api/Pedido/{id}/status` | Atualização do status por funcionário |
| `POST /api/Chamado` | Abertura de chamado |
| `PATCH /api/Chamado/{id}/responder` | Resposta do suporte |
| `POST /api/Avaliacao` | Avaliação de livro recebido |
| `GET /api/Dashboard` | Indicadores agregados |

Consulte o Swagger para os demais métodos, campos e requisitos de autenticação. Para usar rotas protegidas, faça login e informe o token no botão **Authorize**.

## Integração com o Mobile

O NextPage Mobile consulta `GET /api/Livros` e utiliza os caminhos das capas servidas pela aplicação Web. A API e o banco devem estar disponíveis antes de abrir o aplicativo. A configuração do endereço no emulador fica descrita no README do Mobile.

## Escopo e limitações atuais

- O checkout registra pedidos reais no banco, mas a escolha de cartão, Pix ou boleto é demonstrativa; não há integração com uma operadora de pagamento.
- A página de recuperação de senha identifica a simulação acadêmica e informa que nenhum e-mail foi enviado; não há fluxo de recuperação implementado na API.
- Favoritos, histórico e carrinho usam armazenamento do navegador, sem sincronização entre dispositivos.
- As permissões variam por controller. `Genero` e `ItemPedido` não declaram autenticação; `Dashboard` e `Pagamento` exigem login, mas não restringem o perfil. A versão acadêmica precisa de revisão antes de disponibilização pública.
- Os testes de integração estão no repositório irmão NextPage.Mobile/Tests. Não há pipeline de CI/CD ou configuração de implantação nas pastas analisadas.

## Referência de configuração

- [Ferramentas de linha de comando do Entity Framework Core](https://learn.microsoft.com/en-us/ef/core/cli/dotnet)

## Contexto acadêmico

Projeto NextPage desenvolvido para o PIM. Este README descreve o código fornecido; exemplos de configuração precisam ser adaptados ao computador de quem executar.

## Ambiente deste computador

O SDK é selecionado por global.json. A chave JWT local foi configurada com User Secrets e não está no Git. Use Iniciar-API.cmd na pasta pai para iniciar o perfil HTTP. Não há redirecionamento HTTP para HTTPS em Development; outros ambientes mantêm o redirecionamento.

## Integração atualizada com o Mobile

O aplicativo Android inclui autenticação, perfil, carrinho, finalização, pedidos, chamados e avaliações. A consulta MeusPedidos retorna TipoEntrega, Frete e o Total registrado, incluindo frete, para manter os valores iguais à confirmação da compra. Os testes reproduzíveis estão em NextPage.Mobile/Tests no repositório do aplicativo.

## Endereço e pagamento do checkout mobile

A migration CheckoutEntregaPagamento adiciona Pedido.DadosCheckoutJson, uma coluna opcional que preserva os pedidos antigos. Em outra instalação, aplique as migrations com dotnet ef database update antes de executar o novo mobile. O banco local deste computador já está atualizado.

POST /api/Pedido/finalizar aceita Origem e Checkout. Origem=mobile exige dados válidos de destinatário, endereço e método de pagamento. O JSON armazenado guarda somente metadados de pagamento (últimos quatro dígitos e parcelas, quando cartão), sem número completo ou CVV. GET /api/Pedido/meus retorna Checkout junto ao pedido. Pedidos antigos podem retornar Checkout nulo.

Data/Scripts/DescricoesLivros.sql preenche as descrições dos quatro livros de exemplo, preservando descrições personalizadas. O script já foi aplicado no banco local. As modalidades cartão, Pix e boleto são simulações acadêmicas, sem cobrança real.


## Cancelamento de pedidos

POST /api/Pedido/{id}/cancelar exige perfil Cliente e valida a propriedade do pedido. Apenas Pendente e Em preparação permitem cancelamento. Enviado/Entregue retornam 409; pedido de outro cliente retorna 404. Pedidos já cancelados retornam sucesso sem repetir a devolução de estoque. Pedido, pagamentos vinculados e estoque são atualizados na mesma transação, com bloqueio do pedido para serializar solicitações concorrentes.

PATCH /api/Pedido/{id}/status, usado por funcionários, utiliza a mesma regra ao escolher Cancelado e impede reabrir um pedido cancelado. Não existe integração de estorno real. Os testes Mobile cobrem cancelamento simultâneo, isolamento entre contas, estados permitidos e estoque.

## Livro fictício para demonstração

A Biblioteca das Estrelas — Livro de Teste foi cadastrado pelo formulário do painel administrativo local, com capa original, descrição, preço de R$ 24,90 e estoque inicial de 10. Data/Scripts/LivroFicticio.sql é um script opcional para reproduzir o exemplo em outro banco que já possua o gênero Literatura. Não modifica um registro já existente. A aplicação não executa esse script automaticamente.


## Revisão do site para apresentação — 01/12/2026

Abra `http://localhost:5177/` com a API iniciada. O endereço inicial redireciona para o catálogo inicial; o painel fica em `/pages/admin.html` e a documentação da API em `/swagger`.

Foram verificadas as 16 páginas HTML, referências locais, imagens e erros de JavaScript. O ensaio com navegador cobriu 79 verificações de cadastro, autenticação, busca e filtros, carrinho, frete, checkout, histórico, cancelamento, perfil, senha, chamados, avaliações e administração. Os testes criaram uma conta e livros temporários, removidos ao final, com restauração do estoque utilizado.

Roteiro sugerido para demonstrar:

1. Entrar com um cliente, pesquisar um livro, abrir seus detalhes e adicioná-lo ao carrinho.
2. Abrir o carrinho, calcular o frete e concluir a compra preenchendo destinatário, endereço, UF e forma de pagamento.
3. Em Minha conta, abrir o pedido para conferir os itens, frete, endereço e pagamento; pedidos pendentes ou em preparação permitem cancelamento e devolvem o estoque.
4. Abrir um chamado em Suporte ou Contato. No painel administrativo, responder e conferir o retorno na conta do cliente.
5. No painel, cadastrar/editar um livro e sua capa, consultar pedidos e exportar o relatório CSV. Livros vinculados a pedidos ou avaliações não permitem exclusão; o formulário mostra o motivo.

O checkout Web salva endereço e metadados de pagamento no mesmo formato do Mobile, sem guardar número completo do cartão ou CVV. O painel e o histórico exibem o total registrado com frete. As modalidades de pagamento continuam demonstrativas, sem cobrança real. Não há cupons ativos nem envio de e-mail de recuperação; as respectivas telas informam essas condições.

O catálogo trata livros inexistentes, capas ausentes e falhas de carregamento. Carrinho e confirmação tratam armazenamento antigo/corrompido; a confirmação vazia não apresenta um pedido fictício. A troca de cliente e o logout removem os dados privados da sessão anterior. As páginas públicas e o painel foram conferidos também em largura de 390 pixels.


## Mais livros para demonstração — 01/12/2026

Orgulho e Preconceito (Jane Austen), O Hobbit (J. R. R. Tolkien), Python Fluente (Luciano Ramalho) e O Programador Pragmático (Andrew Hunt e David Thomas) foram cadastrados pela API administrativa local, com descrição, capa já incluída no projeto, preço e estoque de demonstração. O catálogo local passou de cinco para nove livros, disponíveis no Web e no Mobile.

Data/Scripts/LivrosAdicionais.sql permite reproduzir esses quatro registros em outro banco que já tenha os gêneros Literatura e Tecnologia. A execução é opcional e não modifica títulos já cadastrados nem seus estoques. Não é uma migration e não é executada automaticamente pela aplicação.
