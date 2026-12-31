// Anuncia Aí — função "telegram-agenda" (Supabase Edge Function)
// Chamada pelo cron a cada 10 minutos (ver supabase/agendar-telegram.sql). Faz duas coisas:
// 1) publica no Telegram da empresa as artes agendadas cujo horário chegou (telegram_agenda);
//   * só publica se o acesso da empresa estiver liberado e o robô configurado;
//   * se o horário passou há mais de 6 horas (servidor parado), não publica: marca erro;
//   * cada item é "reservado" (pendente -> enviando) antes de enviar: nunca publica em duplicidade.
// 2) rotina diária (telegram_rotina + telegram_biblioteca): 1 arte por dia, na hora escolhida (Brasília),
//    alternando as categorias e usando, em cada uma, a arte que está há mais tempo sem sair.
//   * o dia é "reservado" antes de enviar: no máximo 1 publicação por empresa por dia;
//   * se passou mais de 6 horas do horário escolhido, espera o dia seguinte.
// 3) frase do dia (opcional, telegram_rotina.frase_ativa): uma mensagem de texto por dia, no mesmo horário da rotina,
//    ~30 segundos ANTES da arte. No máximo 1 por empresa por dia; não sai se a arte do dia já saiu.
// 4) divulgação do Anuncia Aí nos grupos (opcional, telegram_rotina.divulga_ativa): imagem + texto do dia, só nos grupos extras, em horário próprio.
// Configuração em "Verify JWT": DESLIGADO (protegida pelo CRON_SECRET).

const env = (k: string) => (globalThis as any).Deno ? (globalThis as any).Deno.env.get(k) : (globalThis as any).process?.env?.[k];
function chaveServidor() {
  const antiga = env("SUPABASE_SERVICE_ROLE_KEY");
  if (antiga) return antiga;
  try { const k = JSON.parse(env("SUPABASE_SECRET_KEYS") || "{}"); return k.default || Object.values(k)[0] || ""; } catch { return ""; }
}
const ATRASO_MAXIMO_MS = 6 * 3600 * 1000;
const LOTE = 20;
const JANELA_ROTINA_H = 6;
const ESPERA_FRASE_MS = 30 * 1000; // a frase sai uns 30 segundos antes da arte do dia

async function db(caminho: string, op: any = {}) {
  const r = await fetch(env("SUPABASE_URL") + "/rest/v1/" + caminho, {
    method: op.method || "GET",
    headers: {
      apikey: chaveServidor(), Authorization: "Bearer " + chaveServidor(),
      "Content-Type": "application/json", Prefer: op.prefer || "return=representation",
    },
    body: op.body === undefined ? undefined : JSON.stringify(op.body),
  });
  const t = await r.text();
  if (!r.ok) throw new Error("Banco: " + r.status + " " + t);
  return t ? JSON.parse(t) : null;
}

// mesma regra de public.acesso_liberado: teste ou ativa dentro da validade (cartão: 3 dias de tolerância)
export function liberada(e: any, agora = Date.now()) {
  const fim = new Date(e.valido_ate).getTime();
  const cartao = e.status === "ativa" && e.metodo === "cartao" && !!e.mp_assinatura;
  return (e.status === "teste" || e.status === "ativa") && (fim > agora || (cartao && fim + 3 * 864e5 > agora));
}

export function erroTelegram(desc: string) {
  const d = String(desc || "");
  if (/unauthorized|invalid token|not found/i.test(d) && /bot|unauthorized/i.test(d)) return "O código do robô não vale mais. Pegue de novo no @BotFather e salve em Minha marca.";
  if (/chat not found/i.test(d)) return "Canal não encontrado. Confira o @ do canal e se o robô foi adicionado nele.";
  if (/not enough rights|need administrator|not a member|bot was kicked|have no rights/i.test(d)) return "O robô não pode publicar no canal. Coloque o robô como administrador com a permissão \"Publicar mensagens\".";
  if (/too many requests|retry after/i.test(d)) return "O Telegram pediu para esperar. Será preciso agendar de novo.";
  return "Telegram: " + d;
}
async function tg(token: string, metodo: string, corpo: FormData | Record<string, unknown>) {
  const ehForm = corpo instanceof FormData;
  const r = await fetch("https://api.telegram.org/bot" + token + "/" + metodo, {
    method: "POST",
    headers: ehForm ? undefined : { "Content-Type": "application/json" },
    body: ehForm ? corpo as FormData : JSON.stringify(corpo),
  });
  const j = await r.json().catch(() => ({ ok: false, description: "resposta inválida (" + r.status + ")" }));
  if (!j.ok) throw new Error(erroTelegram(j.description));
  return j.result;
}

async function baixarImagem(caminho: string, bucket = "agendadas") {
  const r = await fetch(env("SUPABASE_URL") + "/storage/v1/object/" + bucket + "/" + caminho.split("/").map(encodeURIComponent).join("/"),
    { headers: { apikey: chaveServidor(), Authorization: "Bearer " + chaveServidor() } });
  if (!r.ok) throw new Error(bucket === "agendadas" ? "Imagem agendada não encontrada." : "Imagem da biblioteca não encontrada.");
  return new Uint8Array(await r.arrayBuffer());
}

async function enviar(t: any, bytes: Uint8Array, legenda: string, aoSairFoto?: () => void) {
  legenda = String(legenda || "").slice(0, 4096);
  const fd = new FormData();
  fd.append("chat_id", t.canal);
  fd.append("photo", new Blob([bytes], { type: "image/jpeg" }), "arte.jpg");
  const curta = legenda.length <= 1024;
  if (curta && legenda) fd.append("caption", legenda);
  await tg(t.token, "sendPhoto", fd);
  if (aoSairFoto) aoSairFoto();
  if (!curta) await tg(t.token, "sendMessage", { chat_id: t.canal, text: legenda, disable_web_page_preview: true });
}

async function processar(item: any, agora: number) {
  // reserva: só quem conseguir mudar pendente -> enviando publica
  const r = await db("telegram_agenda?id=eq." + item.id + "&status=eq.pendente", { method: "PATCH", body: { status: "enviando" } });
  if (!r || !r.length) return "ja_reservada";
  const fim = async (status: string, erro: string | null) => {
    await db("telegram_agenda?id=eq." + item.id, { method: "PATCH", prefer: "return=minimal", body: { status, erro, enviada_em: status === "enviada" ? new Date().toISOString() : null } });
  };
  try {
    if (agora - new Date(item.publicar_em).getTime() > ATRASO_MAXIMO_MS) { await fim("erro", "Passou do horário em mais de 6 horas e não foi publicada. Agende de novo."); return "expirada"; }
    const empresa = (await db("empresas?select=*&id=eq." + item.empresa_id))[0];
    if (!empresa || !liberada(empresa, agora)) { await fim("erro", "Acesso pausado: regularize a assinatura. Agende de novo depois."); return "bloqueada"; }
    const t = (await db("telegram?select=canal,token&empresa_id=eq." + item.empresa_id))[0];
    if (!t) { await fim("erro", "Telegram não está configurado em Minha marca."); return "sem_telegram"; }
    const bytes = await baixarImagem(item.imagem);
    await enviar(t, bytes, item.legenda);
    await fim("enviada", null);
    // a imagem não precisa mais ficar guardada
    await fetch(env("SUPABASE_URL") + "/storage/v1/object/agendadas/" + item.imagem.split("/").map(encodeURIComponent).join("/"),
      { method: "DELETE", headers: { apikey: chaveServidor(), Authorization: "Bearer " + chaveServidor() } }).catch(() => {});
    return "enviada";
  } catch (e) {
    console.error(e);
    await fim("erro", String((e as Error).message || e).slice(0, 300)).catch(() => {});
    return "erro";
  }
}

// ---------- rotina diária da biblioteca ----------
const norm = (c: unknown) => String(c || "").trim().toLowerCase();

// Escolhe a próxima arte: começa na categoria da vez, passa para a seguinte se ela não tiver arte ativa;
// dentro da categoria usa a que está há mais tempo sem sair (nunca publicada primeiro; empate: a mais antiga).
// Sem categorias escolhidas, usa todas as artes ativas como um grupo só.
export function escolherArte(artes: any[], categorias: string[], proxima: number) {
  const ativas = (artes || []).filter((a) => a && a.ativa !== false);
  const antiga = (l: any[]) => l.slice().sort((a, b) => {
    const pa = a.ultima_publicacao ? new Date(a.ultima_publicacao).getTime() : -Infinity;
    const pb = b.ultima_publicacao ? new Date(b.ultima_publicacao).getTime() : -Infinity;
    if (pa !== pb) return pa < pb ? -1 : 1;
    const ca = new Date(a.criado_em || 0).getTime(), cb = new Date(b.criado_em || 0).getTime();
    return ca !== cb ? ca - cb : String(a.id).localeCompare(String(b.id));
  })[0];
  const n = (categorias || []).length;
  if (!n) { const a = antiga(ativas); return a ? { arte: a, proxima: 0 } : null; }
  const ini = ((proxima || 0) % n + n) % n;
  for (let i = 0; i < n; i++) {
    const k = (ini + i) % n, cat = norm(categorias[k]);
    const a = antiga(ativas.filter((x) => norm(x.categoria) === cat));
    if (a) return { arte: a, proxima: (k + 1) % n };
  }
  return null;
}

// dia (AAAA-MM-DD) e hora em Brasília
export function diaHoraBrasilia(agora: number) {
  const p: Record<string, string> = {};
  for (const x of new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", hourCycle: "h23" }).formatToParts(new Date(agora))) p[x.type] = x.value;
  return { dia: p.year + "-" + p.month + "-" + p.day, hora: parseInt(p.hour, 10) };
}


// ---------- destinos extras (grupos além do canal) ----------
// telegram_rotina.canais_extra: até 3 grupos/canais que recebem o mesmo (frase e arte do dia). O robô precisa estar no grupo.
// O canal principal manda como antes; se um extra falhar, o principal já saiu e o aviso aparece na Biblioteca (sem repetir envio).
export function destinosExtras(lista: unknown, principal: string) {
  const out: string[] = [];
  for (const x of Array.isArray(lista) ? lista : []) {
    const d = String(x || "").trim();
    if (!/^(@[A-Za-z][A-Za-z0-9_]{4,31}|-?\d{5,20})$/.test(d)) continue;
    if (d.toLowerCase() === String(principal || "").trim().toLowerCase() || out.some((o) => o.toLowerCase() === d.toLowerCase())) continue;
    out.push(d); if (out.length >= 3) break;
  }
  return out;
}
async function paraExtras(t: any, lista: unknown, fazer: (tt: any) => Promise<void>) {
  const falhas: string[] = [];
  for (const d of destinosExtras(lista, t.canal)) {
    try { await fazer({ ...t, canal: d }); } catch (e) { console.error(e); falhas.push(d + ": " + String((e as Error).message || e).slice(0, 120)); }
  }
  return falhas;
}

// ---------- frase do dia (texto) ----------
// Mesmas listas e mesma regra de escolha da aba Criar arte (artes.js: FRASES, FRASES_RAMO, grupoRamo, fraseDoDia):
// a frase muda sozinha a cada dia. Mantenha as listas iguais às do app.
const FRASES: Record<string, string[]> = {
  motivacional: ["Grandes obras começam com um primeiro passo bem dado.", "Não espere a hora certa: comece e ajuste no caminho.", "Cada dia é uma chance nova de fazer melhor que ontem.", "Disciplina leva aonde a motivação sozinha não chega.", "Quem não desiste já está na frente.", "Pequenos avanços todo dia viram grandes resultados.", "O cansaço passa, o orgulho do trabalho feito fica.", "Sonho grande se constrói com tarefa pequena bem feita.", "Você não precisa ser perfeito, precisa ser constante.", "Hoje é um ótimo dia para começar."],
  prosperidade: ["Prosperidade é plantar com trabalho e colher com gratidão.", "Quem trabalha com honestidade nunca fica sem caminho.", "Que a sua semana seja de portas abertas e boas oportunidades.", "Cuide do pouco e o muito virá.", "Riqueza de verdade é ter saúde, trabalho e gente boa por perto.", "Bons negócios nascem de boas relações.", "Economia de hoje é tranquilidade de amanhã.", "Onde há esforço, há colheita.", "Abundância começa quando a gente valoriza o que já tem.", "Prospere fazendo o bem: o resultado volta."],
  fe: ["Entregue o seu caminho a Deus e siga com fé.", "Quando o dia pesar, lembre: Deus está no controle.", "A fé não tira as pedras do caminho, mas dá força para passar por elas.", "Gratidão a Deus por mais um dia de trabalho e saúde.", "Tudo tem o seu tempo. Confie e continue.", "Com fé, cada recomeço é uma bênção.", "Seja luz por onde passar.", "Deus abençoe o seu trabalho e a sua casa.", "Esperança é acordar acreditando que hoje pode ser melhor.", "O que é seu está guardado. Continue fazendo a sua parte."],
  gratidao: ["Obrigado a cada cliente que confia no nosso trabalho.", "Gratidão por mais um dia de portas abertas.", "Agradecer abre caminho para coisas boas.", "Cada cliente satisfeito é a nossa maior conquista.", "Gratidão é a memória do coração.", "Hoje, agradeça por algo simples.", "Somos gratos por fazer parte da sua história.", "Obrigado pela preferência e pela indicação!"],
  trabalho: ["Fazer bem feito é a melhor propaganda.", "Capricho não se vê só na entrega, se vê nos anos seguintes.", "Qualidade é fazer certo mesmo quando ninguém está olhando.", "Serviço bom é aquele que o cliente indica.", "O detalhe faz a diferença.", "Pressa passa, o acabamento fica.", "Trabalho honesto é a base de tudo.", "Prazo cumprido é respeito com o cliente.", "Segurança não é custo, é cuidado com quem volta para casa.", "Profissional bom aprende todo dia."],
  clientes: ["Seu sorriso é o nosso melhor resultado.", "Aqui você é tratado como gostaríamos de ser tratados.", "Atender bem é o nosso jeito de agradecer.", "Você pede, a gente faz com carinho.", "Conte com a gente: estamos aqui para ajudar.", "Indicou, ganhou nossa gratidão!", "Seu bem-estar é a nossa prioridade.", "Volte sempre: a casa é sua."],
  segunda: ["Bom dia! Que a semana seja leve e produtiva.", "Nova semana, novas oportunidades.", "Café, coragem e bora trabalhar!", "Comece o dia com gratidão e termine com orgulho.", "Sexta chegou! Obrigado pela semana, até segunda.", "Bom dia! Hoje é dia de fazer acontecer.", "Que o seu dia seja tão bom quanto o seu esforço.", "Segunda-feira é recomeço: vamos com tudo!"],
  familia: ["Tudo o que fazemos é pela nossa família.", "Casa cheia é coração feliz.", "Família é onde a vida começa e o amor nunca acaba.", "Trabalhamos todo dia para levar o melhor para casa.", "Empresa familiar: feito com o cuidado de quem é da casa.", "Tempo com a família é o melhor investimento."],
};
const FRASES_RAMO: Record<string, string[]> = {
  obra: ["Grandes obras começam com um bom planejamento.", "Bem feito uma vez, tranquilo por muitos anos.", "Seu espaço merece mão de obra de confiança.", "Segurança e capricho em cada etapa da obra.", "Reforma boa é aquela que termina no prazo.", "Cor nova, ambiente novo, vida nova."],
  comida: ["Comida boa é aquela que abraça.", "Feito com carinho, servido com alegria.", "Fome boa se resolve aqui.", "O segredo é o tempero e o amor.", "Mesa cheia, coração feliz.", "Sabor de casa, feito para você."],
  beleza: ["Cuidar de si é um ato de amor.", "Autoestima também é saúde.", "Você merece se sentir bem todos os dias.", "Beleza é se sentir bem com quem você é.", "Um novo visual muda o dia.", "Tire um tempo para você."],
  comercio: ["Aqui você encontra o que precisa com preço justo.", "Compre do pequeno: você ajuda um sonho a crescer.", "Atendimento de perto faz toda a diferença.", "Novidades chegando toda semana!", "Qualidade que cabe no seu bolso.", "Obrigado por comprar no comércio do bairro."],
  saude: ["Saúde é o nosso bem mais precioso.", "Prevenir é sempre o melhor cuidado.", "Cuide do corpo e da mente.", "Pequenos hábitos, grande saúde.", "Seu bem-estar em primeiro lugar."],
  pets: ["Quem tem pet tem amor em dobro.", "Pet feliz, casa feliz.", "Cuidamos do seu amigo como se fosse nosso."],
  carro: ["Carro bem cuidado dura muito mais.", "Revisão em dia é segurança na estrada.", "Seu carro em boas mãos."],
  negocio: ["Seu sonho merece um bom planejamento.", "Organização hoje, tranquilidade amanhã.", "Conquiste o que é seu com segurança.", "Planejar é o primeiro passo para conquistar."],
};
function grupoRamo(ramo: unknown): string {
  const r = String(ramo || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  if (/pint|eletric|reform|constru|obra|arquitet|interior|gesso|drywall|encan|hidraul|ar-cond|refriger|marcen|serralh|vidrac|fachad|corda|pedreir|jardin|dedetiz|limpeza|chaveir|mudan|assistencia|prestador/.test(r)) return "obra";
  if (/restaur|lanch|pizz|hamburg|acai|sorvet|marmit|padar|confeit|doce|bolo|bar|bebida|hortifr|acougue/.test(r)) return "comida";
  if (/salao|beleza|barbear|manicur|sobrancel|cilio|estetic|drenagem|massag|depil|maquiag|cabele/.test(r)) return "beleza";
  if (/saude|clinic|farmac|drogar|otica|academ|esport|fisio|nutri|psicolog|dentis|odont/.test(r)) return "saude";
  if (/pet|veterin/.test(r)) return "pets";
  if (/oficin|auto|lava|carro/.test(r)) return "carro";
  if (/consorc|seguro|credit|contab|advoc|imobil|corretor|marketing|design|tecnolog|site/.test(r)) return "negocio";
  return "comercio";
  }
export function fraseDoDia(tema: string, ramo: unknown, dia: string) {
  const ls = tema === "ramo" || !FRASES[tema] ? FRASES_RAMO[grupoRamo(ramo)] : FRASES[tema];
  const n = Math.floor(Date.parse(dia + "T00:00:00Z") / 864e5);
  return ls[((n % ls.length) + ls.length) % ls.length];
}

async function processarFrase(r: any, hoje: string, agora: number) {
  // reserva o dia: só quem conseguir gravar "hoje" publica
  const claim = await db("telegram_rotina?empresa_id=eq." + r.empresa_id + "&frase_ativa=eq.true&or=(frase_ultimo_dia.is.null,frase_ultimo_dia.lt." + hoje + ")", { method: "PATCH", body: { frase_ultimo_dia: hoje } });
  if (!claim || !claim.length) return "ja_rodou";
  const soltar = () => db("telegram_rotina?empresa_id=eq." + r.empresa_id, { method: "PATCH", prefer: "return=minimal", body: { frase_ultimo_dia: r.frase_ultimo_dia || null } });
  const fim = (status: string, frase: string | null) =>
    db("telegram_rotina?empresa_id=eq." + r.empresa_id, { method: "PATCH", prefer: "return=minimal", body: { frase_status: status.slice(0, 300), frase_ultima: frase, frase_ultimo_em: new Date().toISOString() } });
  try {
    const empresa = (await db("empresas?select=*&id=eq." + r.empresa_id))[0];
    if (!empresa || !liberada(empresa, agora)) { await fim("Acesso pausado: regularize a assinatura. A frase volta amanhã.", null); return "bloqueada"; }
    const t = (await db("telegram?select=canal,token&empresa_id=eq." + r.empresa_id))[0];
    if (!t) { await fim("Telegram não está configurado em Minha marca.", null); return "sem_telegram"; }
    const frase = fraseDoDia(r.frase_tema || "ramo", empresa.ramo, hoje);
    const msg = (tt: any) => tg(tt.token, "sendMessage", { chat_id: tt.canal, text: "💬 " + frase, disable_web_page_preview: true }).then(() => {});
    await msg(t);
    const falhas = await paraExtras(t, r.canais_extra, msg);
    await fim(falhas.length ? "Saiu no canal, mas não em: " + falhas.join("; ") : "ok", frase);
    return "enviada";
  } catch (e) {
    console.error(e);
    // nada saiu: libera o dia para nova tentativa no próximo ciclo (dentro da janela de 6 horas)
    await fim("Não saiu (nova tentativa em até 10 min): " + String((e as Error).message || e).slice(0, 250), null).catch(() => {});
    await soltar().catch(() => {});
    return "erro";
  }
}

// ---------- divulgação do Anuncia Aí nos grupos (opcional, telegram_rotina.divulga_ativa) ----------
// Todo dia, no horário divulga_hora (Brasília), manda aos grupos de canais_extra (NUNCA ao canal principal) uma imagem + um texto
// que muda a cada dia, com o link do app. No máximo 1 por empresa por dia. Sem grupo configurado, não envia.
const APP_URL_DIVULGA = "https://agemanutencaoeletrica-png.github.io/anuncia-ai/";
const GRUPO_DIVULGA = "https://t.me/anunciaai_bh";
const INSTAGRAM_DIVULGA = "https://www.instagram.com/ageeletricaepintura/";
const IMAGEM_DIVULGA = APP_URL_DIVULGA + "divulgacao-grupo.jpg";
// 5 imagens que giram por dia (a 1ª é a original; as outras são divulgacao-grupo-2..5.jpg)
// carrossel (álbum do Telegram): capa + 4 slides + fechamento, na ordem; o texto e os links vão na legenda do 1º
export const CARROSSEL_DIVULGA = [IMAGEM_DIVULGA, ...[2, 3, 4, 5, 6].map((n) => APP_URL_DIVULGA + "divulgacao-grupo-" + n + ".jpg")];
const IMAGENS_DIVULGA = [IMAGEM_DIVULGA, ...[2, 3, 4, 5].map((n) => APP_URL_DIVULGA + "divulgacao-grupo-" + n + ".jpg")];
export function imagemDivulga(dia: string, slot = 0) {
  const n = Math.floor(Date.parse(dia + "T00:00:00Z") / 864e5) * HORAS_DIVULGA.length + slot;
  return IMAGENS_DIVULGA[((n % IMAGENS_DIVULGA.length) + IMAGENS_DIVULGA.length) % IMAGENS_DIVULGA.length];
}
const TEXTOS_DIVULGA = [
  "🎨 Quer artes profissionais para o seu negócio, sem saber desenhar? No Anuncia Aí você escolhe o modelo, põe a sua logo e pronto.",
  "✍️ Cansou de ficar sem ideia de legenda? O Anuncia Aí já entrega a arte com a legenda pronta para copiar e postar.",
  "📲 Faça a arte e publique no Telegram, Instagram e WhatsApp em poucos toques, direto do celular.",
  "🎬 Do post ao vídeo para Reels e Status: o Anuncia Aí cria os dois a partir da mesma arte.",
  "🗓️ Sem tempo de pensar no que postar? O Anuncia Aí monta uma semana inteira de posts para você revisar e publicar.",
  "🏷️ A sua marca em todas as artes: logo, cores, telefone e Instagram já saem certinhos, sem digitar de novo.",
  "🎠 Carrossel com dicas do seu ramo em minutos: boa forma de mostrar que você entende do que faz.",
  "📅 Dia das Mães, Black Friday, Natal... o Anuncia Aí lembra as datas e já sugere a arte do período.",
  "🆓 Quer conhecer antes de decidir? Dá para testar o Anuncia Aí sem cadastro, direto no celular.",
  "🤝 Divulgue o seu negócio com artes bonitas e constantes. Quem posta com frequência é lembrado na hora de contratar.",
];
// 6 horários por dia (Brasília): 2 de manhã, 2 à tarde, 2 à noite. Nas 8h, 13h e 19h vai o carrossel; nas outras, uma imagem.
export const HORAS_DIVULGA = [8, 10, 13, 16, 19, 21];
// artes da Biblioteca no modo "6 por dia": 1 hora depois de cada divulgação, para os posts irem intercalados (2 de manhã, 2 à tarde, 2 à noite)
export const HORAS_ARTE = [9, 11, 14, 17, 20, 22];
// comInsta: só a conta da AGE leva o link do Instagram da AGE; nas demais empresas o grupo recebe só o app e o grupo do Anuncia Aí
export function textoDivulga(dia: string, slot = 0, comInsta = false) {
  const n = Math.floor(Date.parse(dia + "T00:00:00Z") / 864e5) * HORAS_DIVULGA.length + slot;
  return TEXTOS_DIVULGA[((n % TEXTOS_DIVULGA.length) + TEXTOS_DIVULGA.length) % TEXTOS_DIVULGA.length].replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;") + "\n\n👉 <a href=\"" + APP_URL_DIVULGA + "\">Testar o Anuncia Aí grátis</a>\n👥 <a href=\"" + GRUPO_DIVULGA + "\">Entrar no grupo do Telegram</a>" + (comInsta ? "\n📸 <a href=\"" + INSTAGRAM_DIVULGA + "\">Siga a AGE no Instagram</a>" : "");
}
async function processarDivulgacao(r: any, hoje: string, agora: number, slot: number | null = null) {
  // slot = nº do horário (0..5) quando o SQL de vários horários já rodou; null = modo antigo (1 por dia)
  const filtro = slot === null
    ? "&or=(divulga_ultimo_dia.is.null,divulga_ultimo_dia.lt." + hoje + ")"
    : "&or=(divulga_ultimo_dia.is.null,divulga_ultimo_dia.lt." + hoje + ",and(divulga_ultimo_dia.eq." + hoje + ",or(divulga_slot.is.null,divulga_slot.lt." + slot + ")))";
  const claim = await db("telegram_rotina?empresa_id=eq." + r.empresa_id + "&divulga_ativa=eq.true" + filtro, { method: "PATCH", body: slot === null ? { divulga_ultimo_dia: hoje } : { divulga_ultimo_dia: hoje, divulga_slot: slot } });
  if (!claim || !claim.length) return "ja_rodou";
  const soltar = () => db("telegram_rotina?empresa_id=eq." + r.empresa_id, { method: "PATCH", prefer: "return=minimal", body: slot === null ? { divulga_ultimo_dia: r.divulga_ultimo_dia || null } : { divulga_ultimo_dia: r.divulga_ultimo_dia || null, divulga_slot: r.divulga_slot ?? null } });
  const fim = (status: string) =>
    db("telegram_rotina?empresa_id=eq." + r.empresa_id, { method: "PATCH", prefer: "return=minimal", body: { divulga_status: status.slice(0, 300), divulga_ultimo_em: new Date().toISOString() } });
  try {
    const empresa = (await db("empresas?select=*&id=eq." + r.empresa_id))[0];
    if (!empresa || !liberada(empresa, agora)) { await fim("Acesso pausado: regularize a assinatura. A divulgação volta amanhã."); return "bloqueada"; }
    const t = (await db("telegram?select=canal,token&empresa_id=eq." + r.empresa_id))[0];
    if (!t) { await fim("Telegram não está configurado em Minha marca."); return "sem_telegram"; }
    const grupos = destinosExtras(r.canais_extra, t.canal);
    if (!grupos.length) { await fim("Informe o grupo em “Enviar também para o grupo”. A divulgação não vai para o canal principal."); return "sem_grupo"; }
    const sl = slot ?? 0, comCarrossel = slot === null || sl % 2 === 0; // 8h, 13h, 19h = carrossel; 10h, 16h, 21h = imagem
    const texto = textoDivulga(hoje, sl, /ageeletricaepintura/i.test(String(empresa.instagram || ""))), falhas: string[] = [];
    for (const g of grupos) {
      let carrosselOk = false;
      try {
        try {
          // 1º: carrossel (álbum) com todos os slides; se falhar por imagem, cai na imagem do dia, depois no texto
          if (comCarrossel) try { await tg(t.token, "sendMediaGroup", { chat_id: g, media: CARROSSEL_DIVULGA.map((u, i) => i === 0 ? { type: "photo", media: u, caption: texto, parse_mode: "HTML" } : { type: "photo", media: u }) }); carrosselOk = true; }
          catch (e0) { if (/n[ãa]o pode publicar|n[ãa]o encontrado|c[óo]digo do rob[ôo]/i.test(String((e0 as Error).message || e0))) throw e0; }
          if (!carrosselOk) {
          // imagem do dia; se ela falhar (ainda não publicada), tenta a original antes de mandar só o texto
          try { await tg(t.token, "sendPhoto", { chat_id: g, photo: imagemDivulga(hoje, sl), caption: texto, parse_mode: "HTML" }); }
          catch (e1) { if (imagemDivulga(hoje, sl) === IMAGEM_DIVULGA || /n[ãa]o pode publicar|n[ãa]o encontrado|c[óo]digo do rob[ôo]/i.test(String((e1 as Error).message || e1))) throw e1; await tg(t.token, "sendPhoto", { chat_id: g, photo: IMAGEM_DIVULGA, caption: texto, parse_mode: "HTML" }); }
          }
        }
        catch (e) {
          // a imagem só falha por problema da imagem (ex.: ainda não publicada); se for permissão/grupo, o texto também falharia
          if (/n[ãa]o pode publicar|n[ãa]o encontrado|c[óo]digo do rob[ôo]/i.test(String((e as Error).message || e))) throw e;
          await tg(t.token, "sendMessage", { chat_id: g, text: texto, parse_mode: "HTML", disable_web_page_preview: true });
        }
      } catch (e) { console.error(e); falhas.push(g + ": " + String((e as Error).message || e).slice(0, 120)); }
    }
    if (falhas.length === grupos.length) { await fim("Não saiu (nova tentativa em até 10 min): " + falhas.join("; ")); await soltar().catch(() => {}); return "erro"; }
    await fim(falhas.length ? "Saiu em parte. Falhou em: " + falhas.join("; ") : "ok");
    return "enviada";
  } catch (e) {
    console.error(e);
    await fim("Não saiu (nova tentativa em até 10 min): " + String((e as Error).message || e).slice(0, 250)).catch(() => {});
    await soltar().catch(() => {});
    return "erro";
  }
}

async function processarRotina(r: any, hoje: string, agora: number, slot: number | null = null) {
  // slot = nº do horário (0..5) no modo "6 por dia"; null = modo normal (1 por dia)
  // reserva o dia (ou o horário): só quem conseguir gravar publica
  const filtroRot = slot === null
    ? "&or=(ultimo_dia.is.null,ultimo_dia.lt." + hoje + ")"
    : "&or=(ultimo_dia.is.null,ultimo_dia.lt." + hoje + ",and(ultimo_dia.eq." + hoje + ",or(arte_slot.is.null,arte_slot.lt." + slot + ")))";
  const claim = await db("telegram_rotina?empresa_id=eq." + r.empresa_id + "&ativa=eq.true" + filtroRot, { method: "PATCH", body: slot === null ? { ultimo_dia: hoje } : { ultimo_dia: hoje, arte_slot: slot } });
  if (!claim || !claim.length) return "ja_rodou";
  const soltar = () => db("telegram_rotina?empresa_id=eq." + r.empresa_id, { method: "PATCH", prefer: "return=minimal", body: slot === null ? { ultimo_dia: r.ultimo_dia || null } : { ultimo_dia: r.ultimo_dia || null, arte_slot: r.arte_slot ?? null } });
  const fim = (status: string, arte: string | null, extra: Record<string, unknown> = {}) =>
    db("telegram_rotina?empresa_id=eq." + r.empresa_id, { method: "PATCH", prefer: "return=minimal", body: { ultimo_status: status.slice(0, 300), ultima_arte: arte, ultimo_em: new Date().toISOString(), ...extra } });
  let escolha: any = null, fotoSaiu = false;
  try {
    const empresa = (await db("empresas?select=*&id=eq." + r.empresa_id))[0];
    if (!empresa || !liberada(empresa, agora)) { await fim("Acesso pausado: regularize a assinatura. A rotina volta amanhã.", null); return "bloqueada"; }
    const t = (await db("telegram?select=canal,token&empresa_id=eq." + r.empresa_id))[0];
    if (!t) { await fim("Telegram não está configurado em Minha marca.", null); return "sem_telegram"; }
    const artes = await db("telegram_biblioteca?select=id,categoria,titulo,legenda,imagem,ativa,ultima_publicacao,vezes,criado_em&ativa=eq.true&empresa_id=eq." + r.empresa_id) || [];
    escolha = escolherArte(artes, r.categorias || [], r.proxima || 0);
    if (!escolha) { await fim("Nenhuma arte ativa nas categorias escolhidas. Guarde artes na biblioteca.", null); return "sem_arte"; }
    const a = escolha.arte;
    let bytes: Uint8Array;
    try { bytes = await baixarImagem(a.imagem, "biblioteca"); }
    catch (e) {
      // arquivo sumiu: tira a arte de circulação e tenta a próxima na rodada seguinte
      await db("telegram_biblioteca?id=eq." + a.id, { method: "PATCH", prefer: "return=minimal", body: { ativa: false } }).catch(() => {});
      await fim("A imagem de “" + (a.titulo || a.categoria) + "” não foi encontrada e a arte foi pausada.", null).catch(() => {});
      await soltar(); return "imagem_sumiu";
    }
    await enviar(t, bytes, a.legenda, () => { fotoSaiu = true; });
    const falhasExtra = await paraExtras(t, r.canais_extra, (tt) => enviar(tt, bytes, a.legenda));
    await db("telegram_biblioteca?id=eq." + a.id, { method: "PATCH", prefer: "return=minimal", body: { ultima_publicacao: new Date().toISOString(), vezes: (a.vezes || 0) + 1 } });
    await fim(falhasExtra.length ? "Saiu no canal, mas não em: " + falhasExtra.join("; ") : "ok", a.titulo || a.categoria, { proxima: escolha.proxima });
    return "enviada";
  } catch (e) {
    console.error(e);
    const msg = String((e as Error).message || e).slice(0, 250);
    if (fotoSaiu && escolha) {
      // a foto já está no canal: conta como publicada (só a legenda longa falhou); não repete
      await db("telegram_biblioteca?id=eq." + escolha.arte.id, { method: "PATCH", prefer: "return=minimal", body: { ultima_publicacao: new Date().toISOString(), vezes: (escolha.arte.vezes || 0) + 1 } }).catch(() => {});
      await fim("A foto saiu, mas a legenda não: " + msg, escolha.arte.titulo || escolha.arte.categoria, { proxima: escolha.proxima }).catch(() => {});
      return "enviada_sem_legenda";
    }
    // nada saiu: libera o dia para nova tentativa no próximo ciclo (dentro da janela de 6 horas)
    await fim("Não saiu (nova tentativa em até 10 min): " + msg, null).catch(() => {});
    await soltar().catch(() => {});
    return "erro";
  }
}

async function rodarRotinas(agora: number) {
  const { dia, hora } = diaHoraBrasilia(agora);
  const lista = await db("telegram_rotina?select=*&ativa=eq.true") || [];
  // empresas só com a frase ligada (se o SQL da frase ainda não rodou, esta consulta falha e é ignorada)
  try {
    for (const x of await db("telegram_rotina?select=*&frase_ativa=eq.true") || []) if (!lista.some((y: any) => y.empresa_id === x.empresa_id)) lista.push(x);
  } catch (e) { console.error(e); }
  // empresas só com a divulgação nos grupos ligada (se o SQL ainda não rodou, a consulta falha e é ignorada)
  try {
    for (const x of await db("telegram_rotina?select=*&divulga_ativa=eq.true") || []) if (!lista.some((y: any) => y.empresa_id === x.empresa_id)) lista.push(x);
  } catch (e) { console.error(e); }
  const res: Record<string, number> = {};
  for (const r of lista) {
    // divulgação do app nos grupos: 6 horários por dia (HORAS_DIVULGA). Sem a coluna divulga_slot (SQL não rodado), segue o modo antigo: 1 por dia em divulga_hora
    if (r.divulga_ativa) {
      if ("divulga_slot" in r) {
        const slot = HORAS_DIVULGA.indexOf(hora);
        if (slot >= 0 && (r.divulga_ultimo_dia !== dia || (r.divulga_slot ?? -1) < slot)) {
          const s = await processarDivulgacao(r, dia, agora, slot); res["divulga_" + s] = (res["divulga_" + s] || 0) + 1;
        }
      } else if (r.divulga_ultimo_dia !== dia && hora >= (r.divulga_hora ?? 12) && hora < (r.divulga_hora ?? 12) + JANELA_ROTINA_H) {
        const s = await processarDivulgacao(r, dia, agora); res["divulga_" + s] = (res["divulga_" + s] || 0) + 1;
      }
    }
    const naJanela = hora >= r.hora && hora < r.hora + JANELA_ROTINA_H;
    // modo "6 artes por dia" (precisa do SQL artes-seis-por-dia): a frase sai uma vez na janela e a arte nos horários de HORAS_ARTE
    if (r.ativa && r.artes_6x && "arte_slot" in r) {
      let fraseSaiu6 = false;
      if (naJanela && r.frase_ativa && r.frase_ultimo_dia !== dia) {
        const s = await processarFrase(r, dia, agora); res["frase_" + s] = (res["frase_" + s] || 0) + 1;
        fraseSaiu6 = s === "enviada";
      }
      const slotA = HORAS_ARTE.indexOf(hora);
      if (slotA >= 0 && (r.ultimo_dia !== dia || (r.arte_slot ?? -1) < slotA)) {
        if (fraseSaiu6) await new Promise((ok) => setTimeout(ok, ESPERA_FRASE_MS));
        const s = await processarRotina(r, dia, agora, slotA); res[s] = (res[s] || 0) + 1;
      }
      continue;
    }
    if (!naJanela) continue;
    let fraseSaiu = false;
    // frase do dia: antes da arte; se a arte do dia já saiu, a frase de hoje não sai mais
    if (r.frase_ativa && r.frase_ultimo_dia !== dia && r.ultimo_dia !== dia) {
      const s = await processarFrase(r, dia, agora); res["frase_" + s] = (res["frase_" + s] || 0) + 1;
      fraseSaiu = s === "enviada";
    }
    if (!r.ativa || r.ultimo_dia === dia) continue;
    if (fraseSaiu) await new Promise((ok) => setTimeout(ok, ESPERA_FRASE_MS)); // ~30 s entre a frase e a arte
    const s = await processarRotina(r, dia, agora); res[s] = (res[s] || 0) + 1;
  }
  return res;
}

export async function handler(req: Request) {
  if (!env("CRON_SECRET") || req.headers.get("Authorization") !== "Bearer " + env("CRON_SECRET")) return new Response("não autorizado", { status: 401 });
  try {
    const agora = Date.now();
    const fila = await db("telegram_agenda?select=*&status=eq.pendente&publicar_em=lte." + encodeURIComponent(new Date(agora).toISOString()) + "&order=publicar_em.asc&limit=" + LOTE);
    const res: Record<string, number> = {};
    for (const item of fila || []) { const s = await processar(item, agora); res[s] = (res[s] || 0) + 1; }
    // histórico: apaga registros já encerrados com mais de 30 dias
    await db("telegram_agenda?status=in.(enviada,erro)&criado_em=lt." + encodeURIComponent(new Date(agora - 30 * 864e5).toISOString()), { method: "DELETE", prefer: "return=minimal" }).catch(() => {});
    let rotina: Record<string, number> = {};
    try { rotina = await rodarRotinas(agora); } catch (e) { console.error(e); rotina = { erro: 1 }; }
    return new Response(JSON.stringify({ ok: true, na_fila: (fila || []).length, resultado: res, rotina }), { headers: { "Content-Type": "application/json" } });
  } catch (e) {
    console.error(e);
    return new Response(JSON.stringify({ ok: false, erro: String((e as Error).message || e) }), { status: 500, headers: { "Content-Type": "application/json" } });
  }
}

if ((globalThis as any).Deno) (globalThis as any).Deno.serve(handler);
