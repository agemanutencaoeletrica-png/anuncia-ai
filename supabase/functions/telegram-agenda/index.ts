// Anuncia Aí — função "telegram-agenda" (Supabase Edge Function)
// Chamada pelo cron a cada 10 minutos (ver supabase/agendar-telegram.sql):
// publica no Telegram da empresa as artes agendadas cujo horário chegou.
//   * só publica se o acesso da empresa estiver liberado e o robô configurado;
//   * se o horário passou há mais de 6 horas (servidor parado), não publica: marca erro;
//   * cada item é "reservado" (pendente -> enviando) antes de enviar: nunca publica em duplicidade.
// Configuração em "Verify JWT": DESLIGADO (protegida pelo CRON_SECRET).

const env = (k: string) => (globalThis as any).Deno ? (globalThis as any).Deno.env.get(k) : (globalThis as any).process?.env?.[k];
function chaveServidor() {
  const antiga = env("SUPABASE_SERVICE_ROLE_KEY");
  if (antiga) return antiga;
  try { const k = JSON.parse(env("SUPABASE_SECRET_KEYS") || "{}"); return k.default || Object.values(k)[0] || ""; } catch { return ""; }
}
const ATRASO_MAXIMO_MS = 6 * 3600 * 1000;
const LOTE = 20;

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

async function baixarImagem(caminho: string) {
  const r = await fetch(env("SUPABASE_URL") + "/storage/v1/object/agendadas/" + caminho.split("/").map(encodeURIComponent).join("/"),
    { headers: { apikey: chaveServidor(), Authorization: "Bearer " + chaveServidor() } });
  if (!r.ok) throw new Error("Imagem agendada não encontrada.");
  return new Uint8Array(await r.arrayBuffer());
}

async function enviar(t: any, bytes: Uint8Array, legenda: string) {
  legenda = String(legenda || "").slice(0, 4096);
  const fd = new FormData();
  fd.append("chat_id", t.canal);
  fd.append("photo", new Blob([bytes], { type: "image/jpeg" }), "arte.jpg");
  const curta = legenda.length <= 1024;
  if (curta && legenda) fd.append("caption", legenda);
  await tg(t.token, "sendPhoto", fd);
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

export async function handler(req: Request) {
  if (!env("CRON_SECRET") || req.headers.get("Authorization") !== "Bearer " + env("CRON_SECRET")) return new Response("não autorizado", { status: 401 });
  try {
    const agora = Date.now();
    const fila = await db("telegram_agenda?select=*&status=eq.pendente&publicar_em=lte." + encodeURIComponent(new Date(agora).toISOString()) + "&order=publicar_em.asc&limit=" + LOTE);
    const res: Record<string, number> = {};
    for (const item of fila || []) { const s = await processar(item, agora); res[s] = (res[s] || 0) + 1; }
    // histórico: apaga registros já encerrados com mais de 30 dias
    await db("telegram_agenda?status=in.(enviada,erro)&criado_em=lt." + encodeURIComponent(new Date(agora - 30 * 864e5).toISOString()), { method: "DELETE", prefer: "return=minimal" }).catch(() => {});
    return new Response(JSON.stringify({ ok: true, na_fila: (fila || []).length, resultado: res }), { headers: { "Content-Type": "application/json" } });
  } catch (e) {
    console.error(e);
    return new Response(JSON.stringify({ ok: false, erro: String((e as Error).message || e) }), { status: 500, headers: { "Content-Type": "application/json" } });
  }
}

if ((globalThis as any).Deno) (globalThis as any).Deno.serve(handler);
