# Implantação no GitHub Pages — Etapa 7

## Estratégia escolhida

Publicação clássica do GitHub Pages a partir da raiz (`/`) da branch `main`. O site é estático; não há etapa de build no deploy. O arquivo `.nojekyll` solicita que o Pages sirva os diretórios e arquivos diretamente. O workflow `.github/workflows/test.yml` roda `npm test` em pushes e pull requests para `main`.

Endereço previsto para este repositório: <https://vnovaisc-sketch.github.io/http-vnovaisc-sketch.github.io-/>. O endereço só fica ativo após os arquivos do site serem sincronizados com o repositório e o Pages ser habilitado.

## Ativação do Pages

No repositório `vnovaisc-sketch/http-vnovaisc-sketch.github.io-`:

1. Abra **Settings → Pages**.
2. Em **Build and deployment**, escolha **Deploy from a branch**.
3. Selecione `main` e a pasta `/(root)` e salve.
4. Quando a opção estiver disponível, habilite **Enforce HTTPS**.
5. Aguarde a conclusão do primeiro build e teste a URL acima em desktop e celular.

Não configure domínio próprio nem arquivo `CNAME`: a URL escolhida é a do domínio `github.io`.

## Proteção da branch `main`

Em **Settings → Branches → Add branch protection rule**, configure o padrão `main`:

- exigir pull request antes de integrar;
- exigir uma aprovação independente antes do merge (a pessoa autora não pode aprovar o próprio PR);
- exigir que o status `test` passe antes do merge;
- exigir resolução das conversas de revisão;
- bloquear force-pushes e exclusão da branch;
- aplicar também a administradores, se a configuração do repositório permitir.

A regra requer uma segunda conta com permissão de revisão. Até que haja essa revisão independente, um pull request não poderá ser integrado, o que é intencional para mudanças em uma ferramenta clínica.

## Limites e privacidade

GitHub Pages entrega arquivos estáticos e não oferece cabeçalhos HTTP customizados neste projeto. A CSP declarada por meta tag não substitui cabeçalhos de resposta e não configura `frame-ancestors`. O GitHub pode registrar dados técnicos de hospedagem, como endereço IP e arquivos solicitados. O aplicativo continua processando os dados inseridos no navegador e não deve receber informação de saúde identificável.

O repositório é público. A implantação inclui somente código, documentação e dados estáticos do projeto; laudos e dados identificáveis não fazem parte do conjunto versionado.

## Ressalva de qualidade

A Etapa 6 foi autorizada a prosseguir para esta etapa mesmo com Lighthouse mobile pendente. As notas de desempenho 75 (Início) e 81 (Protocolos) mencionadas antes não foram reproduzidas e não são resultados validados. Não anunciar conformidade com a meta ≥90 até executar uma auditoria reproduzível; ver [`relatorio-etapa-6.md`](relatorio-etapa-6.md).

## Situação desta preparação

A configuração e as instruções estão preparadas no pacote local. Nesta cópia de trabalho, o projeto não tem remoto Git configurado; o repositório remoto ainda contém apenas um README e Pages continua desativado. Nenhum arquivo foi enviado e nada foi publicado por esta etapa local.
