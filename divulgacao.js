// Divulgação (painel do dono): carrosséis prontos para postar à mão (Instagram, WhatsApp, Telegram).
// 1) Anuncia Aí (6 imagens, as mesmas do carrossel que o robô manda ao grupo do Telegram); 2) Instagram da AGE (5 imagens, mineirês).
// As imagens ficam no próprio site; nada é gravado no banco. Só aparece no painel do dono.
(function () {
  "use strict";
  var A = window.AN, esc = A.esc, $ = A.$, $$ = A.$$;
  var APP = "https://agemanutencaoeletrica-png.github.io/anuncia-ai/";
  var CARROSSEIS = [
    { id: "anuncia", titulo: "🎨 Anuncia Aí (6 slides, 1080×1080)", arq: "anuncia-ai-carrossel",
      imgs: ["divulgacao-grupo.jpg", "divulgacao-grupo-2.jpg", "divulgacao-grupo-3.jpg", "divulgacao-grupo-4.jpg", "divulgacao-grupo-5.jpg", "divulgacao-grupo-6.jpg"],
      legenda: "🎨 Quer artes profissionais para o seu negócio, sem saber desenhar?\nNo Anuncia Aí você põe a sua logo, escolhe o modelo e já sai com a legenda pronta. Dá para fazer post, vídeo para Reels e Status e carrossel, direto do celular.\n\n🆓 Teste grátis, sem cadastro: " + APP + "app.html?demo=1\n👥 Grupo no Telegram: https://t.me/anunciaai_bh\n\n#anunciaai #marketingdigital #artesparaempresas #pequenosnegocios #empreendedorismo #belohorizonte" },
    { id: "ig", titulo: "📸 Instagram da AGE (5 slides, 1080×1350)", arq: "age-instagram-carrossel",
      imgs: ["divulgacao/ig-1.jpg", "divulgacao/ig-2.jpg", "divulgacao/ig-3.jpg", "divulgacao/ig-4.jpg", "divulgacao/ig-5.jpg"],
      legenda: "SEGUIDORES SEUS LINDOS, CADÊ VCS? 👀\nSegue nóis aí, só, E INDIQUE PARA OS SEUS SEGUIDORES!\nNóis segue todos de vorta, nóis cuti e nóis comenta em alguns posts. Nóis promete! 💛\n\n📲 WhatsApp: (31) 98858-9772\nhttps://www.instagram.com/ageeletricaepintura/\n\n#pinturabh #belohorizonte #manutencaoeletrica #reformabh" }
  ];
  function nomeArq(c, i) { return c.arq + "-" + (i + 1) + ".jpg"; }
  function blob(url) { return fetch(url, { cache: "no-cache" }).then(function (r) { if (!r.ok) throw new Error("imagem não encontrada: " + url); return r.blob(); }); }
  function arquivos(c) { return Promise.all(c.imgs.map(function (u, i) { return blob(u).then(function (b) { return new File([b], nomeArq(c, i), { type: "image/jpeg" }); }); })); }
  function baixarTodas(c) {
    var i = 0;
    (function prox() {
      if (i >= c.imgs.length) { A.avisar("✔ " + c.imgs.length + " imagens baixadas, na ordem", "ok"); return; }
      var k = i++; blob(c.imgs[k]).then(function (b) { A.baixar(b, nomeArq(c, k)); setTimeout(prox, 450); }, function (e) { A.avisar(e.message, "erro"); });
    })();
  }
  function compartilhar(c, legenda) {
    arquivos(c).then(function (fs) {
      if (navigator.canShare && navigator.canShare({ files: fs })) return navigator.share({ files: fs, text: legenda }).catch(function () {});
      A.avisar("Este aparelho não abre o menu de compartilhar com várias imagens. Use \"Baixar todas\".", "erro");
    }, function (e) { A.avisar(e.message, "erro"); });
  }
  function ver(c) {
    c.innerHTML = '<div class="cartao"><h2>📣 Divulgação</h2>' +
      '<p class="mudo">Carrosséis prontos para você postar à mão. Passe os slides, baixe todos de uma vez e copie a legenda. <b>No Instagram:</b> + → Publicação → escolha as imagens <b>na ordem</b> (ícone de várias fotos) → cole a legenda.</p>' +
      '<p class="mudo peq">O carrossel do Anuncia Aí é o mesmo que o robô manda ao grupo do Telegram 6 vezes por dia. Só você vê esta aba.</p></div>' +
      CARROSSEIS.map(function (k) {
        return '<div class="cartao" data-dv="' + k.id + '"><h3>' + esc(k.titulo) + '</h3>' +
          '<div style="display:flex;gap:10px;overflow-x:auto;padding:6px 0">' + k.imgs.map(function (u, i) { return '<div style="flex:0 0 auto;text-align:center"><img src="' + esc(u) + '" alt="slide ' + (i + 1) + '" style="height:220px;border-radius:12px;border:1px solid #ddd;display:block"><span class="peq mudo">' + (i + 1) + '</span></div>'; }).join("") + '</div>' +
          '<div class="linha" style="gap:8px;flex-wrap:wrap;margin:10px 0"><button class="btn" data-dv-baixar="' + k.id + '">⬇ Baixar todas (' + k.imgs.length + ')</button><button class="btn sec" data-dv-comp="' + k.id + '">📤 Compartilhar (celular)</button></div>' +
          '<label>Legenda (pode editar)</label><textarea id="dv-leg-' + k.id + '" rows="9" style="width:100%">' + esc(k.legenda) + '</textarea>' +
          '<div class="linha" style="margin-top:8px"><button class="btn sec" data-dv-copiar="' + k.id + '">📋 Copiar a legenda</button></div></div>';
      }).join("");
    function por(id) { return CARROSSEIS.filter(function (k) { return k.id === id; })[0]; }
    $$("[data-dv-baixar]", c).forEach(function (b) { b.onclick = function () { baixarTodas(por(b.getAttribute("data-dv-baixar"))); }; });
    $$("[data-dv-comp]", c).forEach(function (b) { var k = por(b.getAttribute("data-dv-comp")); b.onclick = function () { compartilhar(k, $("#dv-leg-" + k.id, c).value); }; });
    $$("[data-dv-copiar]", c).forEach(function (b) { var k = por(b.getAttribute("data-dv-copiar")); b.onclick = function () { A.copiar($("#dv-leg-" + k.id, c).value, "Legenda copiada"); }; });
  }
  window.AN_DIVULGACAO = { ver: ver, CARROSSEIS: CARROSSEIS };
})();
