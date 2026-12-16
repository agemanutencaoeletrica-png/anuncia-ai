# Instruções do projeto (lidas a cada sessão)

Dono: AGE Elétrica e Pintura. Idioma: **português do Brasil**. Estilo pedido: profissional, objetivo, sincero, sem erros.
Dizer o que foi testado e o que não foi. O dono faz o merge das PRs e roda os SQLs; eu implemento, testo e abro a PR (via `gh api`).

## O que é
**Anuncia Aí**: app para empresas criarem artes com a marca e postarem nas redes; assinatura mensal/anual (Mercado Pago, cartão ou Pix),
liberação e bloqueio automáticos, avisos de vencimento, vitrine/guia "AGE Conecta", indique e ganhe, painel do dono.
Páginas: `index.html` (site), `app.html` (clientes), `admin.html` (dono), `guia.html`/`vitrine.html` (públicas), `termos.html`, `privacidade.html`.
Estática (GitHub Pages) + Supabase próprio (projeto `anuncia-ai`, separado do `age-servicos`). Passo a passo completo: `LEIA-ME.md`.

**Endereço público (GitHub Pages):** `https://agemanutencaoeletrica-png.github.io/anuncia-ai/` — app `.../app.html`, vendas `.../vendas.html`,
convite do grupo `.../grupo.html`, painel do dono `.../admin.html`. Usar nos anúncios e nas respostas do WhatsApp.

## Regra permanente (dono, 13/12/2026): como enviar vídeos
**Sempre que eu enviar um vídeo ao dono**, escrever na mensagem, para cada arquivo: o **nome do arquivo**, se está **SEM SOM** ou **COM SOM** (voz) e, se for para
**trocar no app**, o **nome final exato do arquivo no repositório** (o arquivo já sai salvo com esse nome) e **em que parte do app entra** (aba 🎬 Como usar, `vendas.html`).
Vídeo só para aprovar: dizer que ainda não entra no app. Mudou o vídeo = nome novo (cache); dizer o nome antigo que sai.

## Regras
- **Nunca** pedir/guardar segredos (Access Token do Mercado Pago, chave do Brevo, service_role, WhatsApp token). Ficam só em Edge Functions → Secrets.
  No `config.js` só a chave publishable.
- Subir `CACHE` em `sw.js` (`anuncia-vNN`) a cada mudança em arquivo servido.
- Segurança do banco: a empresa só altera perfil por funções `security definer`; validade, status e pagamento só pelo servidor/dono. Não abrir
  `update` direto na tabela `empresas`. Toda tabela nova com RLS.
- Pagamento: o tempo liberado vem do que o Mercado Pago cobrou (plano gravado pelo servidor). O webhook sempre confere o pagamento na API do MP.
- `MP_PIX_TESTE=1` só em teste; **nunca em produção**.

## Estado (08/12/2026)
- Banco montado (12 tabelas), dono cadastrado em `admins`, 4 funções no ar (`assinar`, `mp-webhook`, `cobranca-diaria`, `telegram`) com Verify JWT desligado.
- Termos e Privacidade escritos (texto-modelo, **revisar com advogado antes de vender**).
- Faltava: segredos completos (Brevo, `MP_WEBHOOK_SECRET`, `APP_URL`, `CRON_SECRET`), `agendar.sql` (cobrança diária), GitHub Pages,
  teste de ponta a ponta com credenciais de teste, depois token de produção.
- Ligar "Confirm email" no Supabase depois do Brevo (evita testes grátis em excesso).
- `SUPORTE_EMAIL` no `config.js` está vazio.

- Agendamento no Telegram (opcional, ainda não ligado no servidor até o dono rodar os SQLs): tabela `telegram_agenda` + bucket privado `agendadas`, função `telegram-agenda` (cron */10), botão em Criar arte. Não há publicação automática no Instagram/Facebook (exige revisão da Meta).

- Aba **📎 Arte pronta**: imagens feitas fora do app vão direto para publicar (postar, baixar, Telegram, agendar), sem alterar o desenho; só ganham a faixa "Feito com Anuncia Aí" (QR) embaixo e legenda com contatos e links.
- Aba **📚 Biblioteca** + rotina diária no Telegram: tabelas `telegram_biblioteca` e `telegram_rotina`, bucket privado `biblioteca` (`supabase/biblioteca-telegram.sql`);
  a rotina roda dentro da função `telegram-agenda` (mesmo cron de 10 min): 1 arte por dia na hora escolhida (Brasília), alterna categorias, usa a mais antiga em cada uma.
  A escolha é replicada em JS no `app.js` (`escolherArteBib`) só para a prévia: manter igual à `escolherArte` da função.

## Projeto irmão
`age-alfa-painel` (painel de serviços da AGE) tem o seu próprio `CLAUDE.md`.
- Aba **🎬 Como usar**: vídeos em `videos/*.mp4` (dados simulados, sem áudio) com legenda escrita ao lado, sincronizada pelos tempos em `verVideos` (refazer os tempos se regravar os vídeos). O QR da faixa "Feito com Anuncia Aí" é preto, com módulos de tamanho inteiro (decodificado com OpenCV em teste); o `sw.js` não guarda `.mp4`.
- Botão **🎬 Vídeo (Reels/Status)** em Criar arte: grava no aparelho (MediaRecorder + canvas) 8 s verticais 1080×1920 com zoom suave, sempre em formato story; MP4 quando o navegador deixa, senão WEBM. Compartilha pelo menu do celular ou baixa.

- **Página de vendas**: `vendas.html` (exemplos em canvas, vídeos de `videos/`, planos lidos do Supabase, FAQ, `?ind=` repassado ao app). Não escrever preço no HTML.
- **Publicar por rede**: aba `📲 Como publicar` (`verRedes`, passo a passo; textos podem ficar velhos quando as redes mudarem os botões) e botões "Copiar a legenda ajustada" em Criar arte e Arte pronta (`R.legendaRede`: Instagram/TikTok/Kwai trocam links por "link na bio/perfil"; X corta em 275 pela contagem do X, `R.contaX`; Facebook/WhatsApp = legenda normal). Só o Telegram publica sozinho.
- Botão **✖️ Abrir o X com o texto** (`x.com/intent/post?text=`): só abre o compose com o texto; a imagem o cliente anexa. Sem API do X.
- **Vídeo**: `gerarVideo` põe a arte numa cena 1080×1920 dentro da área segura de Reels/Story (topo 140, base 320, fundo = a própria arte desfocada) e dá zoom de 5%. Na **Biblioteca**, cada arte tem **📱 Story/Status** (JPG 1080×1920) e **🎬 Vídeo**; a rotina diária do servidor continua mandando a arte original ao Telegram.
- **Aviso da rotina** (`avisoRotina`, aba Biblioteca): mostra faixa vermelha se a última tentativa falhou, se hoje não saiu publicação depois do horário (+1 h; janela do servidor = 6 h, `JANELA_ROTINA_H` em `app.js` e na função devem ficar iguais) ou se não roda há 2+ dias. Usa só `telegram_rotina` (sem SQL novo).
- **Estilo da arte** (Criar arte → "🎨 Estilo"): `arte.estilo` {fonte, escala, cor1, cor2, txt, ajuste, fotoTam} vai em `R.desenhar(…, estilo)` e no rascunho do aparelho. Fontes são as do aparelho (Impact/Georgia etc.; mudam entre PC e celular). `desenhar` mede o conteúdo (`ULT`) e, se não couber, encolhe a foto (2ª passada); no Quadrado o layout é compacto. A faixa "Feito com Anuncia Aí" e o código de indicação não mudam.
- Menu do app: **Minha marca** vem antes de **Criar arte** (`ABAS` em `app.js`). Sem hash na URL, o app abre em Minha marca se a empresa ainda não tem logo; com logo, abre em Criar arte.
- **Biblioteca → ⬇ Baixar**: baixa a arte original (PNG/JPG/WEBP como guardada, sem faixa nem alteração) e copia a legenda; Story/Vídeo continuam separados.
- **Frase do dia automática** (Telegram): opção na aba Biblioteca (`frase_ativa`/`frase_tema` em `telegram_rotina`, SQL `supabase/frase-telegram.sql`). A função `telegram-agenda` manda a frase em **texto** no horário da rotina, espera 30 s e manda a arte; não sai se a arte do dia já saiu; funciona mesmo com a rotina de artes desligada. As listas `FRASES`/`FRASES_RAMO`/`grupoRamo` estão **copiadas** em `index.ts` (a função é colada num arquivo só): manter iguais às de `artes.js`. Sem o SQL novo, a função e o app continuam como antes.
- **Grupos extras na rotina**: `telegram_rotina.canais_extra` (até 3 `@grupo`/ids; SQL `supabase/grupo-extra-telegram.sql`). A função manda a frase e a arte do dia ao canal principal e depois a cada extra; se um extra falhar, o principal já saiu, nada repete e o aviso "Saiu no canal, mas não em: …" aparece na Biblioteca. O robô precisa estar dentro do grupo.
- **Grupo Anuncia Aí BH** (aba 🤝 Comunidade, cartão no topo): botão "Entrar no grupo" (`t.me/anunciaai_bh`) + botão "Instalar o Telegram" conforme o aparelho (Android → Play Store, iPhone → App Store, PC → desktop.telegram.org).
- Página de convite `grupo.html` (link para divulgar: instalar Telegram conforme o aparelho + entrar no grupo) e seção "Grupo no Telegram" em `vendas.html` apontando para ela.

- **✉️ Comunicados** (aba do painel do dono, `comunicados.js`, SQL `supabase/comunicados.sql`): guarda o comunicado (título, texto, público, data para sumir) e mostra todos os contatos/redes dos clientes (e-mail, WhatsApp, Instagram, site, `redes`). Canais: faixa dentro do app (tabela `comunicados`, lida em `app.js` `comunicadosNoApp`; "Entendi" guarda no aparelho), e-mail automático (função `comunicado-email`, Brevo, uma vez por cliente via `avisos` tipo `com`+8 do id), link do WhatsApp por cliente (wa.me) e CSV de contatos. Instagram/outras redes: só link do perfil (sem envio automático). Consentimento: `empresas.aceita_comunicados` (padrão ligado; caixa em Minha marca → RPC `definir_comunicados`); quem desligou não recebe nem entra nos envios. Sem o SQL, o app e o painel seguem normais (painel avisa).

## Onde paramos (10/12/2026) — Anuncia Aí
- Todas as PRs até a #58 estão **mescladas**; nenhuma aberta. `sw.js` em `anuncia-v60`.
- **Campanha Black Friday / 1 mês grátis até 15/01/2027** (decisão do dono): textos do app, site, vendas, convite e Termos dizem **30 dias** de teste;
  faixa preta "🔥 BLACK FRIDAY" no topo de `app.html` e `vendas.html` (some sozinha após 15/01/2027 pelo relógio do aparelho).
  O servidor só dá 30 dias depois de rodar `supabase/teste-30-dias.sql` (muda o `default` de `empresas.valido_ate`; só vale para contas novas).
  **Depois de 15/01/2027:** rodar o comando de voltar a 7 dias (comentado no mesmo SQL) e trocar os textos "30 dias" por "7 dias" (app.js, index/vendas.html, publico.js, termos.html, LEIA-ME).
  O direito de arrependimento de 7 dias dos Termos (CDC) não muda.
- **Grupo do Telegram `@anunciaai_bh` é gratuito para sempre** (dono): cartão da aba Comunidade e `grupo.html` com ícone BH (`grupo-bh.png`), selo da promoção e links
  Play Store / App Store / Computador sempre visíveis. Não prometemos que a publicação automática no Telegram continue grátis após o teste.
- Artes de divulgação feitas (fora do repo): convite do grupo e anúncio Black Friday "Fale com a gente" (feed 1080x1080 e Status 1080x1920). Anúncio pago no WhatsApp
  Business: objetivo "Enviem uma mensagem para você" + mensagem de saudação com o link do grupo (não usar link `t.me` direto: a Meta pode reprovar).
- **Dono precisa fazer:** rodar `teste-30-dias.sql`; confirmar se a rotina enviou ao grupo (rodar `supabase/grupo-extra-telegram.sql`, colar de novo o código na função
  `smart-action`, robô dentro do grupo, campo na Biblioteca); apagar a linha `===` das legendas de pintura. Falta o endereço público do site para anúncios.
- Não testado em aparelho real: botões do grupo/Play Store; envio ao grupo extra; cadastro de conta nova com 30 dias.
- **Assistente de IA no app** (ajuda a criar arte/legenda via API do Claude numa função do Supabase): ideia **adiada pelo dono para quando houver clientes**. Pontos a decidir na hora: custo e limite por cliente, aviso em Privacidade/Termos (dados vão à API), chave só nos segredos do Supabase.
- Oferecido e não feito: refazer Imóveis/Serviços/Vantagens/Capa da Elaine com as tabelas novas; versões Story das tabelas; auditoria imutável.
- **Arte sem foto + vídeo (16/12/2026, sem SQL; `artes.js` `semFoto`, `cenaVertical` em `app.js`)**: nos modelos Promoção, Divulgar e Novidade, sem foto **não se desenha mais a caixa "📷 sua foto aqui"** (aparecia na arte e no vídeo, queixa de uma cliente); o título e o texto ficam 30–50% maiores e centralizados na altura livre. Antes e depois continua mostrando o aviso (precisa das fotos). Contatos do rodapé maiores no Story. No vídeo, o fundo da cena é a arte ampliada e desfocada (miniatura 9×16 esticada, funciona sem `ctx.filter`) e o zoom é de 5%. Testado com Chromium e marca escura simulada (sem foto, com foto, cena do vídeo); **não** no celular. A duração de 3,4 s do vídeo que a cliente mandou (esperado 8 s) **não foi explicada nem corrigida**: causa desconhecida (pode ser o WhatsApp ou a gravação no navegador do celular dela); pedir a ela para gerar de novo e baixar direto, e conferir a duração.
- **Aviso de foto + prévia do vídeo (16/12/2026, sem SQL; `antesDeSair`/`dicaFoto` em `verCriar`, `previaVideo` e guarda de visibilidade em `gerarVideo`, `app.js`)**: nos modelos com foto (Promoção, Divulgar, Novidade, Antes e depois), faixa "💡 Com a foto…" enquanto faltar foto e, ao tocar em Postar, Baixar ou 🎬 Vídeo sem foto, pergunta (OK = escolher a foto agora; Cancelar = seguir sem). O vídeo (Criar arte e Biblioteca) agora abre uma **prévia** com duração medida ("⚠️ saiu com X s" se < 6,5 s, com "🔁 Refazer"), antes de compartilhar/baixar; durante a gravação o botão diz "não saia desta tela" e, se o app ficar em segundo plano, a gravação é recusada com aviso (causa provável de vídeos curtos). Testado com Chromium (gravação de 2 s medida em 1,9 s; saída da tela recusada); a pergunta de foto só teve a sintaxe conferida, **não** o clique; nada no celular.
- **Exemplos por ramo + movimento do vídeo (16/12/2026, sem SQL; `EXEMPLOS_RAMO`/`exemploRamo` em `artes.js`, `quadro` em `gerarVideo`)**: os textos que vêm preenchidos em Promoção, Divulgar, Novidade e Serviços agora seguem o ramo da empresa (grupos de `grupoRamo`: obra, comida, beleza, comércio, saúde, pets, carro, negócio; sem ramo = exemplo antigo "Pizza grande"). Só vale para campos ainda não preenchidos (rascunho antigo não muda; "Limpar" volta ao exemplo do ramo). `grupoRamo` ganhou palavras (drenagem, massagem, depilação, maquiagem, cabelo → beleza; fisio, nutri, psicolog, dentista, odonto → saúde) **também em `supabase/functions/telegram-agenda/index.ts`** (cópia: colar de novo a função no Supabase para valer lá). Vídeo: a arte sobe e aparece em ~0,9 s, desliza de leve e um brilho passa de 2,2 s a 3,6 s (zoom 5%). Testado com Chromium (frames de 0,3 s, 3 s e 4,5 s; exemplos por ramo); não no celular.
- **Aviso de cliente novo ao dono no Telegram (16/12/2026; função `supabase/functions/aviso-cliente-novo/index.ts` + SQL `supabase/agendar-aviso-cliente-novo.sql`, projeto `anuncia-ai`)**: a cada 5 min (pg_cron) a função procura empresas criadas nas últimas 24 h e manda ao dono (robô do próprio dono, **não** o das empresas) nome, ramo, cidade, WhatsApp, Instagram e hora do cadastro; cada empresa é avisada uma vez só (`avisos`: tipo `novo`, canal `dono`, aparece em "Avisos enviados" como "cliente novo (aviso ao dono)"). Segredos novos só no Supabase: `DONO_TELEGRAM_TOKEN` e `DONO_TELEGRAM_CHAT_ID` (+ `CRON_SECRET` que já existe); Verify JWT desligado. Texto simples (sem formatação). Testado com Supabase e Telegram simulados (1 nova avisada, 1 já avisada pulada, 401 sem segredo); **não** com Telegram real nem com pg_cron/SQL em banco real. Sem a função/SQL nada muda no app.
- **Pendência do dono (16/12/2026, "fazer depois"): ligar o aviso de cliente novo.** PR #71 mesclada, mas **nada roda até o dono fazer**: (1) criar um robô só dele no @BotFather e mandar uma mensagem a ele; (2) abrir `https://api.telegram.org/bot<CÓDIGO>/getUpdates` e achar `"chat":{"id":NÚMERO}`; (3) Supabase → `anuncia-ai` → Edge Functions → criar `aviso-cliente-novo` colando `supabase/functions/aviso-cliente-novo/index.ts`, Verify JWT desligado; (4) Secrets `DONO_TELEGRAM_TOKEN` e `DONO_TELEGRAM_CHAT_ID`; (5) SQL Editor → rodar `supabase/agendar-aviso-cliente-novo.sql` trocando `SEU-PROJETO` e `SEU-SEGREDO` (= `CRON_SECRET`). Nunca pedir os valores dos segredos.
- **🖼️ Imagem de exemplo por ramo (16/12/2026, sem SQL; `ilustracao` em `artes.js`, botão `#ar-exemplo` em `verCriar`)**: nos modelos de 1 foto (Promoção, Divulgar, Novidade) o botão "🖼️ Usar imagem de exemplo" coloca no lugar da foto um **desenho** do ramo (casa+lata de tinta, pizza, flor de lótus, sacola, coração com cruz, pata, carro, gráfico; grupo de `grupoRamo`) nas cores da marca, desenhado no aparelho (sem arquivo externo, sem direitos autorais; ~37 KB em JPEG). **Não é foto**: o texto avisa para trocar pela foto do trabalho. Testado com Chromium (as 8 ilustrações e uma arte Story com marca escura); o clique do botão no app e o celular **não** foram testados. Para trocar por fotos reais seria preciso o dono mandar imagens com direitos de uso.
- **🚀 Primeiros passos (16/12/2026, sem SQL; `verComecar`/`prepararPrimeira`/`precisaComecar` em `app.js`, `coresDoLogo` em `artes.js`, rota `#comecar`)**: conta nova (criada há ≤ 3 dias e sem o aviso `an_comecar_ok_<id>` no aparelho) abre num assistente de 3 passos: (1) logo + **cores sugeridas a partir do logo** (editáveis), (2) **primeira arte pronta** (modelo Divulgar, nome/ramo/cidade/contatos da empresa, textos do ramo, **sem desenho de exemplo**: layout limpo só com texto), com "Mudar texto e foto" (vai a Criar arte) ou "Gostei", (3) Postar/Baixar/Copiar legenda. "Pular" e "Criar mais artes" encerram. Depois do cadastro (`criar_empresa`) o app vai para `#comecar` em vez de `#marca`. Testado com Chromium e Supabase simulado (logo → cores, salvar_perfil, arte 1080×1350, passo 3, flag gravada); **não** no celular, e o botão Postar (compartilhar) só existe em navegador com Web Share. Dono pediu visual **profissional, não amador**: preferir layouts limpos a desenhos simples (a "🖼️ Imagem de exemplo" por ramo é clip-art simples; considerar tirar ou trocar por fotos reais).

