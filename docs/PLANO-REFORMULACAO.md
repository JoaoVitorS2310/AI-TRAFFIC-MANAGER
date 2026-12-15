# Plano de reformulação — Shark Flow

**Decisões do produto (14/12/2026):**

- Nome: **Shark Flow**.
- Entrega: **por fases**, com aprovação do CEO após cada uma.
- Visual: **minimalista escuro com azul claro** (referências Linear, Stripe, Vercel, Notion).
- Credenciais Meta/Instagram: **nenhuma disponível agora**. Toda integração será preparada, mas nada será exibido como conectado.

## Princípios não negociáveis

1. Não inventar métricas, preços, prazos, garantias ou resultados.
2. Não simular integração como real.
3. Não remover funcionalidade existente sem registrar destino.
4. Dados de demonstração continuam rotulados.
5. Toda ação que gasta dinheiro ou publica conteúdo exige confirmação humana.
6. Dados de terceiros (concorrentes) só do que for público/autorizado; estimativas e indisponíveis são rotulados.
7. Muse é modelo de IA; Instagram Graph API é a fonte de dados. Não confundir.

## Fase 1 — Fundação minimalista (próxima entrega)

**Objetivo:** trocar a casca e a experiência central sem perder funções atuais.

Escopo:

- novo shell: sidebar compacta, recolhível, com Visão geral, Inteligência, Marketing, Automação e Configurações;
- topbar minimalista: conta conectada (status real), saldo real, avatar, busca ⌘K e notificações;
- novo dashboard: saudação, período, status das integrações, "Resumo do seu negócio", gráfico único, "Insights da IA" e "O que precisa da sua atenção";
- central de IA: insights, chat e ajustes em linguagem natural, sem duplicação;
- design system minimalista escuro com acento azul claro: tokens, tipografia, escala, bordas, sombras quase nulas, motion discreto;
- estados de carregamento, vazio, erro e desconectado;
- preservação de rotas antigas via aliases.

Fora da Fase 1: Instagram Graph real, concorrentes, tendências, público, automação de comentários, onboarding novo e relatórios inteligentes.

**Critérios de aceite da Fase 1:**

- [ ] Nenhuma função antiga desapareceu sem destino registrado.
- [ ] Dashboard mostra só métricas com dados disponíveis.
- [ ] Sem dados de Instagram, a tela diz explicitamente o que falta — não inventa.
- [ ] Contraste AA, foco visível, teclado, reduced-motion.
- [ ] Typecheck, lint, testes e build passando.

## Fase 2 — Instagram Graph e Inteligência do Instagram

- serviço `InstagramGraphClient` separado do Meta Ads;
- descoberta de conta profissional, mídia, insights e demografia agregada autorizada;
- página "Inteligência do Instagram" com Análise do meu perfil, Conteúdo de maior sucesso, Concorrentes, Tendências e Oportunidades;
- página "Meu público" com evolução de seguidores e sinais agregados — nunca identidade individual sem autorização;
- IA usando descrição do negócio fornecida pelo usuário + dados autorizados.

**Dependências:** `META_APP_ID`, `META_APP_SECRET`, permissões `instagram_basic` / `instagram_manage_insights`, Advanced Access quando aplicável.

## Fase 3 — Automação de comentários e assistente

- webhooks `comments` / `live_comments`;
- modos automático, aprovação e desativado;
- regras por palavra-chave, tom de voz, encaminhamento humano e histórico;
- assistente com sugestões de perguntas e respostas baseadas em dados reais.

**Dependências:** `instagram_manage_comments`, app com webhook configurado, opt-in do usuário.

## Fase 4 — Onboarding, relatórios e acabamento

- onboarding em 8 etapas do novo prompt;
- relatórios semanais/mensais/personalizados com PDF e分享;
- cache, skeletons, otimização de consultas e instrumentação;
- checklist final de QA, segurança e performance.

## Dependências externas que o usuário precisa fornecer

- Meta App com Login do Instagram/Facebook e permissões aprovadas;
- `META_APP_ID`, `META_APP_SECRET`, `TOKEN_ENCRYPTION_KEY`;
- opcionalmente `MODEL_API_KEY` da Meta Model API (Muse) se quiser Muse como provedor de IA;
- WhatsApp Business Cloud se quiser alertas;
- gateway de pagamento para cobrança real.
