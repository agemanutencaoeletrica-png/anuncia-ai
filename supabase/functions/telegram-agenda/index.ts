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

async function processarRotina(r: any, hoje: string, agora: number) {
  // reserva o dia: só quem conseguir gravar "hoje" publica
  const claim = await db("telegram_rotina?empresa_id=eq." + r.empresa_id + "&ativa=eq.true&or=(ultimo_dia.is.null,ultimo_dia.lt." + hoje + ")", { method: "PATCH", body: { ultimo_dia: hoje } });
  if (!claim || !claim.length) return "ja_rodou";
  const soltar = () => db("telegram_rotina?empresa_id=eq." + r.empresa_id, { method: "PATCH", prefer: "return=minimal", body: { ultimo_dia: r.ultimo_dia || null } });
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
    await db("telegram_biblioteca?id=eq." + a.id, { method: "PATCH", prefer: "return=minimal", body: { ultima_publicacao: new Date().toISOString(), vezes: (a.vezes || 0) + 1 } });
    await fim("ok", a.titulo || a.categoria, { proxima: escolha.proxima });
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
  const res: Record<string, number> = {};
  for (const r of lista) {
    if (r.ultimo_dia === dia) continue;
    if (hora < r.hora || hora >= r.hora + JANELA_ROTINA_H) continue;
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
