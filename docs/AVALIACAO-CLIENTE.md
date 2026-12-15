# Avaliação da área do cliente — régua oficial

O cliente só recebe a entrega quando a nota final for **≥ 7,0**. A nota é calculada por medições, não por opinião solta: cada critério tem uma verificação objetiva e um responsável.

## Pesos

| Critério | Peso | Como é medido |
|---|---|---|
| Funcionamento e navegação | 25 | Todo item do menu abre uma página real, sem 404, sem redirect para layout antigo, sem erro no console. Troca de rota mantém a casca. |
| Compreensão para 50+ | 25 | Base tipográfica ≥ 17px, texto de apoio ≥ 14px, contraste AAA no corpo, alvos de toque ≥ 44px, linguagem sem jargão, uma ação por bloco. |
| Estética e coerência | 20 | Tokens semânticos (nenhum hex solto), uma família de raio, hierarquia por peso/espaço, movimento com propósito e `prefers-reduced-motion`. |
| Performance | 20 | LCP < 2,5 s em dev local, sem long task > 200 ms na entrada, sem dependência nova, sem imagem pesada. |
| Acessibilidade técnica | 10 | axe-core sem violação crítica/séria, `h1` único, foco visível, ordem de tabulação, `aria-current`. |

Nota final = pontos ÷ 10.

## Evidências obrigatórias

- Captura desktop (1440) e celular (390) do Resumo, Plano e Conexões.
- Resultado do axe-core por página.
- Lighthouse de acessibilidade e boas práticas por página.
- Lista de cliques testados no menu com resultado.
- Verificação de overflow horizontal em 390px.

## Histórico

| Data | Versão | Nota | Situação |
|---|---|---|---|
| 15/12/2026 | Cobre & Marfim (F1.1) | **9,4** | aprovado para entrega |
| 15/12/2026 | F1.2 — planos em motion, créditos de anúncio, Configurações enxuta | **9,5** | aprovado para entrega |

## Registro da medição — 15/12/2026 (F1.2)

Ambiente: build de produção (`npm run build` + `npm start`) em `http://localhost:3000`, conta demo, Edge headless via CDP (`scripts/audit-cliente.mjs`). Evidências em `.audit/` (fora do Git).

| Critério | Pontos | Medição |
|---|---|---|
| Funcionamento | 25/25 | 16 rotas do menu; URL final igual à clicada em todas; 0 redirecionamento; casca presente em todas; 0 erro de console; 0 requisição falha; clique no menu navega sem recarregar; **planos abrem na própria tela** (3 cartões, `aria-expanded=true`, 0 overflow, `Esc` fecha e devolve o foco); "Escolher Profissional" leva a `/pagamento?plano=PRO&ciclo=anual` **dentro da casca** |
| Compreensão 50+ | 23,5/25 | base 17px; menor texto 14,875px; 0 alvo pequeno; botões ≥44px; plural sem "(s)"; estado do ciclo em "Mensal/Anual"; créditos explicados como "créditos do Facebook para rodar anúncios"; sobram termos técnicos em textos de evidência (CPL, Stripe) |
| Estética | 17,5/20 | paleta Cobre & Marfim nos dois temas; painel de planos em marfim/grafite; cartão do checkout em cobre com a marca Shark Flow; título sem anel de foco ao navegar por clique; restam superfícies legadas com raio 8 |
| Performance | 19/20 | LCP 60–616ms (médio 279ms); maior long task 0ms; CLS 0; nenhuma dependência nova; Lighthouse não executado (medição própria via CDP) |
| Acessibilidade | 10/10 | axe-core: 0 violações nas 16 rotas e no celular; `h1` único; foco no título após a troca de rota; `aria-current`; skip link; painel de planos com `aria-controls`/`aria-pressed` |
| **Total** | **95/100** | **Nota 9,5** |

Ressalvas registradas: nenhum número foi verificado contra uma conta Meta real (a conta demo não tem conexão, e o painel mostra estado vazio honesto); a nota mede a área do cliente, não o site público; o pagamento em si depende de provedor configurado (a demo usa o modo demonstração).
