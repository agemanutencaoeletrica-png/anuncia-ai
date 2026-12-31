// Anuncia Aí — função "lembrete-push" (Supabase Edge Function)
// Todo dia (pg_cron, ver supabase/agendar-lembrete-push.sql) manda um AVISO NO CELULAR (Web Push) lembrando o cliente de postar, COM O APP FECHADO.
//   * mesmas regras do e-mail ("lembrete-postar"): quem já criou arte e está há 3 a 30 dias sem criar outra, conta ativa/em teste dentro do prazo, que NÃO desligou "aceita_lembretes";
//   * só para quem ligou o aviso em algum aparelho (tabela push_aparelhos);
//   * no máximo 1 aviso a cada 7 dias por cliente (tabela "avisos": tipo "lembrete", canal "push");
//   * segredos: CRON_SECRET (já existe), VAPID_PUBLIC_KEY e VAPID_PRIVATE_KEY (gerados em gerar-chaves-push.html), opcional VAPID_CONTATO (ex.: mailto:voce@exemplo.com), APP_URL.
// "Verify JWT": DESLIGADO (protegida pelo CRON_SECRET). Nada de chave no código.

const env = (k: string) => (globalThis as any).Deno ? (globalThis as any).Deno.env.get(k) : (globalThis as any).process?.env?.[k];
function chaveServidor() {
  const antiga = env("SUPABASE_SERVICE_ROLE_KEY");
  if (antiga) return antiga;
  try { const k = JSON.parse(env("SUPABASE_SECRET_KEYS") || "{}"); return k.default || Object.values(k)[0] || ""; } catch { return ""; }
}
async function db(caminho: string, op: any = {}) {
  const r = await fetch(env("SUPABASE_URL") + "/rest/v1/" + caminho, {
    method: op.method || "GET",
    headers: { apikey: chaveServidor(), Authorization: "Bearer " + chaveServidor(), "Content-Type": "application/json", Prefer: op.prefer || "return=representation" },
    body: op.body === undefined ? undefined : JSON.stringify(op.body),
  });
  const t = await r.text();
  if (!r.ok) throw new Error("Banco: " + r.status + " " + t.slice(0, 200));
  return t ? JSON.parse(t) : null;
}
const DIA = 86400000, MIN_DIAS = 3, MAX_DIAS = 30, INTERVALO_DIAS = 7, LIMITE = 200;
// mesmas ideias do app (artes.js, IDEIAS_DIA) e da função lembrete-postar: manter iguais
const IDEIAS = [
  ["domingo", "Uma frase para começar a semana bem"], ["segunda", "Horário de funcionamento da semana"], ["terça", "Apresente um serviço ou produto"],
  ["quarta", "Mostre tudo o que você oferece"], ["quinta", "Mostre um resultado: antes e depois"], ["sexta", "Promoção de fim de semana"], ["sábado", "Uma novidade para o fim de semana"],
];
export function dataBR(d: Date) { return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo", year: "numeric", month: "2-digit", day: "2-digit" }).format(d); }
export function ideiaDe(d: Date) {
  const nome = new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Sao_Paulo", weekday: "long" }).format(d).split("-")[0].toLowerCase();
  return IDEIAS.find((i) => i[0] === nome) || IDEIAS[d.getUTCDay()];
}
export function diasSem(ultima: string, agora: Date) { return Math.floor((agora.getTime() - new Date(ultima).getTime()) / DIA); }
export function mensagem(dias: number, ideia: string[], app: string) {
  return { titulo: "Faz " + dias + " dias que você não posta 📣", corpo: "💡 Ideia de " + ideia[0] + ": " + ideia[1] + ". Toque para criar a sua arte.", url: app || "./app.html#criar", tag: "anuncia-lembrete" };
}

// `enviar(assinatura, texto)` é injetado (web-push no servidor; simulado nos testes); deve lançar erro com statusCode 404/410 se o aparelho não existe mais
export async function rodar(agora: Date, enviar: (sub: any, texto: string) => Promise<void>) {
  const ate = new Date(agora.getTime() - MIN_DIAS * DIA).toISOString(), desde = new Date(agora.getTime() - MAX_DIAS * DIA).toISOString();
  const emps: any[] = (await db("empresas?select=id,nome,status,valido_ate,aceita_lembretes,ultima_arte_em&ultima_arte_em=lte." + encodeURIComponent(ate) + "&ultima_arte_em=gte." + encodeURIComponent(desde) + "&status=neq.cancelada&order=ultima_arte_em.desc&limit=" + LIMITE)) || [];
  let cand = emps.filter((e) => e.aceita_lembretes !== false && new Date(e.valido_ate).getTime() > agora.getTime());
  const res = { candidatos: 0, enviados: 0, recentes: 0, sem_aparelho: 0, aparelhos_removidos: 0, erros: [] as string[] };
  if (!cand.length) return res;
  const ids = cand.map((e) => e.id).join(",");
  const rec: any[] = (await db("avisos?select=empresa_id&tipo=eq.lembrete&canal=eq.push&enviado_em=gte." + encodeURIComponent(new Date(agora.getTime() - INTERVALO_DIAS * DIA).toISOString()) + "&empresa_id=in.(" + ids + ")")) || [];
  const jaTem = new Set(rec.map((a) => a.empresa_id));
  const aps: any[] = (await db("push_aparelhos?select=id,empresa_id,endpoint,p256dh,auth&empresa_id=in.(" + ids + ")")) || [];
  const porEmp: Record<string, any[]> = {}; aps.forEach((a) => { (porEmp[a.empresa_id] = porEmp[a.empresa_id] || []).push(a); });
  const aptos = cand.length;
  cand = cand.filter((e) => porEmp[e.id] && porEmp[e.id].length);
  res.sem_aparelho = aptos - cand.length;   // aptos a receber, mas sem nenhum aparelho com o aviso ligado
  res.candidatos = cand.length;
  const app = (env("APP_URL") || "") ? env("APP_URL") + "/app.html#criar" : "", hoje = dataBR(agora), ideia = ideiaDe(agora);
  for (const e of cand) {
    if (jaTem.has(e.id)) { res.recentes++; continue; }
    // reserva antes de mandar (a data do dia faz o par único): se já existe, não manda de novo
    const r = await db("avisos?on_conflict=empresa_id,tipo,canal,referencia", { method: "POST", prefer: "return=representation,resolution=ignore-duplicates", body: { empresa_id: e.id, tipo: "lembrete", canal: "push", referencia: hoje, ok: false, erro: "enviando" } });
    const aid = r && r[0] ? r[0].id : null;
    if (!aid) { res.recentes++; continue; }
    const texto = JSON.stringify(mensagem(diasSem(e.ultima_arte_em, agora), ideia, app));
    let ok = 0, ultimoErro = "";
    for (const a of porEmp[e.id]) {
      try { await enviar({ endpoint: a.endpoint, keys: { p256dh: a.p256dh, auth: a.auth } }, texto); ok++; }
      catch (err: any) {
        if (err && (err.statusCode === 404 || err.statusCode === 410)) { await db("push_aparelhos?id=eq." + a.id, { method: "DELETE", prefer: "return=minimal" }).catch(() => {}); res.aparelhos_removidos++; }
        else ultimoErro = String(err?.message || err).slice(0, 160);
      }
    }
    if (ok > 0) { await db("avisos?id=eq." + aid, { method: "PATCH", prefer: "return=minimal", body: { ok: true, erro: null } }); res.enviados++; }
    else { await db("avisos?id=eq." + aid, { method: "DELETE", prefer: "return=minimal" }).catch(() => {}); if (ultimoErro) res.erros.push(ultimoErro); }   // libera para tentar amanhã
  }
  return res;
}
export async function handler(req: Request, enviar: (sub: any, texto: string) => Promise<void>, agora = new Date()): Promise<Response> {
  if (!env("CRON_SECRET") || req.headers.get("Authorization") !== "Bearer " + env("CRON_SECRET")) return new Response("não autorizado", { status: 401 });
  try { return new Response(JSON.stringify(await rodar(agora, enviar)), { status: 200, headers: { "Content-Type": "application/json" } }); }
  catch (e) { console.error("lembrete-push erro", e); return new Response(String((e as Error).message || e), { status: 500 }); }
}
if ((globalThis as any).Deno) {
  const D: any = (globalThis as any).Deno;
  D.serve(async (req: Request) => {
    if (!env("VAPID_PUBLIC_KEY") || !env("VAPID_PRIVATE_KEY")) return new Response("Faltam VAPID_PUBLIC_KEY e VAPID_PRIVATE_KEY nos segredos.", { status: 500 });
    const webpush: any = (await import("npm:web-push@3.6.7")).default;
    webpush.setVapidDetails(env("VAPID_CONTATO") || "mailto:" + (env("EMAIL_FROM") || "aviso@example.com"), env("VAPID_PUBLIC_KEY"), env("VAPID_PRIVATE_KEY"));
    return handler(req, (sub, texto) => webpush.sendNotification(sub, texto, { TTL: 86400, urgency: "normal" }));
  });
}
