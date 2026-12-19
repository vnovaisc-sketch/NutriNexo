# NutriNexo — protótipo acadêmico

Protótipo estático de apoio acadêmico à nutrição clínica de adultos hospitalizados. Não é prontuário, não é serviço conectado e não deve receber dados que identifiquem pacientes.

## Executar localmente

Os módulos JavaScript e a biblioteca em JSON precisam ser carregados por HTTP; abrir `index.html` diretamente como `file://` não funciona corretamente. Com Python 3 instalado, execute na pasta do projeto:

```bash
python3 -m http.server 8000
```

Depois, abra `http://localhost:8000`. A página de privacidade fica em `http://localhost:8000/privacidade.html`.

## Testes automatizados

Com Node.js e npm instalados:

```bash
npm install
npm test
```

Os testes usam Puppeteer para abrir o protótipo em um navegador automatizado. Eles comparam as 25 calculadoras/escores e o parser de exames com as saídas capturadas antes da refatoração, verificam as correções das etapas 2 e 3 e conferem CSP, arquivos locais, biblioteca e fontes. Os dados de teste são sintéticos; não há laudos reais neste repositório.

## Organização do projeto

- `index.html` — estrutura das telas e conteúdo do protótipo.
- `privacidade.html` — explicação simples sobre dados e hospedagem.
- `css/style.css` — estilos do site, estilos de impressão e fontes locais.
- `css/fonts/` — arquivos WOFF2 de Manrope e DM Sans, sem dependência de CDN.
- `js/app.js` — inicializa os módulos.
- `js/calculadoras.js`, `js/triagens.js`, `js/exames.js` e `js/acido-base.js` — funcionalidades agrupadas por área.
- `js/biblioteca.js`, `js/busca.js`, `js/roteador.js` e `js/comuns.js` — biblioteca, pesquisa, navegação e funções compartilhadas.
- `data/evidencias.json` — fichas da biblioteca, cada uma com uma área explícita para organização e pesquisa.
- `tests/` — casos sintéticos e testes de regressão, navegação e segurança.

## Privacidade e segurança

Os cálculos e os textos digitados são processados no navegador. O código do protótipo não grava campos clínicos em armazenamento local, armazenamento de sessão ou cookies, não registra esses conteúdos em logs e não envia dados digitados a um servidor próprio. A biblioteca JSON contém apenas conteúdo estático do projeto. Recursos da página — estilos, módulos, dados e fontes — são carregados do próprio site; não há telemetria ou rastreamento no código revisado.

A política CSP é declarada em `<meta http-equiv="Content-Security-Policy">`. Ela limita scripts, estilos, fontes e conexões à própria origem e bloqueia objetos embutidos. Como a política é aplicada por uma meta tag, **`frame-ancestors`, `report-uri` e `sandbox` não têm efeito nesse formato**; a política também não fornece proteção contra clickjacking. GitHub Pages é uma hospedagem estática e não permite configurar cabeçalhos HTTP personalizados neste projeto. O GitHub pode registrar dados técnicos de hospedagem, como endereço IP e páginas/arquivos solicitados; consulte a página de Privacidade do protótipo e as políticas do GitHub.

Não insira nomes, números de prontuário, datas identificáveis, laudos ou qualquer informação de saúde real. Use somente exemplos fictícios e descaracterizados.

## Biblioteca de diretrizes

As fichas e suas áreas explícitas são publicadas em `data/evidencias.json`. A página agrupa e pesquisa os itens a partir desses campos, sem classificar áreas por expressões regulares durante a execução. As fichas continuam sendo sínteses acadêmicas: consulte a fonte original e valide conteúdo, licença, população, versão e aplicabilidade antes de usar.

## Fontes tipográficas

Manrope e DM Sans são fornecidas localmente em WOFF2 para evitar carregamento de fontes de terceiros. Ambas são distribuídas sob a licença SIL Open Font License 1.1; os arquivos incluídos são subconjuntos latinos variáveis, com fallbacks definidos no CSS.

## GitHub Pages, PWA e SEO

A conta conectada mostrou como único repositório público `vnovaisc-sketch/http-vnovaisc-sketch.github.io-`. Com base nesse nome, o endereço previsto do projeto é `https://vnovaisc-sketch.github.io/http-vnovaisc-sketch.github.io-/`. A consulta ao GitHub ainda não encontrou GitHub Pages habilitado para esse repositório, portanto esse endereço é uma previsão, não um site ativo verificado.

Os links, scripts, folhas de estilo, fontes, ícones, início e escopo do manifest e registro do service worker usam caminhos relativos, para funcionar na subpasta do repositório. O manifest solicita o modo instalável; o service worker pré-carrega somente arquivos estáticos do aplicativo e mantém o nome do cache versionado (`nutrinexo-static-v1.0.0`). Ao alterar essa lista, aumente a versão do cache para substituir os arquivos offline antigos. O service worker não guarda campos, resultados, laudos ou conteúdo digitado.

A descrição da seção ativa é atualizada no navegador junto com o hash e o título. As seções continuam sendo uma única página com fragmentos (`#...`); esses fragmentos não formam páginas de busca independentes. As páginas individuais das 40 fichas estão apenas planejadas em [`docs/seo-urls.md`](docs/seo-urls.md), sem implementação nesta etapa.

O canonical, os metadados Open Graph/Twitter e as entradas de `sitemap.xml` usam URLs absolutas, pois buscadores e redes sociais precisam saber o endereço público final; os caminhos locais do site permanecem relativos. `robots.txt` aponta para o sitemap. Se o usuário ou o nome do repositório mudar, atualize todas essas URLs antes da publicação.

A Etapa 7 escolhe a publicação clássica do GitHub Pages a partir da raiz da branch `main`, com `.nojekyll`, CI em GitHub Actions e orientação de proteção da branch principal. O projeto local ainda não foi sincronizado com o repositório remoto; portanto Pages permanece desativado e o site não está publicado. Consulte [`docs/implantacao-github-pages.md`](docs/implantacao-github-pages.md) para a configuração e a ressalva Lighthouse.

## Escopo clínico

Nesta etapa, os cálculos, escores, fórmulas, pontos de corte, textos clínicos e regras do parser foram mantidos. A refatoração organiza a estrutura dos arquivos e os dados, mas não é uma validação clínica, regulatória ou de conformidade com licenças de instrumentos.

## Etapa 6 — acessibilidade e qualidade

- A biblioteca de Protocolos foi ajustada para não provocar rolagem horizontal em celular; o tamanho reservado para seu conteúdo adiado é vertical, não uma largura mínima.
- Contrastes de rótulos, textos auxiliares, avisos e etiquetas foram ajustados. A regressão das 25 ferramentas e do parser manteve todas as saídas da linha de base.
- axe encontrou zero violações WCAG 2.2 AA e best-practice nas sete seções e nas páginas Privacidade/404, em larguras de 375 px e 1440 px. Os testes de teclado e busca passaram.
- **Lighthouse mobile pendente, com autorização para prosseguir à Etapa 7:** as notas de desempenho 75 (Início) e 81 (Protocolos) mencionadas anteriormente não foram reproduzidas nesta sessão e não são tratadas como resultados validados. A meta ≥90 nas quatro categorias permanece não confirmada. Consulte [`docs/relatorio-etapa-6.md`](docs/relatorio-etapa-6.md).
