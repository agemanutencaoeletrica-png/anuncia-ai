// Service worker do Anuncia Aí: sempre confere a versão nova no servidor;
// sem internet, abre a última cópia guardada. Dados e pagamentos nunca ficam aqui.
var CACHE = "anuncia-v111";
var BASICOS = ["./index.html", "./app.html", "./vendas.html", "./grupo.html", "./grupo-bh.png", "./estilo.css", "./comum.js", "./artes.js", "./carrossel.js", "./semana.js", "./divulgacao.js", "./app.js", "./publico.js", "./vitrine.html", "./guia.html", "./termos.html", "./privacidade.html", "./config.js", "./icone.svg", "./manifest.webmanifest", "./manifest-dono.webmanifest", "./icone-dono-192.png", "./icone-dono-512.png"];
self.addEventListener("install", function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(BASICOS); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener("activate", function (e) {
  e.waitUntil(caches.keys().then(function (ks) { return Promise.all(ks.filter(function (k) { return k.indexOf("anuncia-") === 0 && k !== CACHE; }).map(function (k) { return caches.delete(k); })); })
    .then(function () { return self.clients.claim(); }));
});
self.addEventListener("fetch", function (e) {
  var r = e.request;
  var u = new URL(r.url);
  if (r.method !== "GET" || u.origin !== self.location.origin || /\/(rest|auth|storage|functions)\/v1\//.test(u.pathname) || /\.mp4$/.test(u.pathname)) return;  // API nunca passa pelo cache
  e.respondWith(fetch(r.url, { cache: "no-cache", credentials: "same-origin" }).then(function (resp) {
    if (resp.ok) { var c = resp.clone(); caches.open(CACHE).then(function (k) { k.put(r, c); }); }
    return resp;
  }).catch(function () { return caches.match(r, { ignoreSearch: true }).then(function (m) { return m || Response.error(); }); }));
});
