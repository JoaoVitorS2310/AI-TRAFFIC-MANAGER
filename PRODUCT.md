# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Gestor de tráfego pago: profissional ou agência que acompanha campanhas de Meta Ads, lê métricas
diariamente e decide ajustes de investimento, público e criativos. Trabalha em uma organização
com possíveis múltiplos membros e contas de anúncios.

## Product Purpose

Substituir parte do trabalho manual de um gestor de tráfego: conectar a conta do Meta Ads,
consolidar investimento, leads, CPL, CTR, CPC e CPM, acompanhar evolução e geografia, receber
diagnósticos da IA, conversar sobre o que o cliente relata, propor alterações e gerar relatórios
semanais/mensais. Sucesso é o gestor entender o que aconteceu, por que aconteceu e decidir com
segurança o que fazer em seguida.

## Positioning

Uma IA de tráfego pago que **explica**: cada recomendação vem com a evidência numérica que a
originou, e nenhuma alteração de campanha é executada sem aprovação explícita de um usuário
autorizado. A diferença não é "ter IA", é tornar o raciocínio auditável e manter o humano no
controle.

## Operating Context

SaaS por assinatura mensal, com planos Básico/Profissional/Premium e limites por plano.
Funciona em português brasileiro. O gestor usa o painel web para monitorar, o chat para relatar
situações dos clientes, a tela de otimizações para revisar propostas e os relatórios para
compartilhar resultados. A operação é multi-tenant: cada organização isola seus dados, membros,
contas de anúncios e plano, com papéis owner/admin/member/viewer.

## Capabilities and Constraints

- Autenticação com cadastro, login, recuperação de senha, organizações, convites e RBAC.
- Onboarding em três etapas: criação da organização, seleção de plano (sem cobrança real) e perfil
  da empresa com ramo, objetivo, cidades, desafio, público, concorrentes e rotina de WhatsApp.
- Integração real com a Meta Marketing API por OAuth; tokens cifrados no servidor; sincronização
  de contas, campanhas, conjuntos, anúncios, métricas diárias e geográficas.
- IA com modo determinístico por regras e refinamento opcional por modelo de linguagem; o provedor
  padrão é Gemini em nível gratuito (sujeito a cotas), com OpenAI como alternativa. A saída usa
  somente métricas disponíveis e rejeita valores monetários inventados pelo modelo.
- Insights são salvos por campanha, abrem conversa com a IA no contexto do diagnóstico e geram
  propostas de otimização vinculadas à análise original.
- Otimizações propostas pela IA, com limites de orçamento/percentual por plano, aprovação humana,
  registro de quem decidiu e rollback quando tecnicamente suportado. Execução de escrita na Meta
  desabilitada por configuração até liberação explícita.
- Relatórios com snapshot imutável e exportação PDF; endpoint agendável protegido.
- Restrições permanentes: nenhum dado fictício sem rótulo DEMONSTRAÇÃO; nenhum preço, prazo,
  garantia, conversão ou conexão com a Meta inventado; nenhum acesso entre organizações;
  credenciais de Meta, IA, SMTP e gateway de pagamento fornecidas pelo usuário antes de virarem
  recursos reais.

## Brand Commitments

Nome: AI Traffic Manager. Interface em português brasileiro. Voz direta e transparente:
explicar evidência, diagnóstico e recomendação sem prometer resultados. A identidade visual
está registrada no código e não faz parte deste documento de verdade do produto.

## Evidence on Hand

- `README.md`: escopo implementado, ambiente e pendências externas.
- `docs/ARQUITETURA.md` e `docs/ROADMAP.md`: decisões técnicas e etapas executadas.
- `prisma/schema.prisma`: modelo multi-tenant, RBAC, propostas, auditoria e relatórios.
- `src/lib/demo/dashboard.ts`: gerador local de métricas fictícias (source `demo`).
- Testes automatizados e capturas do navegador das rotas principais nos temas claro e escuro.

Ausências que trabalho futuro não deve preencher com invenção: credenciais da Meta e de modelo
de linguagem, SMTP configurado, gateway de pagamento, preços dos planos, dados reais de campanha
e instância de banco gerenciada de produção.

## Product Principles

1. Humano decide: a IA recomenda, nunca executa sem aprovação.
2. Evidência antes de afirmação: números vêm de métricas persistidas; o resto é pergunta.
3. Transparência sobre origem: demo é demo, integração real depende de credencial.
4. Isolamento por organização: dados e permissões nunca vazam entre tenants.
5. Explicabilidade: toda recomendação conecta evidência, diagnóstico, recomendação e decisão.

## Accessibility & Inclusion

Meta WCAG AA nos temas claro e escuro, foco visível em todos os controles, navegação por teclado,
`role="alert"` em erros e respeito a `prefers-reduced-motion`.
