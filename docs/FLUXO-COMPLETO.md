# Fluxo completo do Shark Flow

Este documento descreve o que a plataforma faz de ponta a ponta e, principalmente, **o que ainda depende de credenciais externas**. Nenhum resultado, preço, prazo ou garantia é prometido.

## 1. Primeiro acesso

Na primeira tela a pessoa escolhe:

- **Nunca mexi com anúncios** → modo iniciante: linguagem simples, glossário e passo a passo.
- **Já trabalho com tráfego pago** → modo profissional: métricas densas, comparações e atalhos.

A escolha fica no perfil da organização e pode ser trocada em **Configurações → Como você quer usar o Shark Flow?**.

## 2. Conectar a Meta

O fluxo preferido é OAuth oficial (`/api/integrations/meta/oauth/start`). Existe também orientação para token manual como fallback. O token é cifrado em repouso com AES-256-GCM e nunca é exibido depois de salvo.

Enquanto `META_APP_ID`, `META_APP_SECRET` e `TOKEN_ENCRYPTION_KEY` não forem configurados, a interface mostra o que depende de conexão — não simula uma conta conectada.

## 3. Criar campanha com a IA

Wizard em seis perguntas: nicho, objetivo, cidade, link, vídeo e investimento mensal informado pela própria pessoa. Há opção "não sei, me ajuda" e correção isolada de qualquer resposta.

O resumo final é montado só com as respostas dadas. O orçamento diário, quando há valor informado, é uma derivação simples: valor mensal ÷ 30. Sem valor, aparece "Não informado".

## 4. Criativos

- **Pesquisa de referências:** a pessoa cola materiais de anúncios que viu; a IA extrai padrões gerais. É proibido copiar criativo de concorrente. A leitura automática da Biblioteca de Anúncios depende de acesso/permissões da Meta e não é ativada sem credenciais.
- **Roteiro:** o assistente gera gancho, fala por bloco, cenário, enquadramento vertical, legendas e CTA.
- **Vídeo cru:** o upload valida formato e tamanho, grava fora de `public/` e cria um registro auditoriável. A edição por IA produz um **plano** (cortes de silêncio quando detectados, legendas, formato, capa, variações, música livre de direitos). A aplicação real depende de processamento de vídeo e não é fingida.

## 5. Montagem, publicação e ativação

A montagem replica o que a pessoa respondeu: objetivo em linguagem simples, público, cidade, posicionamentos, destino e orçamento. A revisão é obrigatória.

Publicação e ativação exigem:

1. aprovação explícita (frase de confirmação digitada);
2. conexão Meta ativa com escopo de gerenciamento;
3. flag de execução habilitada no servidor.

Sem isso, o sistema registra o bloqueio e responde com mensagem clara. Quando publicada, a campanha entra **pausada**; ativar exige outra confirmação explícita.

## 6. Ajustes por linguagem natural

A pessoa escreve pedidos como "aumenta o orçamento" ou "para essa campanha". A IA traduz em uma prévia **antes → depois**, sem executar diretamente. Aumentos acima do limite do plano e exclusões pedem confirmação reforçada. Toda decisão fica no log de auditoria.

## 7. Créditos

A pessoa informa livremente quanto quer colocar. O saldo e o histórico ficam visíveis. Sem gateway PIX configurado, a plataforma **não gera QR code falso e não promete liberação de créditos**. A revenda de créditos e o repasse para a conta do anúncio precisam respeitar as políticas da Meta; se não forem permitidos, o modelo alternativo é o de agência, com o cliente pré-pagando a plataforma.

## 8. Notificações no WhatsApp

Opt-in explícito com número e Verificação. O envio só começa quando a WhatsApp Business Cloud API estiver configurada e o número verificado. Não há spam: apenas eventos de saldo e campanha pausada por falta de saldo.

## 9. Limites duros

- Nada é publicado sem confirmação humana.
- Nenhum número é inventado; dado ausente é informado como ausente.
- Token nunca é exibido completo nem salvo em texto puro.
- Dados de demonstração continuam rotulados.
- Todas as ações sobre a conta de anúncios são auditadas.
