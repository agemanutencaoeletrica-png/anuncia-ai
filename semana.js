// 🗓️ Gerar a semana: monta o plano de posts dos próximos dias (datas comemorativas + ideia de cada dia da semana),
// já com texto do ramo da empresa. Só gera o plano (a tela e a imagem ficam no app.js). Sem servidor, sem IA.
(function () {
  "use strict";
  var R = window.AN_ARTES;
  var DIAS = ["Domingo", "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"];

  function ex(modelo, campo, ramo) {
    var v = R.exemploRamo(modelo, campo, ramo); if (v !== undefined) return v;
    var m = R.MODELOS[modelo].campos.filter(function (f) { return f[0] === campo; })[0]; return m ? m[2] : "";
  }
  function camposPadrao(modelo, ramo) { var c = {}; R.MODELOS[modelo].campos.forEach(function (f) { c[f[0]] = ex(modelo, f[0], ramo); }); return c; }
  // uma dica do ramo, diferente a cada dia (vem das dicas do carrossel)
  function dica(E, i) {
    try {
      if (window.AN_CARR) { var t = window.AN_CARR.roteiro("dicas", E, 5).filter(function (x) { return x.tipo === "conteudo" || (x.x && x.tipo !== "capa" && x.tipo !== "cta"); }); if (t.length) return t[i % t.length].x; }
    } catch (e) { /* usa o texto do modelo */ }
    return "";
  }

  // E = empresa; inicio = Date (hoje); dias = quantos dias olhar; soUteis = pula sábado e domingo
  function plano(E, inicio, dias, soUteis) {
    inicio = inicio || new Date(); dias = dias || 7;
    var ini = new Date(inicio.getFullYear(), inicio.getMonth(), inicio.getDate()), ramo = (E && E.ramo) || "";
    var datas = R.datasProximas(ini, dias - 1), out = [];
    for (var i = 0; i < dias; i++) {
      var d = new Date(ini.getFullYear(), ini.getMonth(), ini.getDate() + i), ds = d.getDay();
      if (soUteis && (ds === 0 || ds === 6)) continue;
      var dt = datas.filter(function (x) { return x.em === i; })[0], item = { data: d, dia: DIAS[ds], motivo: "", modelo: "", campos: {} };
      if (dt) {
        item.modelo = "divulgar"; item.campos = camposPadrao("divulgar", ramo); Object.assign(item.campos, { selo: dt.selo, titulo: dt.titulo, texto: dt.texto, detalhe: dt.detalhe }); item.motivo = dt.ic + " " + dt.nome;
      } else if (ds === 0) {
        item.modelo = "frase"; item.campos = { texto: R.fraseDoDia("ramo", ramo, 0, d), autor: "", tema: "ramo" }; item.motivo = "💬 Frase para começar a semana";
      } else if (ds === 1) {
        item.modelo = "aviso"; item.campos = camposPadrao("aviso", ramo);
        if (E && E.horario) item.campos.texto = String(E.horario);
        item.motivo = "📢 Horário e avisos da semana";
      } else if (ds === 2) { item.modelo = "divulgar"; item.campos = camposPadrao("divulgar", ramo); item.motivo = "📣 Apresente um serviço ou produto"; }
      else if (ds === 3) { item.modelo = "servico"; item.campos = camposPadrao("servico", ramo); item.motivo = "🛠️ Mostre tudo o que você oferece"; }
      else if (ds === 4) {
        item.modelo = "novidade"; item.campos = camposPadrao("novidade", ramo); var t = dica(E, Math.floor(d.getTime() / 6048e5));
        if (t) { item.campos.titulo = "Dica do dia"; item.campos.texto = t; }
        item.motivo = "💡 Dica do seu ramo (com fotos de antes e depois, troque o modelo)";
      } else if (ds === 5) { item.modelo = "promocao"; item.campos = camposPadrao("promocao", ramo); item.motivo = "🔥 Promoção de fim de semana"; }
      else { item.modelo = "novidade"; item.campos = camposPadrao("novidade", ramo); item.motivo = "✨ Uma novidade para o fim de semana"; }
      out.push(item);
    }
    return out;
  }
  window.AN_SEMANA = { plano: plano };
})();
