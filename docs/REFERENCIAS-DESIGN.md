# Referências de design aplicadas à reformulação

Consultadas em 14/12/2026. Não instalamos dependências nem copiamos componentes de terceiros; extraímos apenas princípios aplicáveis ao Shark Flow.

## Fontes

### Skills

- `frontend-design` — https://github.com/anthropics/skills/tree/main/skills/frontend-design
- `color-expert` — https://github.com/meodai/skill.color-expert
- `claudedesignskills` — https://github.com/freshtechbro/claudedesignskills

### Sites de referência consultados

- Motion for React — https://motion.dev/docs/react
- React Bits — https://reactbits.dev/
- 21st.dev — https://21st.dev/
- GSAP — https://gsap.com/docs/v3/
- Cult UI — https://www.cult-ui.com/
- Refero Styles — https://styles.refero.design/
- Design Spells, Motion Sites, Spell, Uber Designer, Rebrand Gallery, Layers, Unlumen UI e Uiverse foram listados como referência de estética/motion; alguns não permitiram leitura automatizada nesta sessão.

## Regras extraídas e decisão para o Shark Flow

### 1. O briefing vence o "default"

A direção escolhida pelo usuário — **minimalista escuro com azul claro** — é obrigatória. Não trocar por creme/serif, não usar lima/vermelho ácido, não trocar a marca Shark Flow.

### 2. Fundar o visual no assunto

O assunto é saúde/estética/negócios locais com tráfego pago e IA. A metáfora aquática do Shark Flow aparece **uma vez**, como direção de cor e um único gesto visual (linha de correnteza/foco), não como tubarão em toda tela.

### 3. Anti-padrões proibidos na nova interface

Da skill `frontend-design`, evitar:

- SaaS-card kit: vários cards idênticos com o mesmo raio e sombra;
- eyebrow em ALL CAPS acima de todo título;
- títulos com uma única palavra colorida/itálica;
- rótulos "PALAVRA — fragmento" com em dash;
- strings com ponto médio (`A · B · C`);
- seta `→` anexada a todo link/botão;
- números 01/02/03 salvo quando for sequência real;
- stagger em cada seção e fade-slide em todos os cards;
- gradiente decorativo sem função.

Aplicação no Shark Flow: rótulos em **sentence case**, sem setas decorativas, sem numeração decorativa, uma única entrada de conteúdo por carregamento.

### 4. Tipografia

- Uma família: **Inter** (já self-hosted). Sem nova dependência, sem display serif.
- Escala: 12 / 14 / 16 / 18 / 20 / 24 / 30. Sem textos enormes no painel.
- Números com `tabular-nums` e tracking leve negativo.
- Largura de linha ≤ 80 caracteres.
- Títulos e parágrafos em `text-wrap: balance` / `pretty`.
- Hierarquia por peso e espaço, não por caixa alta.

### 5. Cor (color-expert)

- Manter a paleta aquática, mas organizar como grafo: **tokens de referência → tokens semânticos → uso em componente**.
- Usar `color-mix(in oklch, …)` para derives (hover, soft, borders), não hex avulso em componentes.
- Contraste verificado: texto `#ECF1EE` sobre fundo `#0B0F0D` ≈ 16,89:1; secundário `#9AA6A0` ≈ 7,66:1.
- Nunca usar texto claro sobre violeta/coral/âmbar — usar `--ai-text`, `--danger-ink`, `--warning-ink`.
- Separar papéis: sucesso não pode ser o mesmo azul da ação principal; IA tem violeta próprio.
- Regra 60/30/10: ~60% fundo, ~30% superfícies, ~10% acento.

### 6. Motion

- Motion/Framer Motion é a biblioteca do app; **não instalar `motion` nem GSAP novo**. GSAP continua apenas na landing legada.
- Animação responde a ação do usuário: abrir, expandir, confirmar, trocar etapa.
- Uma entrada por página, 160–240ms, `cubic-bezier(.2,.8,.2,1)`.
- Sem loop, sem parallax, sem carrossel automático, sem atrasar leitura de dado crítico.
- `prefers-reduced-motion` desliga tudo.
- Inspirações: Motion docs (gestos/layout/AnimatePresence), React Bits/21st/Cult UI para padrões de componentes — mas implementar com os tokens do Shark Flow.

### 7. Componentes

- Button: 5 variantes (primary, secondary, ghost, outline, danger), loading com texto preservado, foco visível.
- Input/Select: borda 3:1, placeholder legível, `aria-invalid` e mensagem associada.
- Card/Panel: uma hierarquia de raio, sem sombra difusa.
- StatusBadge: cor + texto + ícone/forma.
- EmptyState: título, motivo, uma ação.
- Tooltip/glossário: acessível por teclado e persistente no foco (SC 1.4.13).
- Chat: manter stream, feedback e consentimento atuais.

### 8. Conteúdo

- Nomes em linguagem de usuário: "saldo", "campanhas", "conexões", "notificações", não "webhook", "escopo", "tenant".
- Erro explica o que aconteceu, por que e o que fazer.
- CTA diz exatamente a ação: "Conectar Instagram", "Ver insights", "Revisar proposta".
- Nenhum termo técnico sem explicação curta.

## Critério de aceite adicional da Fase 1

- [ ] Nenhum ALL-CAPS decorativo na nova interface.
- [ ] Nenhuma seta decorativa em links/botões novos.
- [ ] Nenhum card idêntico repetido em excesso na primeira tela.
- [ ] Uma única animação de entrada no dashboard, reduced-motion respeitado.
- [ ] Nenhuma cor hardcoded em componentes novos.
- [ ] Contraste AA verificado nos tokens alterados.
