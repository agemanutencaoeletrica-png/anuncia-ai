// Anuncia Aí — função "lembrete-postar" (Supabase Edge Function)
// Todo dia (pg_cron, ver supabase/agendar-lembrete-postar.sql) manda um e-mail lembrando o cliente de postar, COM O APP FECHADO.
//   * só para quem já criou alguma arte e está há 3 a 30 dias sem criar outra (ultima_arte_em, preenchida por registrar_uso);
//   * só conta ativa/em teste ainda dentro do prazo, com e-mail, que NÃO desligou "aceita_lembretes";
//   * no máximo 1 e-mail a cada 7 dias por cliente (tabela "avisos": tipo "lembrete", canal "email"); quem recebeu o aviso no celular (canal "push", função lembrete-push) nessa semana não recebe o e-mail;
//   * segredos já existentes: CRON_SECRET, BREVO_API_KEY, EMAIL_FROM, APP_URL. Nada de chave no código.
// Configuração em "Verify JWT": DESLIGADO (protegida pelo CRON_SECRET).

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
// mesmas ideias do app (artes.js, IDEIAS_DIA): manter iguais
const IDEIAS = [
  ["domingo", "Uma frase para começar a semana bem"], ["segunda", "Horário de funcionamento da semana"], ["terça", "Apresente um serviço ou produto"],
  ["quarta", "Mostre tudo o que você oferece"], ["quinta", "Mostre um resultado: antes e depois"], ["sexta", "Promoção de fim de semana"], ["sábado", "Uma novidade para o fim de semana"],
];
const esc = (t: string) => String(t || "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" } as any)[c]);
export function nomeSeguro(t: string) {
  const n = String(t || "")
    .replace(/https?:\/\/\S*|www\.\S*|\S+@\S+|\S+\.(com|br|net|org|io|me|ly|app|site|online|link)\S*/gi, " ")
    .replace(/[^\p{L}\p{N} &'-]/gu, " ").replace(/\d{3,}/g, " ").replace(/\s+/g, " ").trim().slice(0, 40).trim();
  return n || "cliente";
}
export function dataBR(d: Date) { return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo", year: "numeric", month: "2-digit", day: "2-digit" }).format(d); }
export function ideiaDe(d: Date) {
  const nome = new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Sao_Paulo", weekday: "long" }).format(d).split("-")[0].toLowerCase();
  return IDEIAS.find((i) => i[0] === nome) || IDEIAS[d.getUTCDay()];
}
export function diasSem(ultima: string, agora: Date) { return Math.floor((agora.getTime() - new Date(ultima).getTime()) / DIA); }
export function corpoHtml(nome: string, dias: number, ideia: string[], app: string) {
  return '<div style="font-family:Arial,sans-serif;max-width:560px;margin:auto;color:#1f2937">' +
    '<h2 style="color:#7c3aed;margin:0 0 12px">Anuncia Aí</h2>' +
    '<p style="font-size:16px">Olá, ' + esc(nome) + "!</p>" +
    '<p style="font-size:16px;line-height:1.5">Faz <b>' + dias + " dias</b> que você não cria uma arte. Quem aparece sempre nas redes é lembrado pelos clientes.</p>" +
    '<p style="font-size:16px;line-height:1.5">💡 <b>Ideia de ' + esc(ideia[0]) + ":</b> " + esc(ideia[1]) + ".</p>" +
    (app ? '<p style="margin:22px 0"><a href="' + esc(app) + '" style="background:#7c3aed;color:#fff;padding:12px 20px;border-radius:10px;text-decoration:none;font-weight:bold">Criar uma arte agora</a></p>' : "") +
    '<p style="color:#6b7280;font-size:12px;margin-top:24px">Você recebe este lembrete porque tem conta no Anuncia Aí (no máximo 1 por semana). Para não receber, desligue “Receber lembretes de postar” em Minha marca, dentro do app.</p></div>';
}
async function enviar(para: string, nome: string, assunto: string, html: string) {
  const r = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST", headers: { "api-key": env("BREVO_API_KEY"), "Content-Type": "application/json", accept: "application/json" },
    body: JSON.stringify({ sender: { name: "Anuncia Aí", email: env("EMAIL_FROM") }, to: [{ email: para, name: nome }], subject: assunto, htmlContent: html }),
  });
  if (!r.ok) throw new Error("Brevo " + r.status + ": " + (await r.text()).slice(0, 160));
}

export async function rodar(agora = new Date()) {
  if (!env("BREVO_API_KEY") || !env("EMAIL_FROM")) throw new Error("E-mail não configurado (BREVO_API_KEY e EMAIL_FROM nos segredos).");
  const ate = new Date(agora.getTime() - MIN_DIAS * DIA).toISOString(), desde = new Date(agora.getTime() - MAX_DIAS * DIA).toISOString();
  const emps: any[] = (await db("empresas?select=id,nome,email,status,valido_ate,aceita_lembretes,ultima_arte_em&ultima_arte_em=lte." + encodeURIComponent(ate) + "&ultima_arte_em=gte." + encodeURIComponent(desde) + "&status=neq.cancelada&order=ultima_arte_em.desc&limit=" + LIMITE)) || [];
  const cand = emps.filter((e) => e.email && e.aceita_lembretes !== false && new Date(e.valido_ate).getTime() > agora.getTime());
  const res = { candidatos: cand.length, enviados: 0, recentes: 0, erros: [] as string[] };
  if (!cand.length) return res;
  const rec: any[] = (await db("avisos?select=empresa_id&tipo=eq.lembrete&canal=in.(email,push)&enviado_em=gte." + encodeURIComponent(new Date(agora.getTime() - INTERVALO_DIAS * DIA).toISOString()) + "&empresa_id=in.(" + cand.map((e) => e.id).join(",") + ")")) || [];
  const jaTem = new Set(rec.map((a) => a.empresa_id));
  const app = (env("APP_URL") || "") ? env("APP_URL") + "/app.html#criar" : "", hoje = dataBR(agora), ideia = ideiaDe(agora);
  for (const e of cand) {
    if (jaTem.has(e.id)) { res.recentes++; continue; }
    // reserva antes de mandar (a data do dia faz o par único): se já existe, não manda de novo
    const r = await db("avisos?on_conflict=empresa_id,tipo,canal,referencia", { method: "POST", prefer: "return=representation,resolution=ignore-duplicates", body: { empresa_id: e.id, tipo: "lembrete", canal: "email", referencia: hoje, ok: false, erro: "enviando" } });
    const aid = r && r[0] ? r[0].id : null;
    if (!aid) { res.recentes++; continue; }
    try {
      const dias = diasSem(e.ultima_arte_em, agora), nome = nomeSeguro(e.nome);
      await enviar(e.email, nome, "Faz " + dias + " dias que você não posta. Ideia de " + ideia[0] + " 💡", corpoHtml(nome, dias, ideia, app));
      await db("avisos?id=eq." + aid, { method: "PATCH", prefer: "return=minimal", body: { ok: true, erro: null } });
      res.enviados++;
    } catch (err) {
      await db("avisos?id=eq." + aid, { method: "DELETE", prefer: "return=minimal" }).catch(() => {});   // libera para tentar amanhã
      res.erros.push(nomeSeguro(e.nome) + ": " + String((err as any)?.message || err).slice(0, 160));
    }
  }
  return res;
}
export async function handler(req: Request): Promise<Response> {
  if (!env("CRON_SECRET") || req.headers.get("Authorization") !== "Bearer " + env("CRON_SECRET")) return new Response("não autorizado", { status: 401 });
  try { return new Response(JSON.stringify(await rodar()), { status: 200, headers: { "Content-Type": "application/json" } }); }
  catch (e) { console.error("lembrete-postar erro", e); return new Response(String((e as Error).message || e), { status: 500 }); }
}
if ((globalThis as any).Deno) (globalThis as any).Deno.serve(handler);
