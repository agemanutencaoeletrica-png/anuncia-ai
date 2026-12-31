// Anuncia Aí — modelos de arte desenhados no navegador (canvas), com a marca da empresa.
(function () {
  "use strict";
  var FORMATOS = { post: [1080, 1350, "Post (feed)"], story: [1080, 1920, "Story / Status"], quadrado: [1080, 1080, "Quadrado"] };
  // ramos com as hashtags da legenda; a empresa também pode digitar um ramo que não está aqui
  var RAMOS = {
    "Restaurante / Lanchonete": "#restaurante #comida #delivery #almoco #comidaboa",
    "Pizzaria": "#pizzaria #pizza #delivery #noitedepizza",
    "Hamburgueria": "#hamburgueria #hamburguer #burger #delivery",
    "Açaí / Sorveteria": "#acai #sorveteria #sorvete #sobremesa",
    "Marmitaria / Quentinhas": "#marmitaria #marmita #almoco #comidacaseira",
    "Padaria / Confeitaria": "#padaria #confeitaria #cafedamanha #doces #bolos",
    "Doces e bolos caseiros": "#bolocaseiro #doces #encomendas #festa",
    "Bar / Distribuidora de bebidas": "#bar #distribuidora #bebidas #happyhour",
    "Mercado / Mercearia": "#mercado #ofertas #promocao #economia",
    "Hortifrúti / Açougue": "#hortifruti #acougue #carnes #frutas #verduras",
    "Salão de beleza / Barbearia": "#salaodebeleza #cabelo #barbearia #beleza #autoestima",
    "Manicure / Sobrancelhas / Cílios": "#manicure #unhas #sobrancelhas #cilios #beleza",
    "Saúde / Clínica / Estética": "#saude #estetica #bemestar #clinica",
    "Farmácia / Drogaria": "#farmacia #drogaria #saude #cuidado",
    "Ótica": "#otica #oculos #lentes #examedevista",
    "Loja de roupas / Moda": "#moda #lookdodia #roupas #estilo #novidades",
    "Calçados / Acessórios / Bolsas": "#calcados #acessorios #bolsas #moda",
    "Papelaria / Presentes": "#papelaria #presentes #volteasaulas #lembrancinhas",
    "Floricultura": "#floricultura #flores #presentes #buque",
    "Loja de celulares / Informática": "#celulares #informatica #acessorios #tecnologia",
    "Material de construção": "#materialdeconstrucao #obra #reforma #construcao",
    "Eletricista": "#eletricista #instalacaoeletrica #manutencaoeletrica #quadrodeenergia #nr10",
    "Pintura residencial e predial": "#pintura #pintor #pinturaresidencial #pinturapredial #reforma",
    "Pintura industrial": "#pinturaindustrial #demarcacaodepiso #pisoepoxi #galpao #pinturaanticorrosiva",
    "Fachadas e vidros (acesso por corda)": "#acessoporcorda #pinturadefachada #limpezadevidros #trabalhoemaltura #nr35",
    "Reformas / Construção / Pedreiro": "#reforma #construcao #pedreiro #obra #acabamento",
    "Gesso / Drywall": "#gesso #drywall #forrodegesso #sancas #reforma",
    "Encanador / Hidráulica": "#encanador #hidraulica #vazamento #manutencao",
    "Ar-condicionado / Refrigeração": "#arcondicionado #refrigeracao #instalacao #manutencaopreventiva",
    "Marcenaria / Móveis planejados": "#marcenaria #moveisplanejados #moveissobmedida #decoracao",
    "Serralheria / Vidraçaria": "#serralheria #vidracaria #portao #esquadrias #boxdebanheiro",
    "Limpeza / Diarista": "#limpeza #diarista #faxina #casalimpa",
    "Jardinagem / Paisagismo": "#jardinagem #paisagismo #jardim #plantas",
    "Dedetização / Controle de pragas": "#dedetizacao #controledepragas #descupinizacao #higienizacao",
    "Mudanças / Fretes": "#mudancas #fretes #carreto #transporte",
    "Chaveiro": "#chaveiro #chaves #fechaduras #24horas",
    "Assistência técnica (celular, eletrodomésticos)": "#assistenciatecnica #conserto #celular #eletrodomesticos",
    "Prestador de serviço (elétrica, pintura, reformas)": "#reforma #eletricista #pintura #manutencao #obra",
    "Oficina / Auto peças": "#oficina #mecanica #carros #autopecas",
    "Lava-jato / Estética automotiva": "#lavajato #esteticaautomotiva #carrolimpo #polimento",
    "Autoescola": "#autoescola #cnh #habilitacao #direcao",
    "Pet shop / Veterinário": "#petshop #pets #cachorro #gato #banhoetosa",
    "Academia / Esportes": "#academia #treino #saude #fitness",
    "Educação / Cursos": "#cursos #educacao #aprender #aulas",
    "Fotografia / Eventos / Festas": "#fotografia #eventos #festas #decoracaodefesta",
    "Costura / Ajustes": "#costura #ajustes #costureira #sobmedida",
    "Imobiliária / Corretor": "#imoveis #casapropria #aluguel #corretor",
    "Consórcio / Seguros / Crédito": "#consorcio #seguros #credito #casapropria #carronovo",
    "Marketing / Artes e design": "#marketing #design #artes #redessociais #negociolocal",
    "Arquitetura / Design de interiores": "#arquitetura #designdeinteriores #projeto #decoracao #reforma",
    "Tecnologia / Sites e aplicativos": "#tecnologia #site #aplicativo #negociodigital",
    "Transporte / Entregas / Motorista": "#transporte #entregas #motorista #frete",
    "Cosméticos / Perfumaria": "#cosmeticos #perfumaria #beleza #cuidados",
    "Móveis / Decoração (loja)": "#moveis #decoracao #casa #lojadecoracao",
    "Igreja / ONG / Associação": "#igreja #ong #comunidade #solidariedade",
    "Contabilidade / Escritório": "#contabilidade #contador #mei #empresas",
    "Advocacia": "#advocacia #advogado #direito #consultajuridica",
    "Turismo / Viagens": "#turismo #viagens #passeios #ferias",
    "Outro": "#empreendedorismo #negociolocal #compredopequeno"
  };
  // ramo digitado pela empresa: vira hashtag junto com as de negócio local
  function tagsRamo(ramo) {
    if (RAMOS[ramo]) return RAMOS[ramo];
    var t = String(ramo || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().split(/[^a-z0-9]+/).filter(function (w) { return w.length > 2; }).slice(0, 4);
    var junto = t.length > 1 ? ["#" + t.join("")] : [];
    return junto.concat(t.map(function (w) { return "#" + w; })).concat([RAMOS.Outro]).join(" ");
  }
  // ---------- frases do dia: por tema e pelo ramo da empresa ----------
  var TEMAS_FRASE = {
    ramo: "🏷️ Do meu ramo", motivacional: "💪 Motivacional", prosperidade: "💰 Prosperidade", fe: "🙏 Fé e esperança",
    gratidao: "💛 Gratidão", trabalho: "🛠️ Trabalho e capricho", clientes: "🤝 Para os clientes", segunda: "☀️ Bom dia / semana", familia: "🏠 Família"
  };
  var FRASES = {
    motivacional: [
      "Grandes obras começam com um primeiro passo bem dado.", "Não espere a hora certa: comece e ajuste no caminho.",
      "Cada dia é uma chance nova de fazer melhor que ontem.", "Disciplina leva aonde a motivação sozinha não chega.",
      "Quem não desiste já está na frente.", "Pequenos avanços todo dia viram grandes resultados.",
      "O cansaço passa, o orgulho do trabalho feito fica.", "Sonho grande se constrói com tarefa pequena bem feita.",
      "Você não precisa ser perfeito, precisa ser constante.", "Hoje é um ótimo dia para começar."
    ],
    prosperidade: [
      "Prosperidade é plantar com trabalho e colher com gratidão.", "Quem trabalha com honestidade nunca fica sem caminho.",
      "Que a sua semana seja de portas abertas e boas oportunidades.", "Cuide do pouco e o muito virá.",
      "Riqueza de verdade é ter saúde, trabalho e gente boa por perto.", "Bons negócios nascem de boas relações.",
      "Economia de hoje é tranquilidade de amanhã.", "Onde há esforço, há colheita.",
      "Abundância começa quando a gente valoriza o que já tem.", "Prospere fazendo o bem: o resultado volta."
    ],
    fe: [
      "Entregue o seu caminho a Deus e siga com fé.", "Quando o dia pesar, lembre: Deus está no controle.",
      "A fé não tira as pedras do caminho, mas dá força para passar por elas.", "Gratidão a Deus por mais um dia de trabalho e saúde.",
      "Tudo tem o seu tempo. Confie e continue.", "Com fé, cada recomeço é uma bênção.",
      "Seja luz por onde passar.", "Deus abençoe o seu trabalho e a sua casa.",
      "Esperança é acordar acreditando que hoje pode ser melhor.", "O que é seu está guardado. Continue fazendo a sua parte."
    ],
    gratidao: [
      "Obrigado a cada cliente que confia no nosso trabalho.", "Gratidão por mais um dia de portas abertas.",
      "Agradecer abre caminho para coisas boas.", "Cada cliente satisfeito é a nossa maior conquista.",
      "Gratidão é a memória do coração.", "Hoje, agradeça por algo simples.",
      "Somos gratos por fazer parte da sua história.", "Obrigado pela preferência e pela indicação!"
    ],
    trabalho: [
      "Fazer bem feito é a melhor propaganda.", "Capricho não se vê só na entrega, se vê nos anos seguintes.",
      "Qualidade é fazer certo mesmo quando ninguém está olhando.", "Serviço bom é aquele que o cliente indica.",
      "O detalhe faz a diferença.", "Pressa passa, o acabamento fica.",
      "Trabalho honesto é a base de tudo.", "Prazo cumprido é respeito com o cliente.",
      "Segurança não é custo, é cuidado com quem volta para casa.", "Profissional bom aprende todo dia."
    ],
    clientes: [
      "Seu sorriso é o nosso melhor resultado.", "Aqui você é tratado como gostaríamos de ser tratados.",
      "Atender bem é o nosso jeito de agradecer.", "Você pede, a gente faz com carinho.",
      "Conte com a gente: estamos aqui para ajudar.", "Indicou, ganhou nossa gratidão!",
      "Seu bem-estar é a nossa prioridade.", "Volte sempre: a casa é sua."
    ],
    segunda: [
      "Bom dia! Que a semana seja leve e produtiva.", "Nova semana, novas oportunidades.",
      "Café, coragem e bora trabalhar!", "Comece o dia com gratidão e termine com orgulho.",
      "Sexta chegou! Obrigado pela semana, até segunda.", "Bom dia! Hoje é dia de fazer acontecer.",
      "Que o seu dia seja tão bom quanto o seu esforço.", "Segunda-feira é recomeço: vamos com tudo!"
    ],
    familia: [
      "Tudo o que fazemos é pela nossa família.", "Casa cheia é coração feliz.",
      "Família é onde a vida começa e o amor nunca acaba.", "Trabalhamos todo dia para levar o melhor para casa.",
      "Empresa familiar: feito com o cuidado de quem é da casa.", "Tempo com a família é o melhor investimento."
    ]
  };
  // frases do ramo: o grupo sai das palavras do ramo da empresa
  var FRASES_RAMO = {
    obra: ["Grandes obras começam com um bom planejamento.", "Bem feito uma vez, tranquilo por muitos anos.", "Seu espaço merece mão de obra de confiança.",
      "Segurança e capricho em cada etapa da obra.", "Reforma boa é aquela que termina no prazo.", "Cor nova, ambiente novo, vida nova."],
    comida: ["Comida boa é aquela que abraça.", "Feito com carinho, servido com alegria.", "Fome boa se resolve aqui.",
      "O segredo é o tempero e o amor.", "Mesa cheia, coração feliz.", "Sabor de casa, feito para você."],
    beleza: ["Cuidar de si é um ato de amor.", "Autoestima também é saúde.", "Você merece se sentir bem todos os dias.",
      "Beleza é se sentir bem com quem você é.", "Um novo visual muda o dia.", "Tire um tempo para você."],
    comercio: ["Aqui você encontra o que precisa com preço justo.", "Compre do pequeno: você ajuda um sonho a crescer.", "Atendimento de perto faz toda a diferença.",
      "Novidades chegando toda semana!", "Qualidade que cabe no seu bolso.", "Obrigado por comprar no comércio do bairro."],
    saude: ["Saúde é o nosso bem mais precioso.", "Prevenir é sempre o melhor cuidado.", "Cuide do corpo e da mente.",
      "Pequenos hábitos, grande saúde.", "Seu bem-estar em primeiro lugar."],
    pets: ["Quem tem pet tem amor em dobro.", "Pet feliz, casa feliz.", "Cuidamos do seu amigo como se fosse nosso."],
    carro: ["Carro bem cuidado dura muito mais.", "Revisão em dia é segurança na estrada.", "Seu carro em boas mãos."],
    negocio: ["Seu sonho merece um bom planejamento.", "Organização hoje, tranquilidade amanhã.", "Conquiste o que é seu com segurança.",
      "Planejar é o primeiro passo para conquistar."]
  };
  function grupoRamo(ramo) {
    var r = String(ramo || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
    if (/pint|eletric|reform|constru|obra|arquitet|interior|gesso|drywall|encan|hidraul|ar-cond|refriger|marcen|serralh|vidrac|fachad|corda|pedreir|jardin|dedetiz|limpeza|chaveir|mudan|assistencia|prestador/.test(r)) return "obra";
    if (/restaur|lanch|pizz|hamburg|acai|sorvet|marmit|padar|confeit|doce|bolo|bar|bebida|hortifr|acougue/.test(r)) return "comida";
    if (/salao|beleza|barbear|manicur|sobrancel|cilio|estetic|drenagem|massag|depil|maquiag|cabele/.test(r)) return "beleza";
    if (/saude|clinic|farmac|drogar|otica|academ|esport|fisio|nutri|psicolog|dentis|odont/.test(r)) return "saude";
    if (/pet|veterin/.test(r)) return "pets";
    if (/oficin|auto|lava|carro/.test(r)) return "carro";
    if (/consorc|seguro|credit|contab|advoc|imobil|corretor|marketing|design|tecnolog|site/.test(r)) return "negocio";
    return "comercio";
  }
  function frasesDoTema(tema, ramo) { return tema === "ramo" || !FRASES[tema] ? FRASES_RAMO[grupoRamo(ramo)] : FRASES[tema]; }
  // a do dia muda sozinha a cada dia; "salto" pula para a próxima (botão Outra frase)
  function fraseDoDia(tema, ramo, salto, data) {
    var ls = frasesDoTema(tema, ramo), d = data || new Date();
    var dia = Math.floor((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())) / 864e5);
    return ls[(((dia + (salto || 0)) % ls.length) + ls.length) % ls.length];
  }
  // textos de exemplo de cada modelo conforme o ramo da empresa (só o que vem preenchido de início; o cliente edita). Sem ramo reconhecido, usa o exemplo padrão.
  var EXEMPLOS_RAMO = {
    obra: { promocao: { titulo: "Pintura de apartamento", de: "", por: "Sob orçamento", detalhe: "Orçamento sem compromisso", selo: "OFERTA" }, divulgar: { titulo: "Reformas e reparos", texto: "Equipe treinada, material de qualidade e garantia", detalhe: "Peça seu orçamento!", selo: "ORÇAMENTO GRÁTIS" }, novidade: { titulo: "Novo serviço disponível!", texto: "Agora também atendemos manutenção preventiva" }, servico: { itens: "Pintura\nInstalação elétrica\nReformas\nManutenção" } },
    comida: { promocao: { titulo: "Pizza grande", de: "59,90", por: "39,90", detalhe: "Só até domingo!", selo: "PROMOÇÃO" }, divulgar: { titulo: "Peça pelo WhatsApp", texto: "Feito na hora, com ingredientes frescos", detalhe: "Entrega no bairro", selo: "ENTREGA" }, novidade: { titulo: "Novo no cardápio!", texto: "Venha experimentar o prato novo da casa" }, servico: { itens: "Almoço executivo\nMarmitas\nEncomendas\nEntregas" } },
    beleza: { promocao: { titulo: "Sessão especial", de: "120,00", por: "89,90", detalhe: "Agende seu horário!", selo: "PROMOÇÃO" }, divulgar: { titulo: "Cuide de você", texto: "Atendimento com hora marcada e produtos de qualidade", detalhe: "Agende pelo WhatsApp", selo: "AGENDE" }, novidade: { titulo: "Novo tratamento!", texto: "Conheça o novo serviço do nosso espaço" }, servico: { itens: "Atendimento com hora marcada\nSessões individuais\nPacotes promocionais\nAgendamento pelo WhatsApp" } },
    comercio: { promocao: { titulo: "Produto em oferta", de: "59,90", por: "39,90", detalhe: "Só até domingo!", selo: "PROMOÇÃO" }, divulgar: { titulo: "Venha nos conhecer", texto: "Variedade, preço justo e atendimento de perto", detalhe: "Estamos esperando você!", selo: "" }, novidade: { titulo: "Chegou novidade!", texto: "Venha conhecer a nova coleção" }, servico: { itens: "Atendimento personalizado\nEncomendas\nEntregas\nTroca garantida" } },
    saude: { promocao: { titulo: "Consulta ou avaliação", de: "", por: "Agende já", detalhe: "Vagas limitadas", selo: "AGENDA ABERTA" }, divulgar: { titulo: "Cuide da sua saúde", texto: "Atendimento com hora marcada e acolhimento", detalhe: "Agende pelo WhatsApp", selo: "AGENDE" }, novidade: { titulo: "Novo atendimento!", texto: "Agora com novos horários para você" }, servico: { itens: "Avaliação\nAtendimento individual\nAcompanhamento\nOrientação" } },
    pets: { promocao: { titulo: "Banho e tosa", de: "80,00", por: "59,90", detalhe: "Agende o horário do seu pet!", selo: "PROMOÇÃO" }, divulgar: { titulo: "Seu pet bem cuidado", texto: "Carinho, higiene e atenção em cada atendimento", detalhe: "Agende pelo WhatsApp", selo: "AGENDE" }, novidade: { titulo: "Novidade para o seu pet!", texto: "Conheça o novo serviço da casa" }, servico: { itens: "Banho\nTosa\nConsulta\nVenda de rações" } },
    carro: { promocao: { titulo: "Revisão completa", de: "", por: "Sob orçamento", detalhe: "Agende seu horário", selo: "REVISÃO" }, divulgar: { titulo: "Seu carro em boas mãos", texto: "Diagnóstico honesto, peças de qualidade e garantia", detalhe: "Peça seu orçamento!", selo: "ORÇAMENTO GRÁTIS" }, novidade: { titulo: "Novo serviço!", texto: "Agora também fazemos novos serviços para o seu carro" }, servico: { itens: "Revisão\nTroca de óleo\nFreios e suspensão\nAlinhamento" } },
    negocio: { promocao: { titulo: "Simulação gratuita", de: "", por: "Sem compromisso", detalhe: "Fale com a gente", selo: "GRÁTIS" }, divulgar: { titulo: "Planeje com segurança", texto: "Atendimento personalizado para o seu objetivo", detalhe: "Fale pelo WhatsApp", selo: "ATENDIMENTO" }, novidade: { titulo: "Novidade para você!", texto: "Conheça as novas condições" }, servico: { itens: "Atendimento personalizado\nSimulação\nAcompanhamento\nSuporte" } }
  };
  // devolve o exemplo do campo para o ramo (ou undefined = usar o padrão do modelo)
  function exemploRamo(modelo, campo, ramo) {
    if (!String(ramo || "").trim()) return undefined;
    var g = EXEMPLOS_RAMO[grupoRamo(ramo)], m = g && g[modelo];
    return m && campo in m ? m[campo] : undefined;
  }
  var MODELOS = {
    promocao: { nome: "Promoção", ic: "🔥", fotos: 1, campos: [["selo", "Selo", "PROMOÇÃO"], ["titulo", "Produto ou serviço", "Pizza grande"], ["de", "Preço antes (opcional)", "59,90"], ["por", "Preço agora (número ou texto, ex.: Sob orçamento)", "39,90"], ["detalhe", "Detalhe", "Só até domingo!"], ["termina", "Termina em (opcional, dd/mm/aaaa: o vídeo mostra a contagem de dias)", ""]] },
    divulgar: { nome: "Divulgar serviço", ic: "📣", fotos: 1, campos: [["selo", "Selo (opcional)", "ORÇAMENTO GRÁTIS"], ["titulo", "Serviço", "Pintura de fachada"],
      ["texto", "Descrição", "Equipe treinada, material de qualidade e garantia"], ["detalhe", "Chamada", "Peça seu orçamento!"]] },
    novidade: { nome: "Novidade", ic: "✨", fotos: 1, campos: [["titulo", "Título", "Chegou novidade!"], ["texto", "Texto", "Venha conhecer a nova coleção"]] },
    antes_depois: { nome: "Antes e depois", ic: "🔁", fotos: 2, campos: [["titulo", "Título", "Transformação completa"]] },
    servico: { nome: "Serviços", ic: "🛠️", fotos: 0, campos: [["titulo", "Título", "Nossos serviços"], ["itens", "Itens (um por linha, até 5)", "Instalação\nManutenção\nReforma"], ["detalhe", "Chamada", "Orçamento sem compromisso!"]] },
    aviso: { nome: "Aviso / horário", ic: "📢", fotos: 0, campos: [["titulo", "Título", "Horário de funcionamento"], ["texto", "Texto", "Seg a sex: 8h às 18h\nSábado: 8h às 12h"]] },
    frase: { nome: "Frase do dia", ic: "💬", fotos: 0, campos: [["texto", "Frase", "Quem faz com amor faz melhor."], ["autor", "Autor (opcional)", ""]] }
  };

  // preço: número ganha "R$"; texto (ex.: "Sob orçamento") aparece como foi escrito
  function ehValor(v) { return /^\s*(R\$\s*)?\d[\d.,]*\s*$/i.test(String(v || "")); }
  function preco(v) { v = String(v || "").trim(); return ehValor(v) ? "R$ " + v.replace(/^R\$\s*/i, "") : v; }
  function luz(hex) { var n = parseInt(String(hex || "#000000").slice(1), 16); var r = n >> 16 & 255, g = n >> 8 & 255, b = n & 255; return (0.299 * r + 0.587 * g + 0.114 * b) / 255; }
  function escurecer(hex, f) {
    var n = parseInt(String(hex || "#7c3aed").slice(1), 16);
    var c = [n >> 16 & 255, n >> 8 & 255, n & 255].map(function (x) { return Math.max(0, Math.min(255, Math.round(x * f))); });
    return "#" + c.map(function (x) { return (x + 256).toString(16).slice(1); }).join("");
  }
  function arred(cx, x, y, w, h, r) { ULT = Math.max(ULT, y + h); cx.beginPath(); cx.moveTo(x + r, y); cx.arcTo(x + w, y, x + w, y + h, r); cx.arcTo(x + w, y + h, x, y + h, r); cx.arcTo(x, y + h, x, y, r); cx.arcTo(x, y, x + w, y, r); cx.closePath(); }
  function quebrar(cx, texto, larg) {
    var linhas = [];
    String(texto || "").split("\n").forEach(function (par) {
      var pal = par.split(/\s+/).filter(Boolean), l = "";
      if (!pal.length) { linhas.push(""); return; }
      pal.forEach(function (p) { var t = l ? l + " " + p : p; if (cx.measureText(t).width > larg && l) { linhas.push(l); l = p; } else l = t; });
      linhas.push(l);
    });
    return linhas;
  }
  // estilo da arte (escolhido pela pessoa): família de letra, escala do texto, ajuste da foto
  var FAMILIAS = { padrao: "system-ui, Arial, sans-serif", forte: "Impact, 'Arial Black', 'Haettenschweiler', sans-serif", elegante: "Georgia, 'Times New Roman', serif", moderna: "'Trebuchet MS', 'Segoe UI', Roboto, sans-serif" };
  var FONTES = [["padrao", "Padrão do aparelho"], ["forte", "Forte (grossa, estreita)"], ["elegante", "Elegante (com serifa)"], ["moderna", "Moderna"]];
  var FAM = FAMILIAS.padrao, ESC = 1, AJ = "preencher", FOTOABS = 0, ULT = 0;
  // escreve o texto no maior tamanho que couber (até maxLinhas); devolve a altura usada
  function texto(cx, t, x, y, larg, op) {
    op = op || {};
    var ke = op.esc != null ? op.esc : ESC, tam = Math.round((op.tam || 80) * ke), min = Math.round((op.min || 30) * ke), max = op.linhas || 3, peso = op.peso || "800", alt = op.alt || 1.15, ls;
    for (; tam >= min; tam -= 2) { cx.font = peso + " " + tam + "px " + FAM; ls = quebrar(cx, t, larg); if (ls.length <= max) break; }
    ls = ls.slice(0, max);
    cx.textBaseline = "top"; cx.textAlign = op.centro ? "center" : "left"; cx.fillStyle = op.cor || "#fff";
    ls.forEach(function (l, i) { cx.fillText(l, op.centro ? x + larg / 2 : x, y + i * tam * alt); });
    cx.textAlign = "left";
    ULT = Math.max(ULT, y + ls.length * tam * alt);
    return ls.length * tam * alt;
  }
  function cobrir(cx, img, x, y, w, h, raio) {
    cx.save(); arred(cx, x, y, w, h, raio || 28); cx.clip();
    if (img) {
      var iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height, k = Math.max(w / iw, h / ih), sw = w / k, sh = h / k;
      if (AJ === "inteira" || (AJ === "auto" && (sw * sh) / (iw * ih) < 0.8)) {   // automático: se cortar tiraria muito da foto (logo, foto quadrada em caixa larga), mostra inteira   // mostra a foto inteira, sem cortar (sobra uma faixa escura nos lados ou em cima/embaixo)
        var ki = Math.min(w / iw, h / ih); cx.fillStyle = "rgba(0,0,0,.28)"; cx.fillRect(x, y, w, h);
        cx.drawImage(img, x + (w - iw * ki) / 2, y + (h - ih * ki) / 2, iw * ki, ih * ki);
      } else cx.drawImage(img, (iw - sw) / 2, (ih - sh) / 2, sw, sh, x, y, w, h);
    } else {
      cx.fillStyle = "rgba(255,255,255,.14)"; cx.fillRect(x, y, w, h);
      cx.fillStyle = "rgba(255,255,255,.55)"; cx.font = "700 40px " + FAM; cx.textAlign = "center"; cx.textBaseline = "middle";
      cx.fillText("📷 sua foto aqui", x + w / 2, y + h / 2); cx.textAlign = "left";
    }
    cx.restore();
  }
  function pilula(cx, t, x, y, fundo, cor, tam) {
    tam = tam || 40; cx.font = "900 " + tam + "px " + FAM; var w = cx.measureText(t).width + tam * 1.2, h = tam * 1.6;
    cx.fillStyle = fundo; arred(cx, x, y, w, h, h / 2); cx.fill();
    cx.fillStyle = cor; cx.textBaseline = "middle"; cx.fillText(t, x + tam * 0.6, y + h / 2 + 2);
    return w;
  }



  // cores sugeridas a partir do logo: [principal, destaque] em #rrggbb (ignora fundo branco/transparente e prefere cores vivas)
  function coresDoLogo(img) {
    try {
      var cv = document.createElement("canvas"), n = 64; cv.width = n; cv.height = n; var cx = cv.getContext("2d");
      cx.drawImage(img, 0, 0, n, n); var d = cx.getImageData(0, 0, n, n).data, b = {};
      for (var i = 0; i < d.length; i += 4) {
        if (d[i + 3] < 128) continue;
        var r = d[i], g = d[i + 1], bl = d[i + 2], mx = Math.max(r, g, bl), mn = Math.min(r, g, bl);
        if (mn > 225) continue;                      // quase branco: é o fundo
        var sat = mx ? (mx - mn) / mx : 0, k = (r >> 4) + "," + (g >> 4) + "," + (bl >> 4);
        b[k] = (b[k] || 0) + 1 + sat * 3;            // cores vivas pesam mais que cinzas
      }
      var lista = Object.keys(b).map(function (k) { var p = k.split(",").map(Number); return { r: p[0] * 16 + 8, g: p[1] * 16 + 8, b: p[2] * 16 + 8, w: b[k] }; }).sort(function (x, y) { return y.w - x.w; });
      if (!lista.length) return null;
      function hex(c) { return "#" + [c.r, c.g, c.b].map(function (v) { return ("0" + Math.min(255, v).toString(16)).slice(-2); }).join(""); }
      var a = lista[0], o = lista.filter(function (c) { return Math.abs(c.r - a.r) + Math.abs(c.g - a.g) + Math.abs(c.b - a.b) > 140; })[0];
      return [hex(a), o ? hex(o) : null];
    } catch (e) { return null; }   // imagem de outro domínio sem permissão, etc.
  }


  // ---------- datas comemorativas e ideia do dia ----------
  function pascoa(ano) {   // algoritmo de Meeus/Jones/Butcher (calendário gregoriano)
    var a = ano % 19, b = Math.floor(ano / 100), c = ano % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3),
      h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451),
      mes = Math.floor((h + l - 7 * m + 114) / 31), dia = ((h + l - 7 * m + 114) % 31) + 1;
    return new Date(ano, mes - 1, dia);
  }
  function enesimoDia(ano, mes, diaSemana, n) {   // n-ésimo (1..) dia da semana (0=dom) do mês (mes 0..11)
    var d = new Date(ano, mes, 1), add = (diaSemana - d.getDay() + 7) % 7; return new Date(ano, mes, 1 + add + (n - 1) * 7);
  }
  // [nome, ícone, função(ano)→Date, selo, título, texto, chamada]
  var DATAS = [
    ["Ano Novo", "🎆", function (y) { return new Date(y, 0, 1); }, "FELIZ ANO NOVO", "Que o novo ano seja de conquistas!", "Obrigado por estar com a gente. Vamos juntos em mais um ano.", "Conte com a gente em {ano}"],
    ["Carnaval", "🎭", function (y) { var p = pascoa(y); return new Date(y, p.getMonth(), p.getDate() - 47); }, "CARNAVAL", "Aproveite o Carnaval com segurança!", "Confira nosso horário especial de funcionamento no feriado.", "Bom feriado para você!"],
    ["Dia da Mulher", "💐", function (y) { return new Date(y, 2, 8); }, "DIA DA MULHER", "Parabéns a todas as mulheres!", "Hoje e sempre, nossa homenagem a quem faz a diferença.", "Feliz Dia da Mulher!"],
    ["Dia do Consumidor", "🛍️", function (y) { return new Date(y, 2, 15); }, "DIA DO CONSUMIDOR", "Dia do Consumidor: condições especiais", "Aproveite as ofertas que preparamos para você.", "Fale com a gente"],
    ["Páscoa", "🐰", pascoa, "PÁSCOA", "Uma Páscoa de paz e renovação", "Desejamos a você e à sua família uma Feliz Páscoa.", "Feliz Páscoa!"],
    ["Dia do Trabalhador", "🛠️", function (y) { return new Date(y, 4, 1); }, "DIA DO TRABALHADOR", "Feliz Dia do Trabalhador!", "Nossa homenagem a quem faz o Brasil acontecer todos os dias.", "Bom feriado!"],
    ["Dia das Mães", "🌹", function (y) { return enesimoDia(y, 4, 0, 2); }, "DIA DAS MÃES", "Presente para quem você mais ama", "Condições especiais para o Dia das Mães. Venha conferir!", "Fale com a gente"],
    ["Dia dos Namorados", "❤️", function (y) { return new Date(y, 5, 12); }, "DIA DOS NAMORADOS", "Surpreenda quem você ama", "Ofertas especiais para o Dia dos Namorados.", "Aproveite!"],
    ["Dia dos Pais", "👔", function (y) { return enesimoDia(y, 7, 0, 2); }, "DIA DOS PAIS", "Presente para o seu herói", "Condições especiais para o Dia dos Pais. Venha conferir!", "Fale com a gente"],
    ["Dia do Cliente", "🤝", function (y) { return new Date(y, 8, 15); }, "DIA DO CLIENTE", "Obrigado por confiar em nós!", "Hoje o dia é seu: agradecemos a sua preferência.", "Você é muito importante para nós"],
    ["Dia das Crianças", "🧸", function (y) { return new Date(y, 9, 12); }, "DIA DAS CRIANÇAS", "Feliz Dia das Crianças!", "Ofertas especiais para alegrar o dia da criançada.", "Venha conferir!"],
    ["Black Friday", "🔥", function (y) { return enesimoDia(y, 10, 5, 4); }, "BLACK FRIDAY", "Black Friday: ofertas imperdíveis", "Descontos especiais só por tempo limitado.", "Garanta já o seu!"],
    ["Dia da Beleza", "💅", function (y) { return new Date(y, 0, 19); }, "DIA DA BELEZA", "Hoje é o dia de quem cuida da sua beleza", "Parabéns aos profissionais da beleza! Agende o seu horário.", "Agende pelo WhatsApp"],
    ["Volta às aulas", "🎒", function (y) { return enesimoDia(y, 1, 1, 1); }, "VOLTA ÀS AULAS", "Volta às aulas com o pé direito", "Condições especiais para começar o ano com tudo.", "Venha conferir!"],
    ["Festa Junina", "🎉", function (y) { return new Date(y, 5, 24); }, "FESTA JUNINA", "Arraiá de ofertas!", "Venha curtir o clima de festa junina com condições especiais.", "Vem pro arraiá!"],
    ["Dia da Pizza", "🍕", function (y) { return new Date(y, 6, 10); }, "DIA DA PIZZA", "Hoje é Dia da Pizza!", "Venha comemorar com a gente. Peça já a sua!", "Peça pelo WhatsApp"],
    ["Dia do Amigo", "🫶", function (y) { return new Date(y, 6, 20); }, "DIA DO AMIGO", "Amigo é presente na vida da gente", "Traga um amigo e comemore com a gente.", "Feliz Dia do Amigo!"],
    ["Dia dos Avós", "👵", function (y) { return new Date(y, 6, 26); }, "DIA DOS AVÓS", "Avós: amor que a gente leva para sempre", "Nossa homenagem a quem enche a vida de carinho.", "Feliz Dia dos Avós!"],
    ["Dia do Eletricista", "⚡", function (y) { return new Date(y, 9, 17); }, "DIA DO ELETRICISTA", "Feliz Dia do Eletricista!", "Segurança e qualidade em cada instalação.", "Peça seu orçamento"],
    ["Dia do Pintor", "🎨", function (y) { return new Date(y, 9, 18); }, "DIA DO PINTOR", "Feliz Dia do Pintor!", "Dando cor e vida a cada ambiente.", "Peça seu orçamento"],
    ["Natal", "🎄", function (y) { return new Date(y, 11, 25); }, "FELIZ NATAL", "Um Natal cheio de paz e alegria", "Agradecemos a confiança e desejamos boas festas a você e à sua família.", "Boas festas!"]
  ];
  // datas nos próximos "dias" dias (a partir de hoje, inclusive), da mais próxima para a mais distante
  function datasProximas(hoje, dias) {
    hoje = hoje || new Date(); var ini = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate()), fim = ini.getTime() + (dias || 21) * 864e5, out = [];
    DATAS.forEach(function (d) {
      [ini.getFullYear(), ini.getFullYear() + 1].forEach(function (y) {
        var dt = d[2](y), t = dt.getTime();
        if (t >= ini.getTime() && t <= fim) out.push({ nome: d[0], ic: d[1], data: dt, em: Math.round((t - ini.getTime()) / 864e5), selo: d[3], titulo: d[4], texto: d[5], detalhe: d[6].replace("{ano}", y) });
      });
    });
    return out.sort(function (a, b) { return a.data - b.data; });
  }
  // ideia de post para o dia da semana (0=dom): modelo + texto sugerido
  var IDEIAS_DIA = [
    ["Domingo", "frase", "Uma frase para começar a semana bem"],
    ["Segunda", "aviso", "Horário de funcionamento da semana"],
    ["Terça", "divulgar", "Apresente um serviço ou produto"],
    ["Quarta", "servico", "Mostre tudo o que você oferece"],
    ["Quinta", "antes_depois", "Mostre um resultado: antes e depois"],
    ["Sexta", "promocao", "Promoção de fim de semana"],
    ["Sábado", "novidade", "Uma novidade para o fim de semana"]
  ];
  // data de fim da promoção ("dd/mm/aaaa", "dd/mm/aa" ou "dd/mm" = ano atual): { dias (a partir de hoje; 0 = hoje), passou, texto } ou null se não for uma data válida
  function lerTermina(txt, hoje) {
    var m = String(txt || "").trim().match(/^(\d{1,2})[\/.\-](\d{1,2})(?:[\/.\-](\d{2}|\d{4}))?$/); if (!m) return null;
    var h = hoje || new Date(), d = +m[1], mo = +m[2] - 1, y = m[3] ? (m[3].length === 2 ? 2000 + +m[3] : +m[3]) : h.getFullYear();
    var fim = new Date(y, mo, d); if (fim.getFullYear() !== y || fim.getMonth() !== mo || fim.getDate() !== d) return null;
    var h0 = new Date(h.getFullYear(), h.getMonth(), h.getDate()), dias = Math.round((fim - h0) / 864e5);
    return { dias: dias, passou: dias < 0, texto: ("0" + d).slice(-2) + "/" + ("0" + (mo + 1)).slice(-2) + "/" + y };
  }
  function ideiaDoDia(hoje) { var i = IDEIAS_DIA[(hoje || new Date()).getDay()]; return { dia: i[0], modelo: i[1], texto: i[2] }; }

  // ---------- faixa "Feito com Anuncia Aí": endereço, QR e link de indicação ----------
  var qrCarregando = null, qrCache = {};
  function garantirQr() {
    if (window.qrcode) return Promise.resolve(window.qrcode);
    if (!qrCarregando) qrCarregando = new Promise(function (ok, falha) {
      var sc = document.createElement("script"); sc.src = "https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.js";
      sc.onload = function () { window.qrcode ? ok(window.qrcode) : falha(new Error("QR indisponível.")); };
      sc.onerror = function () { qrCarregando = null; sc.remove(); falha(new Error("Sem internet para gerar o QR Code.")); };
      document.head.appendChild(sc);
    });
    return qrCarregando;
  }
  function qrMatriz(url) {
    if (qrCache[url]) return qrCache[url];
    if (!window.qrcode) return null;
    var q = window.qrcode(0, "M"); q.addData(url); q.make();
    var n = q.getModuleCount(), m = [];
    for (var r = 0; r < n; r++) { m.push([]); for (var c = 0; c < n; c++) m[r].push(q.isDark(r, c)); }
    return (qrCache[url] = m);
  }
  // url: o link do Anuncia Aí (com o código de indicação da empresa, se houver); curto: o que aparece escrito na imagem
  function marcaLink(codigo) {
    var base = location.origin + location.pathname.replace(/[^/]*$/, "");
    return { url: base + "index.html" + (codigo ? "?ind=" + encodeURIComponent(codigo) : ""), curto: base.replace(/^https?:\/\//, "").replace(/\/$/, "") };
  }

  // a faixa "Feito com Anuncia Aí" só entra se a empresa ligar a caixa em Minha marca (padrão: desligada, para todos, inclusive no teste grátis)
  function semFaixa(e) { e = e || {}; return e.mostrar_faixa !== true; }
  // dados: { modelo, formato, campos, fotos: [img], empresa, logo: img, codigo: código de indicação da empresa }
  function desenhar(cv, d) {
    var f = FORMATOS[d.formato] || FORMATOS.post, W = f[0], H = f[1], e = d.empresa || {}, c = d.campos || {}, M = MODELOS[d.modelo] || MODELOS.promocao;
    cv.width = W; cv.height = H;
    var cx = cv.getContext("2d"), cor1 = e.cor1 || "#7c3aed", cor2 = e.cor2 || "#f59e0b";
    var es = d.estilo || {}; cor1 = es.cor1 || cor1; cor2 = es.cor2 || cor2;
    var claro = luz(cor1) > 0.62, txt = claro ? "#1d1830" : "#ffffff", txt2 = claro ? "rgba(29,24,48,.75)" : "rgba(255,255,255,.85)";
    if (es.txt) { txt = es.txt; txt2 = es.txt; }
    var g = cx.createLinearGradient(0, 0, W, H); g.addColorStop(0, cor1); g.addColorStop(1, escurecer(cor1, claro ? 0.86 : 0.62));
    var semFoto = ["promocao", "divulgar", "novidade"].indexOf(d.modelo) >= 0 && !(d.fotos && d.fotos[0]), TT = semFoto ? 1.5 : 1, DESL = 0;
    var story = d.formato === "story", compact = d.formato === "quadrado", P = compact ? 48 : 64, y, PL = compact ? 84 : 100;
    var semFx = semFaixa(e), rod = semFx ? (story ? 288 : 162) : (story ? 412 : 284), fimArea = H - rod, larg = W - 2 * P;   // rodapé: contatos + faixa "Feito com Anuncia Aí" (o cliente pagante pode tirar a faixa)
    FAM = FAMILIAS[es.fonte] || FAMILIAS.padrao; var f0 = d.fotos && d.fotos[0], proporcao = f0 ? (f0.naturalWidth || f0.width) / (f0.naturalHeight || f0.height) : 2, quadradaOuAlta = proporcao < 1.3 && d.formato !== "story";   // foto quadrada/vertical num post largo: a caixa cresce sozinha (automático)
    var grande = (es.fotoTam === "grande" || (!es.fotoTam && quadradaOuAlta)) && ["promocao", "divulgar", "novidade"].indexOf(d.modelo) >= 0;
    ESC = (es.escala || 1) * (compact ? 0.86 : 1) * (grande ? 0.9 : 1); AJ = es.ajuste === "inteira" ? "inteira" : es.ajuste === "cortar" ? "preencher" : "auto"; FOTOABS = 0;
    // dh: quanto a foto deve encolher (2ª passada, quando o texto não coube no espaço)
    function corpo(dh) {
    ULT = 0;
    cx.fillStyle = g; cx.fillRect(0, 0, W, H);
    // detalhe decorativo
    cx.fillStyle = cor2; cx.globalAlpha = 0.18; cx.beginPath(); cx.arc(W - 60, 120, 260, 0, 7); cx.fill(); cx.beginPath(); cx.arc(40, H - 160, 200, 0, 7); cx.fill(); cx.globalAlpha = 1;
    enfeiteTema(cx, temaDaArte(c), W, H);
    y = P; if (story) y += 60;
    // cabeçalho: logo + nome
    var tl = compact ? 88 : 112;
    if (d.logo) {
      cx.save(); cx.beginPath(); cx.arc(P + tl / 2, y + tl / 2, tl / 2, 0, 7); cx.fillStyle = "#fff"; cx.fill(); cx.clip();
      var lw = d.logo.naturalWidth || d.logo.width, lh = d.logo.naturalHeight || d.logo.height, k = Math.min((tl - 14) / lw, (tl - 14) / lh);
      cx.drawImage(d.logo, P + (tl - lw * k) / 2, y + (tl - lh * k) / 2, lw * k, lh * k); cx.restore();
      texto(cx, e.nome || "", P + tl + 24, y + 20, W - 2 * P - tl - 24, { tam: 48, min: 30, linhas: 2, cor: txt, esc: Math.min(ESC, 1) });
    } else texto(cx, e.nome || "", P, y + 20, W - 2 * P, { tam: 56, min: 34, linhas: 2, cor: txt, esc: Math.min(ESC, 1) });
    y += tl + (compact ? 24 : 40) + DESL;

    if (d.modelo === "promocao") {
      if (c.selo !== "") { pilula(cx, c.selo || "PROMOÇÃO", P, y, cor2, luz(cor2) > 0.6 ? "#1d1830" : "#fff", 42); y += PL; }
      // sem preço, a foto ganha o espaço que ele ocuparia
      if (!semFoto) { var altFoto = fotoH(Math.round((fimArea - y) * (c.por ? 0.52 : 0.64)), dh);
        cobrir(cx, d.fotos && d.fotos[0], P, y, larg, altFoto); y += altFoto + 30; }
      y += texto(cx, c.titulo, P, y, larg, { tam: 70 * TT, min: 40, linhas: semFoto ? 3 : 2, cor: txt }) + 10;
      if (c.de) { cx.font = "700 " + Math.round(46 * ESC) + "px " + FAM; cx.fillStyle = txt2; var t1 = "De " + preco(c.de); cx.fillText(t1, P, y); var w1 = cx.measureText(t1).width;
        cx.fillRect(P, y + 26, w1, 5); y += 62; }
      if (ehValor(c.por)) { cx.font = "900 " + Math.round(110 * ESC) + "px " + FAM; cx.fillStyle = cor2; cx.textBaseline = "top"; cx.fillText((c.de ? "Por " : "") + preco(c.por), P, y, larg); ULT = Math.max(ULT, y + 110 * ESC); y += Math.round(130 * ESC); }
      else if (c.por) y += texto(cx, c.por, P, y, larg, { tam: 80, min: 40, linhas: 2, peso: "900", cor: cor2 }) + 20;
      if (c.detalhe) texto(cx, c.detalhe, P, y, larg, { tam: 44, min: 28, linhas: 2, peso: "700", cor: txt });
    } else if (d.modelo === "divulgar") {
      if (c.selo) { pilula(cx, c.selo, P, y, cor2, luz(cor2) > 0.6 ? "#1d1830" : "#fff", 42); y += PL; }
      // a foto ocupa o que sobra depois de reservar espaço para os textos (no story sobra mais)
      if (!semFoto) { var adv = fotoH(Math.round(Math.max((fimArea - y) * 0.5, fimArea - y - 520)), dh);
        cobrir(cx, d.fotos && d.fotos[0], P, y, larg, adv); y += adv + 30; }
      y += texto(cx, c.titulo, P, y, larg, { tam: 76 * TT, min: 40, linhas: semFoto ? 3 : 2, cor: txt }) + 10;
      if (c.texto) y += texto(cx, c.texto, P, y, larg, { tam: 44 * (semFoto ? 1.3 : 1), min: 28, linhas: semFoto ? 4 : 2, peso: "600", cor: txt2 }) + 20;
      if (c.detalhe) { var hd = 110; ULT = Math.max(ULT, y + hd); cx.fillStyle = cor2; arred(cx, P, y, larg, hd, 30); cx.fill();
        texto(cx, c.detalhe, P + 30, y + 24, larg - 60, { tam: 50, min: 30, linhas: 1, centro: true, cor: luz(cor2) > 0.6 ? "#1d1830" : "#fff" }); }
    } else if (d.modelo === "novidade") {
      pilula(cx, "NOVIDADE", P, y, cor2, luz(cor2) > 0.6 ? "#1d1830" : "#fff", 42); y += PL;
      if (!semFoto) { var af = fotoH(Math.round((fimArea - y) * 0.6), dh);
        cobrir(cx, d.fotos && d.fotos[0], P, y, larg, af); y += af + 34; }
      y += texto(cx, c.titulo, P, y, larg, { tam: 76 * TT, min: 40, linhas: semFoto ? 3 : 2, cor: txt }) + 12;
      texto(cx, c.texto, P, y, larg, { tam: 46 * (semFoto ? 1.3 : 1), min: 28, linhas: semFoto ? 4 : 3, peso: "600", cor: txt2 });
    } else if (d.modelo === "antes_depois") {
      y += texto(cx, c.titulo, P, y, larg, { tam: 70, min: 40, linhas: 2, cor: txt }) + 26;
      var gap = 18, area = fimArea - y - 10;
      if (story) {
        var ah = (area - gap) / 2;
        [0, 1].forEach(function (i) { cobrir(cx, d.fotos && d.fotos[i], P, y + i * (ah + gap), larg, ah); pilula(cx, i ? "DEPOIS" : "ANTES", P + 20, y + i * (ah + gap) + 20, i ? "#16a34a" : "rgba(0,0,0,.7)", "#fff", 34); });
      } else {
        var aw = (larg - gap) / 2;
        [0, 1].forEach(function (i) { cobrir(cx, d.fotos && d.fotos[i], P + i * (aw + gap), y, aw, area); pilula(cx, i ? "DEPOIS" : "ANTES", P + i * (aw + gap) + 18, y + 18, i ? "#16a34a" : "rgba(0,0,0,.7)", "#fff", 34); });
      }
    } else if (d.modelo === "servico") {
      y += texto(cx, c.titulo, P, y, larg, { tam: 84, min: 44, linhas: 2, cor: txt }) + 40;
      String(c.itens || "").split("\n").map(function (s) { return s.trim(); }).filter(Boolean).slice(0, 5).forEach(function (it) {
        cx.fillStyle = cor2; cx.beginPath(); cx.arc(P + 30, y + 34, 30, 0, 7); cx.fill();
        cx.fillStyle = luz(cor2) > 0.6 ? "#1d1830" : "#fff"; cx.font = "900 36px " + FAM; cx.textBaseline = "middle"; cx.textAlign = "center"; cx.fillText("✓", P + 30, y + 36); cx.textAlign = "left";
        texto(cx, it, P + 84, y + 6, larg - 84, { tam: 50, min: 30, linhas: 1, peso: "700", cor: txt }); y += 96;
      });
      if (c.detalhe) { y += 20; var hb = 120; cx.fillStyle = cor2; arred(cx, P, y, larg, hb, 30); cx.fill();
        texto(cx, c.detalhe, P + 30, y + 26, larg - 60, { tam: 52, min: 30, linhas: 1, centro: true, cor: luz(cor2) > 0.6 ? "#1d1830" : "#fff" }); }
    } else if (d.modelo === "aviso") {
      cx.font = "160px system-ui, Arial"; cx.textBaseline = "top"; cx.fillText("📢", P, y); y += 210;
      y += texto(cx, c.titulo, P, y, larg, { tam: 92, min: 48, linhas: 3, cor: txt }) + 30;
      texto(cx, c.texto, P, y, larg, { tam: 56, min: 30, linhas: 6, peso: "600", cor: txt2, alt: 1.3 });
    } else if (d.modelo === "frase") {
      cx.font = "900 260px Georgia, serif"; cx.fillStyle = cor2; cx.textBaseline = "top"; cx.fillText("“", P - 10, y - 40);
      var meio = y + (fimArea - y) / 2 - 160;
      var h = texto(cx, c.texto, P, meio, larg, { tam: 86, min: 40, linhas: 6, peso: "800", cor: txt, centro: true, alt: 1.25 });
      if (c.autor) texto(cx, "— " + c.autor, P, meio + h + 30, larg, { tam: 42, min: 28, linhas: 1, peso: "600", cor: txt2, centro: true });
    }
    }
    function fotoH(h, dh) { return FOTOABS || Math.max(110, Math.round(h) - dh); }
    corpo(0);
    if (semFoto) {   // sem foto: não desenha caixa vazia; o texto fica maior e centralizado na altura livre
      DESL = Math.max(0, Math.round((fimArea - 8 - ULT) * 0.5)); if (DESL) corpo(0);
    } else if (grande) {   // foto grande: mede o texto com a foto mínima e dá toda a sobra para a foto
      FOTOABS = 110; corpo(0); var sobra = fimArea - 8 - ULT; FOTOABS = 110 + Math.max(0, Math.round(sobra)); corpo(0); FOTOABS = 0;
    } else if (ULT > fimArea - 8) corpo(Math.round(ULT - (fimArea - 8)));   // não coube: a foto encolhe o que faltou
    ULT = 0;
    // faixa fixa "Feito com Anuncia Aí" (QR + endereço): faz parte da imagem, o app não tem como tirá-la
    var fh = 116, fy = story ? H - 264 : H - 138;
    var ry = semFx ? fy : fy - 22 - 110;
    cx.fillStyle = claro ? "rgba(255,255,255,.55)" : "rgba(0,0,0,.28)"; arred(cx, P - 16, ry, W - 2 * P + 32, 110, 30); cx.fill();
    // contatos com ícones desenhados (sem emoji do sistema): telefone, Instagram e cidade, centralizados no rodapé
    var itens = [];
    if (e.whatsapp) itens.push({ ic: "zap", t: e.whatsapp });
    if (e.instagram) itens.push({ ic: "ig", t: e.instagram.charAt(0) === "@" ? e.instagram : "@" + e.instagram });
    if (e.cidade) itens.push({ ic: "pin", t: e.cidade });
    if (!itens.length) texto(cx, e.nome || "", P + 10, ry + 30, W - 2 * P - 20, { tam: story ? 46 : 40, min: 24, linhas: 1, peso: "700", cor: txt, centro: true });
    else {
      var disp = W - 2 * P - 20, ft = story ? 46 : 40, GAP = 40, ESP = 12, total;
      for (; ft >= 22; ft -= 2) { cx.font = "700 " + ft + "px " + FAM; total = itens.reduce(function (s, it) { return s + ft + ESP + cx.measureText(it.t).width; }, 0) + GAP * (itens.length - 1); if (total <= disp) break; }
      var ix = P + 10 + Math.max(0, (disp - total) / 2), cy = ry + 55;
      itens.forEach(function (it) {
        iconeContato(cx, it.ic, ix, cy - ft / 2, ft, txt);
        cx.font = "700 " + ft + "px " + FAM; cx.fillStyle = txt; cx.textAlign = "left"; cx.textBaseline = "middle"; cx.fillText(it.t, ix + ft + ESP, cy + 2);
        ix += ft + ESP + cx.measureText(it.t).width + GAP;
      });
      cx.textBaseline = "alphabetic";
    }
    if (semFx) return cv;   // sem a faixa: só os contatos da empresa
    var mk = marcaLink(d.codigo), qm = qrMatriz(mk.url);
    cx.fillStyle = "rgba(255,255,255,.96)"; arred(cx, P - 16, fy, W - 2 * P + 32, fh, 22); cx.fill();
    var tx = P + 8;
    if (qm) { var qs = fh - 12, mm = Math.max(1, Math.floor(qs / (qm.length + 4))), qx = P - 4, qy = fy + 6, ox = qx + Math.floor((qs - mm * qm.length) / 2), oy = qy + Math.floor((qs - mm * qm.length) / 2); cx.fillStyle = "#fff"; cx.fillRect(qx, qy, qs, qs); cx.fillStyle = "#000";
      for (var r2 = 0; r2 < qm.length; r2++) for (var c2 = 0; c2 < qm.length; c2++) if (qm[r2][c2]) cx.fillRect(ox + c2 * mm, oy + r2 * mm, mm, mm);
      tx = qx + qs + 18; }
    cx.textAlign = "left"; cx.textBaseline = "alphabetic"; cx.fillStyle = "#4c1d95"; cx.font = "900 30px system-ui, Arial"; cx.fillText("Feito com Anuncia Aí", tx, fy + 32);
    cx.fillStyle = "#7c3aed"; cx.font = "600 22px system-ui, Arial"; cx.fillText("Crie a sua arte grátis: " + mk.curto, tx, fy + 60, W - 2 * P - (tx - P) + 8);
    return cv;
  }

  // ícones simples do rodapé (traço do Material Design, 24x24), na cor do texto
  var IC_TEL = "M6.62 10.79c1.44 2.83 3.76 5.14 6.59 6.59l2.2-2.2c.27-.27.67-.36 1.02-.24 1.12.37 2.33.57 3.57.57.55 0 1 .45 1 1V20c0 .55-.45 1-1 1-9.39 0-17-7.61-17-17 0-.55.45-1 1-1h3.5c.55 0 1 .45 1 1 0 1.25.2 2.45.57 3.57.11.35.03.74-.25 1.02l-2.2 2.2z";
  var IC_PIN = "M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z";
  var IC_ZAP = "M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z";
  function iconeContato(cx, tipo, x, y, s, cor) {
    cx.save(); cx.translate(x, y); cx.scale(s / 24, s / 24); cx.fillStyle = cor; cx.strokeStyle = cor;
    if (tipo === "ig") {
      cx.lineWidth = 2.2; arred(cx, 3, 3, 18, 18, 5.5); cx.stroke(); cx.beginPath(); cx.arc(12, 12, 4.2, 0, 7); cx.stroke(); cx.beginPath(); cx.arc(17.2, 6.8, 1.3, 0, 7); cx.fill();
    } else cx.fill(new Path2D(tipo === "zap" ? IC_ZAP : tipo === "tel" ? IC_TEL : IC_PIN));
    cx.restore();
  }

  // enfeites de data comemorativa: cada data tem a sua animação (formas desenhadas no aparelho, sem imagem externa)
  // dir: "cai" (de cima para baixo) ou "sobe"; formas e cores se alternam entre as peças
  var TEMAS = {
    natal:       { dir: "cai",  formas: ["floco", "floco", "estrela"],     cores: ["#ffffff", "#ffffff", "#fde68a"] },
    anonovo:     { dir: "sobe", formas: ["estrela", "confete", "estrela"], cores: ["#fde68a", "#ffffff", "#fbbf24"] },
    carnaval:    { dir: "cai",  formas: ["confete", "confete", "estrela"], cores: ["#f472b6", "#facc15", "#34d399", "#60a5fa"] },
    mulher:      { dir: "cai",  formas: ["flor", "coracao", "flor"],       cores: ["#f9a8d4", "#fbcfe8", "#f472b6"] },
    consumidor:  { dir: "cai",  formas: ["porcento", "estrela"],           cores: ["#fde68a", "#ffffff"] },
    pascoa:      { dir: "cai",  formas: ["ovo", "ovo", "flor"],            cores: ["#fca5a5", "#fde68a", "#a7f3d0", "#c4b5fd"] },
    trabalhador: { dir: "cai",  formas: ["engrenagem", "estrela"],         cores: ["#fde68a", "#ffffff"] },
    maes:        { dir: "sobe", formas: ["coracao", "flor", "coracao"],    cores: ["#fbcfe8", "#f9a8d4", "#ffffff"] },
    namorados:   { dir: "sobe", formas: ["coracao"],                       cores: ["#fecdd3", "#fb7185", "#ffffff"] },
    pais:        { dir: "cai",  formas: ["estrela", "estrela"],            cores: ["#93c5fd", "#fde68a", "#ffffff"] },
    cliente:     { dir: "sobe", formas: ["estrela", "coracao"],            cores: ["#fde68a", "#ffffff"] },
    criancas:    { dir: "sobe", formas: ["balao", "estrela", "balao"],     cores: ["#f87171", "#facc15", "#60a5fa", "#4ade80"] },
    blackfriday: { dir: "cai",  formas: ["porcento", "estrela"],           cores: ["#fbbf24", "#ffffff"] },
    beleza:      { dir: "sobe", formas: ["flor", "estrela", "coracao"],    cores: ["#fbcfe8", "#f9a8d4", "#ffffff"] },
    aulas:       { dir: "cai",  formas: ["estrela", "confete"],            cores: ["#93c5fd", "#fde68a", "#ffffff"] },
    junina:      { dir: "sobe", formas: ["confete", "estrela", "confete"], cores: ["#f97316", "#facc15", "#ef4444", "#22c55e"] },
    pizza:       { dir: "cai",  formas: ["confete", "estrela"],            cores: ["#ef4444", "#fbbf24", "#ffffff"] },
    amigo:       { dir: "sobe", formas: ["coracao", "estrela"],            cores: ["#fde68a", "#93c5fd", "#ffffff"] },
    avos:        { dir: "sobe", formas: ["coracao", "flor"],               cores: ["#fbcfe8", "#fde68a", "#ffffff"] },
    eletricista: { dir: "cai",  formas: ["estrela", "engrenagem"],         cores: ["#facc15", "#fde68a", "#ffffff"] },
    pintor:      { dir: "cai",  formas: ["confete", "confete", "estrela"], cores: ["#ef4444", "#facc15", "#3b82f6", "#22c55e"] }
  };
  var TEMA_REGEX = [["natal", /natal|boas festas/], ["anonovo", /ano novo|reveillon|feliz 20\d\d/], ["carnaval", /carnaval/], ["mulher", /dia da mulher|mulheres/], ["consumidor", /consumidor/],
    ["pascoa", /pascoa/], ["trabalhador", /trabalhador/], ["maes", /dia das maes/], ["namorados", /namorados/], ["pais", /dia dos pais/], ["cliente", /dia do cliente/], ["criancas", /crianca/], ["blackfriday", /black friday/],
    ["beleza", /dia da beleza/], ["aulas", /volta as aulas/], ["junina", /festa junina|festas juninas|sao joao/], ["pizza", /dia da pizza/], ["amigo", /dia do amigo/], ["avos", /dia dos avos/], ["eletricista", /dia do eletricista/], ["pintor", /dia do pintor/]];
  function temaDaArte(c) {
    c = c || {}; var nz = function (v) { return String(v || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase(); };
    var grupos = [nz(c.selo), nz([c.titulo, c.texto, c.detalhe].join(" "))];   // o selo manda; depois o resto do texto
    for (var g = 0; g < grupos.length; g++) for (var k = 0; k < TEMA_REGEX.length; k++) if (TEMA_REGEX[k][1].test(grupos[g])) return TEMA_REGEX[k][0];
    return "";
  }
  // desenha uma forma centrada em (x, y) com "raio" r
  function forma(cx, nome, x, y, r, rot, cor, al) {
    cx.save(); cx.translate(x, y); cx.rotate(rot || 0); cx.globalAlpha = al; cx.fillStyle = cor; cx.strokeStyle = cor; cx.lineCap = "round";
    if (nome === "floco") {
      cx.lineWidth = Math.max(1.5, r / 9);
      for (var i = 0; i < 6; i++) { cx.rotate(Math.PI / 3); cx.beginPath(); cx.moveTo(0, 0); cx.lineTo(0, -r); cx.moveTo(0, -r * 0.55); cx.lineTo(r * 0.25, -r * 0.8); cx.moveTo(0, -r * 0.55); cx.lineTo(-r * 0.25, -r * 0.8); cx.stroke(); }
    } else if (nome === "estrela") {
      cx.beginPath(); for (var j = 0; j < 8; j++) { var a = j * Math.PI / 4 - Math.PI / 2, rr = j % 2 ? r * 0.28 : r; cx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } cx.closePath(); cx.fill();
    } else if (nome === "coracao") {
      cx.beginPath(); cx.moveTo(0, r * 0.9); cx.bezierCurveTo(-r * 1.3, -r * 0.1, -r * 0.6, -r * 1.0, 0, -r * 0.35); cx.bezierCurveTo(r * 0.6, -r * 1.0, r * 1.3, -r * 0.1, 0, r * 0.9); cx.fill();
    } else if (nome === "flor") {
      for (var p = 0; p < 5; p++) { cx.beginPath(); cx.arc(Math.cos(p * 1.2566) * r * 0.5, Math.sin(p * 1.2566) * r * 0.5, r * 0.45, 0, 7); cx.fill(); }
      cx.globalAlpha = al; cx.fillStyle = "#fde68a"; cx.beginPath(); cx.arc(0, 0, r * 0.22, 0, 7); cx.fill();
    } else if (nome === "confete") {
      cx.fillRect(-r * 0.5, -r * 0.2, r, r * 0.4);
    } else if (nome === "ovo") {
      cx.beginPath(); cx.ellipse(0, 0, r * 0.65, r * 0.9, 0, 0, 7); cx.fill();
      cx.strokeStyle = "rgba(255,255,255,.75)"; cx.lineWidth = Math.max(2, r / 6); cx.beginPath(); cx.moveTo(-r * 0.62, -r * 0.1); cx.lineTo(-r * 0.3, r * 0.12); cx.lineTo(0, -r * 0.1); cx.lineTo(r * 0.3, r * 0.12); cx.lineTo(r * 0.62, -r * 0.1); cx.stroke();
    } else if (nome === "engrenagem") {
      cx.lineWidth = r * 0.32; cx.beginPath(); cx.arc(0, 0, r * 0.55, 0, 7); cx.stroke();
      for (var d = 0; d < 8; d++) { cx.beginPath(); cx.moveTo(Math.cos(d * Math.PI / 4) * r * 0.6, Math.sin(d * Math.PI / 4) * r * 0.6); cx.lineTo(Math.cos(d * Math.PI / 4) * r, Math.sin(d * Math.PI / 4) * r); cx.stroke(); }
    } else if (nome === "balao") {
      cx.beginPath(); cx.ellipse(0, -r * 0.1, r * 0.62, r * 0.78, 0, 0, 7); cx.fill();
      cx.beginPath(); cx.moveTo(0, r * 0.7); cx.lineTo(-r * 0.12, r * 0.88); cx.lineTo(r * 0.12, r * 0.88); cx.closePath(); cx.fill();
      cx.lineWidth = Math.max(1.5, r / 14); cx.beginPath(); cx.moveTo(0, r * 0.88); cx.quadraticCurveTo(r * 0.2, r * 1.3, -r * 0.1, r * 1.7); cx.stroke();
    } else if (nome === "porcento") {
      cx.font = "900 " + Math.round(r * 1.9) + "px Arial, Helvetica, sans-serif"; cx.textAlign = "center"; cx.textBaseline = "middle"; cx.fillText("%", 0, 0);
    }
    cx.restore(); cx.globalAlpha = 1;
  }
  // enfeite parado da arte (fica atrás do texto), no alto, onde costuma sobrar espaço
  function enfeiteTema(cx, tema, W, H) {
    var t = TEMAS[tema]; if (!t) return;
    for (var i = 0; i < 11; i++) {
      var x = (i * 173 + 90) % (W - 80) + 40, y = 165 + ((i * 97) % Math.round(H * 0.15)), r = 14 + (i * 7) % 22;
      forma(cx, t.formas[i % t.formas.length], x, y, r, i * 0.5, t.cores[(i * 3) % t.cores.length], 0.6);
    }
    forma(cx, t.formas[t.formas.length - 1], W - 150, 210, 34, 0, t.cores[t.cores.length - 1], 0.9);
  }

  function legenda(modelo, c, e, links) {
    e = e || {}; c = c || {}; links = links || {};
    var tags = tagsRamo(e.ramo) + (e.cidade ? " #" + String(e.cidade).normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^A-Za-z0-9]/g, "").toLowerCase() : "");
    var contato = [e.whatsapp ? "📲 WhatsApp: " + e.whatsapp : "", e.endereco ? "📍 " + e.endereco + (e.cidade ? " - " + e.cidade : "") : (e.cidade ? "📍 " + e.cidade : ""), e.horario ? "🕒 " + e.horario : "", e.site ? "🌐 " + e.site : ""].filter(Boolean).join("\n");
    var t;
    if (modelo === "promocao") t = (c.selo === "" ? "" : "🔥 " + String(c.selo || "PROMOÇÃO").toUpperCase() + ": ") + (c.titulo || "") + (c.por ? "\n" + (ehValor(c.por) ? (c.de ? "De " + preco(c.de) + " por " : "Por ") + preco(c.por) + "!" : (c.de ? "De " + preco(c.de) + " · " : "") + c.por) : "") + (c.detalhe ? "\n" + c.detalhe : "") + (function () { var tm = lerTermina(c.termina); return tm && !tm.passou ? "\n⏳ Válido até " + tm.texto : ""; })();
    else if (modelo === "divulgar") t = "📣 " + (c.titulo || "") + (c.texto ? "\n" + c.texto : "") + (c.selo ? "\n✅ " + c.selo : "") + (c.detalhe ? "\n👉 " + c.detalhe : "");
    else if (modelo === "novidade") t = "✨ " + (c.titulo || "Novidade!") + "\n" + (c.texto || "");
    else if (modelo === "antes_depois") t = "🔁 Antes e depois: " + (c.titulo || "") + "\nArraste para o lado e veja a diferença! 😍";
    else if (modelo === "servico") t = "🛠️ " + (c.titulo || "") + "\n" + String(c.itens || "").split("\n").filter(Boolean).map(function (x) { return "✅ " + x.trim(); }).join("\n") + (c.detalhe ? "\n\n" + c.detalhe : "");
    else if (modelo === "aviso") t = "📢 " + (c.titulo || "") + "\n" + (c.texto || "");
    else t = "💬 “" + (c.texto || "") + "”" + (c.autor ? " — " + c.autor : "");
    var ls = [links.cliente ? "🔗 " + (e.nome || "Saiba mais") + ": " + links.cliente : "", links.anuncia ? "✨ Feito com Anuncia Aí (crie a sua arte grátis): " + links.anuncia : ""].filter(Boolean).join("\n");
    return t + "\n\n" + (e.nome ? e.nome + "\n" : "") + ((e.ramo && e.cidade) ? "🔎 " + e.ramo + " em " + e.cidade + "\n" : "") + (contato ? contato + "\n" : "") + (ls ? "\n" + ls + "\n" : "") + "\n" + tags;
  }


  // ---------- arte pronta (feita fora do app): a imagem NÃO é alterada; só ganha a faixa "Feito com Anuncia Aí" embaixo ----------
  // im: imagem já carregada. Escala para no máximo 1080 de largura e 1920 de altura; a faixa fica abaixo (não cobre nada).
  function desenharPronta(cv, im, codigo, jaTemFaixa, tirarFaixa) {
    var k = Math.min(1, 1080 / im.width, 1920 / im.height), W = Math.round(im.width * k), H = Math.round(im.height * k);
    if (jaTemFaixa || tirarFaixa) {   // a imagem veio do próprio app (já tem a faixa) ou o cliente escolheu não usar a faixa: só a imagem
      cv.width = W; cv.height = H; var c0 = cv.getContext("2d"); c0.imageSmoothingQuality = "high"; c0.drawImage(im, 0, 0, W, H); return cv;
    }
    var bh = Math.max(130, Math.round(W * 0.14)), s = bh / 100;
    cv.width = W; cv.height = H + bh;
    var cx = cv.getContext("2d");
    cx.fillStyle = "#fff"; cx.fillRect(0, 0, W, H + bh);
    cx.imageSmoothingQuality = "high"; cx.drawImage(im, 0, 0, W, H);
    var mk = marcaLink(codigo), qm = qrMatriz(mk.url), tx = Math.round(18 * s), qs = bh - Math.round(12 * s);
    cx.fillStyle = "#f4f1fb"; cx.fillRect(0, H, W, bh);
    if (qm) { var mm = Math.max(1, Math.floor(qs / (qm.length + 4))), qx = Math.round(14 * s), qy = H + Math.round((bh - qs) / 2), ox = qx + Math.floor((qs - mm * qm.length) / 2), oy = qy + Math.floor((qs - mm * qm.length) / 2); cx.fillStyle = "#fff"; cx.fillRect(qx, qy, qs, qs); cx.fillStyle = "#000";
      for (var r = 0; r < qm.length; r++) for (var c2 = 0; c2 < qm.length; c2++) if (qm[r][c2]) cx.fillRect(ox + c2 * mm, oy + r * mm, mm, mm);
      tx = qx + qs + Math.round(18 * s); }
    cx.textAlign = "left"; cx.textBaseline = "alphabetic";
    cx.fillStyle = "#4c1d95"; cx.font = "900 " + Math.round(30 * s * 0.9) + "px system-ui, Arial"; cx.fillText("Feito com Anuncia Aí", tx, H + Math.round(bh * 0.44), W - tx - 10);
    cx.fillStyle = "#7c3aed"; cx.font = "600 " + Math.round(22 * s * 0.9) + "px system-ui, Arial"; cx.fillText("Crie a sua arte grátis: " + mk.curto, tx, H + Math.round(bh * 0.76), W - tx - 10);
    return cv;
  }
  // legenda de uma arte pronta: o texto que a pessoa escreveu + contatos + links (cliente e Anuncia Aí) + hashtags do ramo
  function legendaPronta(texto, e, links) {
    e = e || {}; links = links || {};
    var tags = tagsRamo(e.ramo) + (e.cidade ? " #" + String(e.cidade).normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^A-Za-z0-9]/g, "").toLowerCase() : "");
    var contato = [e.whatsapp ? "📲 WhatsApp: " + e.whatsapp : "", e.instagram ? "📷 " + (e.instagram.charAt(0) === "@" ? e.instagram : "@" + e.instagram) : "", e.cidade ? "📍 " + e.cidade : ""].filter(Boolean).join("\n");
    var ls = [links.cliente ? "🔗 " + (e.nome || "Saiba mais") + ": " + links.cliente : "", links.anuncia ? "✨ Feito com Anuncia Aí (crie a sua arte grátis): " + links.anuncia : ""].filter(Boolean).join("\n");
    return (String(texto || "").trim() ? String(texto).trim() + "\n\n" : "") + (e.nome ? e.nome + "\n" : "") + (contato ? contato + "\n" : "") + (ls ? "\n" + ls + "\n" : "") + "\n" + tags;
  }

  // ---------- legenda ajustada para cada rede (o texto base é o da legenda; nada é inventado) ----------
  var REDES_LEG = [["instagram", "Instagram"], ["tiktok", "TikTok"], ["kwai", "Kwai"], ["x", "X"], ["facebook", "Facebook / WhatsApp"]];
  // tamanho como o X conta: link = 23; emoji e letras fora do alfabeto latino = 2; o resto = 1
  function contaX(t) {
    var s = String(t || "").replace(/https?:\/\/\S+/g, "\u0001".repeat(23)), n = 0;
    Array.from(s).forEach(function (ch) { var p = ch.codePointAt(0); n += (p <= 0x10FF || (p >= 0x2000 && p <= 0x200D) || (p >= 0x2010 && p <= 0x201F) || (p >= 0x2032 && p <= 0x2037)) ? 1 : 2; });
    return n;
  }
  function legendaRede(rede, texto) {
    texto = String(texto || "").replace(/\r/g, "");
    if (rede === "facebook" || !rede) return texto;
    var tags = [], corpo = [], temLink = false, zap = "", linkCliente = "";
    texto.split("\n").forEach(function (l) {
      if (/^\s*(#\S+\s*)+$/.test(l)) { l.trim().split(/\s+/).forEach(function (h) { if (tags.indexOf(h) < 0) tags.push(h); }); return; }
      if (/https?:\/\//i.test(l)) { temLink = true; if (!linkCliente && /^🔗/.test(l.trim())) linkCliente = (l.match(/https?:\/\/\S+/) || [""])[0]; return; }
      if (/whatsapp/i.test(l) && !zap) zap = l.trim();
      corpo.push(l);
    });
    var base = corpo.join("\n").replace(/\n{3,}/g, "\n\n").trim();
    var extra = { tiktok: ["#fyp", "#paravoce"], kwai: ["#kwai"] }[rede] || [];
    if (rede === "x") {
      var cab = base.split(/\n\s*\n/)[0].split("\n").map(function (x) { return x.trim(); }).filter(Boolean);
      var fim = [zap && cab.indexOf(zap) < 0 ? zap : "", linkCliente, tags.slice(0, 2).join(" ")].filter(Boolean).join("\n");
      var cabT = cab.join("\n");
      var monta = function (c) { return c + (fim ? "\n\n" + fim : ""); };
      var t = monta(cabT);
      while (contaX(t) > 275 && fim) { if (/\n/.test(fim)) fim = fim.split("\n").slice(0, -1).join("\n"); else fim = ""; t = monta(cabT); }
      var ps = cabT.split(" ");
      while (contaX(t) > 275 && ps.length > 1) { ps.pop(); cabT = ps.join(" ").replace(/[\s,;:\-–]+$/, "") + "…"; t = monta(cabT); ps[ps.length - 1] = ps[ps.length - 1].replace(/…$/, ""); }
      return t;
    }
    var partes = [base];
    if (temLink && rede === "instagram") partes.push("🔗 Link na bio");
    if (temLink && (rede === "tiktok" || rede === "kwai")) partes.push("🔗 Link no perfil");
    var ht = tags.slice(0, rede === "instagram" ? 10 : 8); extra.forEach(function (h) { if (ht.indexOf(h) < 0) ht.push(h); });
    if (ht.length) partes.push(ht.join(" "));
    var r = partes.filter(Boolean).join("\n\n");
    return r.length > 2000 ? r.slice(0, 1990).replace(/\s+\S*$/, "") + "…" : r;
  }

  window.AN_ARTES = { lerTermina: lerTermina, temaDaArte: temaDaArte, TEMAS: TEMAS, forma: forma, semFaixa: semFaixa, FORMATOS: FORMATOS, RAMOS: RAMOS, MODELOS: MODELOS, TEMAS_FRASE: TEMAS_FRASE, fraseDoDia: fraseDoDia, frasesDoTema: frasesDoTema, exemploRamo: exemploRamo, grupoRamo: grupoRamo, coresDoLogo: coresDoLogo, datasProximas: datasProximas, ideiaDoDia: ideiaDoDia, DATAS_NOMES: DATAS.map(function (d) { return d[0]; }), desenhar: desenhar, legenda: legenda, marcaLink: marcaLink, garantirQr: garantirQr, desenharPronta: desenharPronta, legendaPronta: legendaPronta, legendaRede: legendaRede, contaX: contaX, FONTES: FONTES, REDES_LEG: REDES_LEG };
})();
