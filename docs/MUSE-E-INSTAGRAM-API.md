# Muse e Instagram API — verificação oficial

Pesquisa feita em **14/12/2026** diretamente na documentação oficial da Meta:

- https://developers.facebook.com/docs/
- https://dev.meta.ai/docs/
- https://developers.facebook.com/docs/instagram-platform/instagram-graph-api/
- https://developers.facebook.com/docs/instagram-platform/insights
- https://developers.facebook.com/docs/instagram-platform/comment-moderation

## 1. Muse: o que é e o que não é

**Muse existe e tem API pública**, mas é um conjunto de **modelos de IA**, não uma API de dados do Instagram.

Fatos verificados:

| Item | Documentação oficial |
|---|---|
| Nome do produto | Meta Model API (modelos Muse) |
| Base URL | `https://api.meta.ai/v1` |
| Autenticação | Bearer token `MODEL_API_KEY` |
| Modelos | Muse Wonder, Muse Spark, Muse Ember, Muse Image, Muse Voice Transcribe, SAM 3.1 |
| Modelos abertos | Muse Spark Open e Muse Glimmer (pesos baixáveis, execução própria) |
| Compatibilidade | Responses API, Chat Completions (OpenAI-compatible) e Messages API (Anthropic-compatible) |
| Cobrança | Pay-as-you-go; há página de pricing/rate limits e "Contact Sales" |
| Status | Muse Wonder em preview; muse-spark-1.3 etc. em Standard mode; Contributor mode até 16/12/2026 |

### Conclusão sobre Muse

O Shark Flow **pode** usar Muse como provedor de IA (no mesmo papel de Gemini/OpenAI), desde que o usuário forneça `MODEL_API_KEY`.

**Não se pode** usar Muse para:

- ler dados privados do Instagram;
- obter seguidores, comentários ou métricas de terceiros;
- acessar modelos internos ou " routines" do Instagram;
- substituir a Instagram Graph API.

Muse é um modelo de linguagem/multimodal. Instagram Graph API é a fonte autorizada de dados do Instagram. São coisas distintas.

## 2. Instagram Graph API — o que a API permite

A Instagram API with Facebook Login permite a contas **profissionais** (Business/Creator):

- obter e gerenciar mídia publicada;
- gerenciar e responder comentários;
- identificar menções (@mentioned);
- buscar mídia por hashtag;
- obter metadados básicos e métricas de outras contas Business/Creator;
- publicar conteúdo;
- medir interação de mídia e perfil.

### Limitações oficiais importantes

- **Não acessa contas pessoais** (não-Business/não-Creator).
- stories: publicação apenas para contas business.
- ordenação de resultados não é suportada.
- paginação por cursor; somente User Insights suporta paginação por período.
- Advanced Access é necessário quando o app atende contas que o desenvolvedor não possui/gerencia.
- não há acesso a identidade individual de seguidores nem histórico comportamental privado.
- dados de User Metrics ficam armazenados até 90 dias, salvo exceção documentada.
- métricas inexistentes retornam conjunto vazio, não `0`.

### Insights disponíveis (quando autorizados)

Host `graph.facebook.com` com permissões `instagram_basic` e `instagram_manage_insights` (ou equivalents do Unified/Instagram Login):

- `GET /<IG_USER_ID>/insights` — métricas da conta (ex.: `views`, `viewers`, `profile_views`).
- `GET /<IG_MEDIA_ID>/insights` — métricas por mídia (ex.: `views`, `viewers`, `total_interactions`).
- `total_likes`, `total_comments`, `total_views`, `total_viewers` para contagens agregadas incluindo mídia promovida.
- `follower_demographics_percentage` e `active_follower_count` quando disponíveis e autorizados.

Algumas métricas não existem para contas com menos de 100 seguidores. Algumas não estão disponíveis no Instagram Login (ex.: `viewers`, `total_views`, demografia).

## 3. Automação de comentários — caminho oficial

A moderação de comentários usa:

- `GET /<IG_MEDIA_ID>/comments` e `GET /<IG_MEDIA_ID>/ordered_comments`;
- `GET /<IG_COMMENT_ID>/replies`;
- `POST /<IG_COMMENT_ID>/replies` para responder;
- `POST /<IG_COMMENT_ID>` para ocultar/desocultar;
- `DELETE /<IG_COMMENT_ID>` para excluir;
- webhooks `comments` e `live_comments` — a Meta recomenda webhooks para evitar rate limiting.

Permissões (Facebook Login): `instagram_basic`, `instagram_manage_comments`, `pages_read_engagement`; respostas privadas exigem `instagram_manage_messages`.

O webhook traz comment ID, texto, username e media ID. **Não traz dados privados do autor além do permitido pelo escopo.**

Regras para o Shark Flow:

1. usar somente endpoints oficiais;
2. nunca tentar contornar limites de API;
3. nunca responder sem registro no log de auditoria;
4. modos: automático, aprovação e desativado;
5. assuntos sensíveis (preço, dados pessoais, reclamação) vão para atendimento humano;
6. sem credencial/permissão, a interface mostra "depende de configuração" — nunca simula resposta enviada.

## 4. Concorrentes e tendências

A API permite **metadados básicos e métricas de outras contas Business/Creator** quando autorizado. Não há acesso a métricas privadas de concorrentes.

Portanto:

- público: frequência observável, formatos, temas, publicações com repercussão visível, diferenças de posicionamento;
- estimativa: apenas quando houver método claro e dados suficientes, sempre rotulada como estimativa;
- indisponível: dados privados, receita, conversões, alcance não autorizado, seguidores individuais.

Nunca inventar número. Sempre separar **dado público**, **estimativa** e **indisponível**.

## 5. Impacto na arquitetura do Shark Flow

- Manter Gemini/OpenAI como provedores atuais; adicionar Muse como opção futura via `MODEL_API_KEY`.
- Criar serviço `InstagramGraphClient` separado de `MetaAdsClient`.
- Nenhuma funcionalidade de "Muse dentro do Instagram" deve ser implementada.
- Toda análise de Instagram deve declarar: período analisado, origem dos dados, permissões usadas e o que ficou de fora.
- Automação de comentários depende de webhook + `instagram_manage_comments`; sem isso, apenas rascunhos locais.
