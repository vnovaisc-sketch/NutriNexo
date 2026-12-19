# Relatório curto — Etapa 6: acessibilidade e qualidade

## Alterações

- Corrigida a rolagem horizontal da biblioteca de Protocolos em celular: a reserva de altura para conteúdo adiado agora não reserva largura mínima.
- Ajustadas cores de textos auxiliares, avisos, rótulos, botões de ação e etiquetas da biblioteca para atender aos contrastes testados.
- Mantidos o conteúdo clínico, as fórmulas, pontuações, pontos de corte e as saídas de referência.

## Validação

- Regressão: 25 ferramentas e parser de exames, todas com saídas iguais à linha de base capturada antes das alterações.
- Testes das etapas 2–5: aprovados.
- axe: zero violações WCAG 2.2 AA e best-practice nas sete seções e nas páginas de Privacidade e 404, a 375 px e 1440 px.
- Teclado: link de salto, foco da busca e escolha de resultados verificados.
- Responsividade: sem rolagem horizontal de página a 375 px, inclusive em Protocolos.
- Lighthouse: a medição móvel não foi obtida nesta execução porque o navegador de auditoria não iniciou com a conexão de depuração exigida. Portanto, a meta de 90 nas quatro categorias não está confirmada. Notas reportadas anteriormente não foram reproduzidas e não são tratadas aqui como resultado verificado.

## Ressalva levada à Etapa 7

A auditoria Lighthouse mobile não foi validada nesta execução. As notas de desempenho 75 (Início) e 81 (Protocolos) mencionadas anteriormente não foram reproduzidas; não há notas verificadas para registrar e a meta ≥90 nas quatro categorias continua sem confirmação. O responsável autorizou prosseguir à Etapa 7 apesar dessa pendência; isso não significa que a meta foi atingida. Reexecutar Lighthouse em ambiente compatível antes de declarar a qualidade de desempenho conforme. A ressalva não altera fórmulas ou conteúdo clínico.
