// Anuncia Aí — função "comunicado-email" (Supabase Edge Function)
// O dono, logado no painel (aba ✉️ Comunicados), manda um comunicado guardado por e-mail aos clientes marcados.
//   * só administrador (tabela "admins") pode chamar;
//   * só vai para quem NÃO desligou "receber novidades" (empresas.aceita_comunicados) e não está cancelado;
//   * cada cliente recebe o mesmo comunicado uma vez só (tabela "avisos": tipo "com"+8 letras do id, canal "email");
//   * usa os mesmos segredos da cobrança: BREVO_API_KEY e EMAIL_FROM. Nada de chave no código.
// Configuração em "Verify JWT": DESLIGADO (a função confere o login e o administrador sozinha).

const env = (k: string) => (globalThis as any).Deno ? (globalThis as any).Deno.env.get(k) : (globalThis as any).process?.env?.[k];
function chaveServidor() {
  const antiga = env("SUPABASE_SERVICE_ROLE_KEY");
  if (antiga) return antiga;
  try { const k = JSON.parse(env("SUPABASE_SECRET_KEYS") || "{}"); return k.default || Object.values(k)[0] || ""; } catch { return ""; }
}
const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
function resp(dados: any, status = 200) { return new Response(JSON.stringify(dados), { status, headers: { ...CORS, "Content-Type": "application/json" } }); }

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
async function usuarioLogado(req: Request) {
  const auth = req.headers.get("Authorization") || "";
  if (!auth.startsWith("Bearer ")) return null;
  const r = await fetch(env("SUPABASE_URL") + "/auth/v1/user", { headers: { apikey: chaveServidor(), Authorization: auth } });
  if (!r.ok) return null;
  return await r.json();
}
export function nomeSeguro(t: string) {
  const n = String(t || "")
    .replace(/https?:\/\/\S*|www\.\S*|\S+@\S+|\S+\.(com|br|net|org|io|me|ly|app|site|online|link)\S*/gi, " ")
    .replace(/[^\p{L}\p{N} &'-]/gu, " ").replace(/\d{3,}/g, " ").replace(/\s+/g, " ").trim().slice(0, 40).trim();
  return n || "cliente";
}
const esc = (t: string) => String(t || "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" } as any)[c]);
export function dataBR(d: Date) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo", year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
}
export function corpoHtml(nome: string, c: any, app: string) {
  return '<div style="font-family:Arial,sans-serif;max-width:560px;margin:auto;color:#1f2937">' +
    '<h2 style="color:#7c3aed;margin:0 0 12px">Anuncia Aí</h2>' +
    '<p style="font-size:16px">Olá, ' + esc(nome) + "!</p>" +
    '<p style="font-size:17px;font-weight:bold;margin:12px 0 6px">' + esc(c.titulo) + "</p>" +
    '<p style="font-size:16px;line-height:1.5;white-space:pre-wrap">' + esc(c.texto) + "</p>" +
    (app ? '<p style="margin:22px 0"><a href="' + esc(app) + '" style="background:#7c3aed;color:#fff;padding:12px 20px;border-radius:10px;text-decoration:none;font-weight:bold">Abrir o Anuncia Aí</a></p>' : "") +
    '<p style="color:#6b7280;font-size:12px;margin-top:24px">Você recebe este e-mail porque tem conta no Anuncia Aí. Para não receber novidades, desligue “Receber novidades e comunicados” em Minha marca, dentro do app.</p></div>';
}

async function enviar(para: string, nome: string, assunto: string, html: string) {
  const r = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST", headers: { "api-key": env("BREVO_API_KEY"), "Content-Type": "application/json", accept: "application/json" },
    body: JSON.stringify({ sender: { name: "Anuncia Aí", email: env("EMAIL_FROM") }, to: [{ email: para, name: nome }], subject: assunto, htmlContent: html }),
  });
  if (!r.ok) throw new Error("Brevo " + r.status + ": " + (await r.text()).slice(0, 160));
}

export async function handler(req: Request) {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return resp({ erro: "Método não permitido" }, 405);
  try {
    const u = await usuarioLogado(req);
    if (!u || !u.email) return resp({ erro: "Entre de novo no painel." }, 401);
    const adm = (await db("admins?select=email")) || [];
    if (!u.email_confirmed_at || !adm.some((a: any) => String(a.email).toLowerCase() === String(u.email).toLowerCase())) return resp({ erro: "Só o administrador pode enviar comunicados." }, 403);
    if (!env("BREVO_API_KEY") || !env("EMAIL_FROM")) return resp({ erro: "E-mail não configurado (BREVO_API_KEY e EMAIL_FROM nos segredos)." }, 400);

    const corpo = await req.json().catch(() => ({}));
    const cid = String(corpo.comunicado_id || ""), ids: string[] = Array.isArray(corpo.ids) ? corpo.ids.map(String) : [];
    if (!/^[0-9a-f-]{36}$/i.test(cid)) return resp({ erro: "Comunicado inválido." }, 400);
    if (!ids.length || ids.length > 500 || ids.some((i) => !/^[0-9a-f-]{36}$/i.test(i))) return resp({ erro: "Lista de clientes inválida (1 a 500)." }, 400);

    const c = (await db("comunicados?select=id,titulo,texto&id=eq." + cid))?.[0];
    if (!c) return resp({ erro: "Comunicado não encontrado." }, 404);
    const tipo = "com" + cid.replace(/-/g, "").slice(0, 8), ref = "2000-01-01";
    const app = (env("APP_URL") || "") ? env("APP_URL") + "/app.html" : "";

    const lista = await db("empresas?select=id,nome,email,status,aceita_comunicados&id=in.(" + ids.join(",") + ")");
    const res: any = { enviados: 0, ja_enviados: 0, pulados: 0, erros: [] as string[] };
    for (const e of lista || []) {
      if (!e.email || e.status === "cancelada" || e.aceita_comunicados === false) { res.pulados++; continue; }
      // reserva antes de mandar: se já existe, não manda de novo (a data fixa faz o par único por comunicado)
      const r = await db("avisos?on_conflict=empresa_id,tipo,canal,referencia", {
        method: "POST", prefer: "return=representation,resolution=ignore-duplicates",
        body: { empresa_id: e.id, tipo, canal: "email", referencia: ref, ok: false, erro: "enviando" },
      });
      const aid = r && r[0] ? r[0].id : null;
      if (!aid) { res.ja_enviados++; continue; }
      try {
        await enviar(e.email, nomeSeguro(e.nome), String(c.titulo).slice(0, 120), corpoHtml(nomeSeguro(e.nome), c, app));
        await db("avisos?id=eq." + aid, { method: "PATCH", prefer: "return=minimal", body: { ok: true, erro: null } });
        res.enviados++;
      } catch (err) {
        // falhou: libera a reserva para o dono poder tentar de novo
        await db("avisos?id=eq." + aid, { method: "DELETE", prefer: "return=minimal" }).catch(() => {});
        res.erros.push(nomeSeguro(e.nome) + ": " + String((err as any)?.message || err).slice(0, 160));
      }
    }
    return resp(res);
  } catch (err) {
    return resp({ erro: String((err as any)?.message || err).slice(0, 200) }, 500);
  }
}
if ((globalThis as any).Deno) (globalThis as any).Deno.serve(handler);
