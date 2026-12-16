// Anuncia Aí — função "aviso-cliente-novo" (Supabase Edge Function)
// Avisa o DONO no Telegram quando uma empresa nova se cadastra. Roda a cada 5 minutos (agendada no banco,
// ver supabase/agendar-aviso-cliente-novo.sql). Cada empresa é avisada uma vez só (tabela "avisos": tipo "novo", canal "dono").
// Segredos (Edge Functions > Secrets): CRON_SECRET (o mesmo das outras funções), DONO_TELEGRAM_TOKEN (código do SEU robô,
// do @BotFather) e DONO_TELEGRAM_CHAT_ID (o seu id no Telegram; mande uma mensagem ao robô e abra
// https://api.telegram.org/bot<CODIGO>/getUpdates para ver "chat":{"id":...}).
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
  if (!r.ok) throw new Error("Banco: " + r.status + " " + t);
  return t ? JSON.parse(t) : null;
}

const JANELA_H = 24;   // só avisa empresas criadas nas últimas 24 h (evita avisar de uma vez as antigas na 1ª execução)

// texto simples (sem formatação): o que o cliente digitou nunca vira link nem negrito
export function mensagem(e: any) {
  const l = (r: string, v: unknown) => (String(v || "").trim() ? r + ": " + String(v).trim().slice(0, 80) + "\n" : "");
  return "🆕 Cliente novo no Anuncia Aí\n\n" + l("Empresa", e.nome) + l("Ramo", e.ramo) + l("Cidade", e.cidade) + l("WhatsApp", e.whatsapp) + l("Instagram", e.instagram) +
    "Situação: " + (e.status === "teste" ? "teste grátis" : e.status) + "\n" +
    "Cadastro: " + new Date(e.criado_em).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo", dateStyle: "short", timeStyle: "short" });
}

export function mensagemParado(e: any) {
  const l = (r: string, v: unknown) => (String(v || "").trim() ? r + ": " + String(v).trim().slice(0, 80) + "\n" : "");
  return "⚠️ Cliente parado no Anuncia Aí\n\nSe cadastrou há mais de 1 dia e ainda não criou nenhuma arte. Vale chamar no WhatsApp.\n\n" +
    l("Empresa", e.nome) + l("Ramo", e.ramo) + l("Cidade", e.cidade) + l("WhatsApp", e.whatsapp) + l("Instagram", e.instagram) +
    "Cadastro: " + new Date(e.criado_em).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo", dateStyle: "short", timeStyle: "short" });
}

// clientes que se cadastraram há 1 a 7 dias e nunca criaram arte (precisa do supabase/atividade.sql; sem ele, não avisa nada)
async function avisarParados(token: string, chat: string, agora: Date) {
  let emps: any[] = [];
  try {
    const ate = new Date(agora.getTime() - 24 * 3600 * 1000).toISOString(), desde = new Date(agora.getTime() - 7 * 24 * 3600 * 1000).toISOString();
    emps = (await db("empresas?select=id,nome,ramo,cidade,whatsapp,instagram,status,criado_em&primeira_arte_em=is.null&status=eq.teste&criado_em=lte." + encodeURIComponent(ate) + "&criado_em=gte." + encodeURIComponent(desde) + "&order=criado_em.asc&limit=30")) || [];
  } catch (e) { console.error("aviso-cliente-novo parados (rode atividade.sql?)", String((e as Error).message).slice(0, 120)); return 0; }
  if (!emps.length) return 0;
  const ja: any[] = (await db("avisos?select=empresa_id&tipo=eq.parado&canal=eq.dono&empresa_id=in.(" + emps.map((e) => e.id).join(",") + ")")) || [];
  const feito = new Set(ja.map((a) => a.empresa_id));
  let n = 0;
  for (const e of emps) {
    if (feito.has(e.id)) continue;
    const r = await fetch("https://api.telegram.org/bot" + token + "/sendMessage", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chat_id: chat, text: mensagemParado(e), disable_web_page_preview: true }),
    });
    if (!r.ok) { console.error("aviso-cliente-novo parado telegram", r.status); continue; }
    await db("avisos?on_conflict=empresa_id,tipo,canal,referencia", { method: "POST", prefer: "resolution=ignore-duplicates,return=minimal", body: { empresa_id: e.id, tipo: "parado", canal: "dono", referencia: String(e.criado_em).slice(0, 10) } });
    n++;
  }
  return n;
}

export async function rodar(agora = new Date()) {
  const token = env("DONO_TELEGRAM_TOKEN"), chat = env("DONO_TELEGRAM_CHAT_ID");
  if (!token || !chat) throw new Error("Faltam os segredos DONO_TELEGRAM_TOKEN e DONO_TELEGRAM_CHAT_ID.");
  const desde = new Date(agora.getTime() - JANELA_H * 3600 * 1000).toISOString();
  const emps: any[] = (await db("empresas?select=id,nome,ramo,cidade,whatsapp,instagram,status,criado_em&criado_em=gte." + encodeURIComponent(desde) + "&order=criado_em.asc&limit=50")) || [];
  const parados = await avisarParados(token, chat, agora);
  if (!emps.length) return { novas: 0, avisadas: 0, parados };
  const ja: any[] = (await db("avisos?select=empresa_id&tipo=eq.novo&canal=eq.dono&empresa_id=in.(" + emps.map((e) => e.id).join(",") + ")")) || [];
  const feito = new Set(ja.map((a) => a.empresa_id));
  let avisadas = 0;
  for (const e of emps) {
    if (feito.has(e.id)) continue;
    const r = await fetch("https://api.telegram.org/bot" + token + "/sendMessage", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chat_id: chat, text: mensagem(e), disable_web_page_preview: true }),
    });
    if (!r.ok) { console.error("aviso-cliente-novo telegram", r.status, (await r.text()).slice(0, 200)); continue; }   // tenta de novo na próxima rodada
    await db("avisos?on_conflict=empresa_id,tipo,canal,referencia", { method: "POST", prefer: "resolution=ignore-duplicates,return=minimal", body: { empresa_id: e.id, tipo: "novo", canal: "dono", referencia: String(e.criado_em).slice(0, 10) } });
    avisadas++;
  }
  return { novas: emps.length, avisadas, parados };
}

export async function handler(req: Request): Promise<Response> {
  if (!env("CRON_SECRET") || req.headers.get("Authorization") !== "Bearer " + env("CRON_SECRET")) return new Response("não autorizado", { status: 401 });
  try {
    const r = await rodar();
    return new Response(JSON.stringify(r), { status: 200, headers: { "Content-Type": "application/json" } });
  } catch (e) {
    console.error("aviso-cliente-novo erro", e);
    return new Response(String((e as Error).message || e), { status: 500 });
  }
}

if ((globalThis as any).Deno) (globalThis as any).Deno.serve(handler);
