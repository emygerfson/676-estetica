/* =====================================================================
   CONFIG — TUDO DO CLIENTE FICA AQUI (reutilizável p/ outro cliente)
   Para adaptar a outro negócio de serviços com agendamento, troque
   somente este bloco: marca, loja, serviços, disponibilidade inicial,
   agendamentos de exemplo e a mensagem de lembrete.
   O motor do painel (abaixo) continua o mesmo.
   ===================================================================== */
var CONFIG = {
  /* --- Marca --- */
  marca: {
    nome: "676 Estética Automotiva",
    monograma: "676",              /* logo provisória; trocar pela oficial */
    cidade: "Alumínio · SP",
    corPrincipal: "#17b6d4"        /* cor de proposta visual, a confirmar */
  },
  /* --- Loja --- */
  loja: {
    instagram: "@676esteticaautomotivaa",
    whatsapp: "",                  /* a confirmar com o cliente */
    endereco: ""                   /* a confirmar com o cliente */
  },
  /* --- Acesso do administrador (demonstração) --- */
  acesso: { pinDemo: "1234" },     /* na versão real: login da loja */

  /* --- Serviços e duração estimada (minutos) — valores de exemplo --- */
  servicos: [
    { id: "lavagem-simples",  nome: "Lavagem simples",          duracao: 60 },
    { id: "lavagem-completa", nome: "Lavagem completa do carro", duracao: 120 },
    { id: "polimento",        nome: "Polimento",                duracao: 240 },
    { id: "cristalizacao",    nome: "Cristalização",            duracao: 180 },
    { id: "vitrificacao",     nome: "Vitrificação",             duracao: 240 },
    { id: "insulfilm",        nome: "Insulfilm",                duracao: 180 },
    { id: "higienizacao",     nome: "Higienização interna",     duracao: 180 }
  ],

  /* --- DISPONIBILIDADE POR DATA (o que o administrador deixa aberto) ---
     data no formato "AAAA-MM-DD"; inicio/fim em "HH:MM".
     servicos: ["todos"] ou lista de ids (ex.: à noite só lavagem).
     Na versão real isto fica no servidor e sincroniza em tempo real
     com a página de agendamento do cliente. */
  disponibilidade: [
    { data: "2026-12-23", inicio: "18:00", fim: "21:00", vagas: 2, servicos: ["lavagem-simples","lavagem-completa","higienizacao"] },
    { data: "2026-12-24", inicio: "14:00", fim: "18:00", vagas: 2, servicos: ["todos"] },
    { data: "2026-12-26", inicio: "14:00", fim: "20:00", vagas: 3, servicos: ["todos"] },
    { data: "2026-12-27", inicio: "08:00", fim: "15:00", vagas: 3, servicos: ["todos"] },
    { data: "2026-12-28", inicio: "18:00", fim: "21:00", vagas: 2, servicos: ["lavagem-simples","lavagem-completa","higienizacao"] },
    { data: "2026-12-29", inicio: "18:00", fim: "21:00", vagas: 2, servicos: ["lavagem-simples","lavagem-completa","higienizacao"] },
    { data: "2027-01-02", inicio: "08:00", fim: "12:00", vagas: 2, servicos: ["todos"] },
    { data: "2027-01-02", inicio: "13:00", fim: "17:00", vagas: 2, servicos: ["todos"] },
    { data: "2027-01-03", inicio: "08:00", fim: "12:00", vagas: 2, servicos: ["lavagem-simples","lavagem-completa","polimento"] },
    { data: "2027-01-05", inicio: "18:00", fim: "21:00", vagas: 2, servicos: ["lavagem-simples","lavagem-completa","higienizacao"] },
    { data: "2027-01-09", inicio: "08:00", fim: "12:00", vagas: 2, servicos: ["todos"] },
    { data: "2027-01-09", inicio: "13:00", fim: "17:00", vagas: 2, servicos: ["todos"] }
  ],
  /* Dias sem atendimento (folga) de exemplo */
  folgasIniciais: [
    { data: "2026-12-25", motivo: "Natal (exemplo)" },
    { data: "2027-01-01", motivo: "Ano Novo (exemplo)" }
  ],

  /* --- AGENDAMENTOS DE EXEMPLO (viram blocos de nota embaixo) ---
     Na versão real, chegam da página do cliente via servidor. */
  agendamentosExemplo: [
    { data: "2026-12-23", hora: "18:30", cliente: "Fernanda Lima",   whatsapp: "(15) 90000-1004", veiculo: "Fiat Argo · Vermelho",     placa: "",        servico: "higienizacao",      status: "solicitado", obs: "Derrubou café no banco do passageiro." },
    { data: "2026-12-24", hora: "14:00", cliente: "Diego Santos",    whatsapp: "(15) 90000-1005", veiculo: "Chevrolet Onix · Cinza",   placa: "NOP2Q34", servico: "lavagem-simples",   status: "confirmado", obs: "" },
    { data: "2026-12-26", hora: "14:00", cliente: "Emygerfson Pontes", whatsapp: "(15) 90000-0001", veiculo: "",                       placa: "",        servico: "lavagem-completa",  status: "solicitado", obs: "" },
    { data: "2026-12-26", hora: "15:30", cliente: "Carlos Mendes",   whatsapp: "(15) 90000-1001", veiculo: "VW Gol 1.0 · Prata",       placa: "ABC1D23", servico: "lavagem-simples",   status: "confirmado", obs: "" },
    { data: "2026-12-26", hora: "17:00", cliente: "Juliana Prado",   whatsapp: "(15) 90000-1002", veiculo: "Hyundai HB20 · Branco",    placa: "EFG4H56", servico: "insulfilm",         status: "solicitado", obs: "Insulfilm G20 nas laterais e traseiro." },
    { data: "2026-12-27", hora: "08:00", cliente: "Mariana Costa",   whatsapp: "(15) 90000-1006", veiculo: "Jeep Renegade · Branco",   placa: "RST5U67", servico: "polimento",         status: "confirmado", obs: "Vai viajar no fim de semana." },
    { data: "2026-12-27", hora: "10:00", cliente: "Paulo Ferreira",  whatsapp: "(15) 90000-1007", veiculo: "Honda Civic · Preto",      placa: "VWX8Y90", servico: "lavagem-completa",  status: "solicitado", obs: "" },
    { data: "2026-12-28", hora: "18:00", cliente: "Aline Rocha",     whatsapp: "(15) 90000-1008", veiculo: "Renault Kwid · Azul",      placa: "",        servico: "lavagem-completa",  status: "solicitado", obs: "Primeira vez na loja; veio pelo Instagram." },
    { data: "2027-01-02", hora: "09:00", cliente: "Camila Duarte",   whatsapp: "(15) 90000-1010", veiculo: "VW T-Cross · Cinza",       placa: "DEF6G78", servico: "vitrificacao",      status: "confirmado", obs: "Carro zero; vitrificação completa." }
  ],

  /* --- MENSAGEM DE LEMBRETE (botão "Chamar no WhatsApp" do bloco) ---
     {nome} = primeiro nome · {servico} · {quando} = hoje/amanhã/em DD/MM
     {hora} = horário agendado · {loja} = nome da loja */
  mensagemLembrete: "Olá, {nome}! Passando para confirmar seu horário de {servico} {quando} às {hora} na {loja}. Posso te esperar na oficina?"
};

/* Status internos, na ordem do fluxo */
var STATUS = [
  { id: "solicitado", rotulo: "Solicitado",       proximo: "confirmado", acao: "✓ Confirmar" },
  { id: "confirmado", rotulo: "Confirmado",       proximo: "em-servico", acao: "🚗 Em serviço" },
  { id: "em-servico", rotulo: "Em serviço",       proximo: "pronto",     acao: "✨ Pronto" },
  { id: "pronto",     rotulo: "Pronto p/ retirar",proximo: "entregue",   acao: "🔑 Entregue" },
  { id: "entregue",   rotulo: "Entregue",         proximo: null,         acao: null },
  { id: "cancelado",  rotulo: "Cancelado",        proximo: null,         acao: null }
];

/* Pool para o botão "Simular nova solicitação" */
var SIMULACOES = [
  { cliente: "Lucas Almeida",  whatsapp: "(15) 90000-2001", veiculo: "VW Polo · Branco",          placa: "LMN4O56", servico: "lavagem-completa", obs: "Viu o antes/depois no Instagram." },
  { cliente: "Patrícia Gomes", whatsapp: "(15) 90000-2002", veiculo: "Chevrolet Tracker · Preto", placa: "",        servico: "higienizacao",     obs: "Pelos de cachorro no banco traseiro." },
  { cliente: "Rafael Souza",   whatsapp: "(15) 90000-2003", veiculo: "Toyota Hilux · Prata",      placa: "PQR7S89", servico: "cristalizacao",    obs: "" },
  { cliente: "Beatriz Nunes",  whatsapp: "(15) 90000-2004", veiculo: "Hyundai Creta · Cinza",     placa: "TUV1W23", servico: "lavagem-simples",  obs: "Precisa do carro até o fim da tarde." }
];
var simIdx = 0;

/* ---------------- Estado (demonstração, em memória) ---------------- */
var API_PIN = "";
var periodoSeq = 0;
var periodos = CONFIG.disponibilidade.map(function(p){
  periodoSeq++;
  return { id: periodoSeq, data: p.data, inicio: p.inicio, fim: p.fim, vagas: p.vagas,
           servicos: p.servicos.slice(), exemplo: true };
});
var folgas = {};
CONFIG.folgasIniciais.forEach(function(f){ folgas[f.data] = f.motivo; });
var agSeq = 0;
var agendamentos = CONFIG.agendamentosExemplo.map(function(a){
  agSeq++;
  return { id: agSeq, data: a.data, hora: a.hora, cliente: a.cliente, whatsapp: a.whatsapp,
           veiculo: a.veiculo, placa: a.placa, servico: a.servico, status: a.status, obs: a.obs || "", exemplo: true };
});

var hoje = new Date(); hoje.setHours(0,0,0,0);
var viewAno = hoje.getFullYear(), viewMes = hoje.getMonth(); /* mês exibido no calendário */
var diaSelecionado = isoDe(hoje);
var filtroDia = null;         /* null = todos os agendamentos */
var editorData = null;        /* data aberta no editor */
var editandoPeriodoId = null;
var pfServicosSel = ["todos"];

async function apiRequest(path, options){
  options = options || {};
  var headers = Object.assign({}, options.headers || {}, {
    "Content-Type": "application/json",
    "x-admin-pin": API_PIN
  });
  var response = await fetch(path, Object.assign({}, options, { headers: headers }));
  var data = {};
  try { data = await response.json(); } catch (e) {}
  if (!response.ok) throw new Error(data.error || "Não foi possível acessar o servidor.");
  return data;
}

async function carregarEstadoAdmin(){
  var data = await apiRequest("/api/admin/state");
  periodos = data.periodos.map(function(p){
    return {
      id: p.id, data: p.date, inicio: p.start, fim: p.end,
      vagas: p.slots, servicos: p.services, exemplo: false
    };
  });
  folgas = data.folgas || {};
  agendamentos = data.agendamentos.map(function(a){
    return {
      id: a.id, data: a.date, hora: a.time, cliente: a.client,
      whatsapp: a.whatsapp, veiculo: a.vehicle, placa: a.plate,
      servico: a.service, status: a.status, obs: a.observations || "",
      exemplo: false
    };
  });
}

var $ = function(id){ return document.getElementById(id); };
function esc(s){ return String(s||"").replace(/[&<>"']/g, function(c){ return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]; }); }
function servicoDe(id){ for (var i=0;i<CONFIG.servicos.length;i++) if (CONFIG.servicos[i].id===id) return CONFIG.servicos[i]; return {nome:id,duracao:60}; }
function statusDe(id){ for (var i=0;i<STATUS.length;i++) if (STATUS[i].id===id) return STATUS[i]; return STATUS[0]; }
function pad(n){ return String(n).padStart(2,"0"); }
function isoDe(d){ return d.getFullYear()+"-"+pad(d.getMonth()+1)+"-"+pad(d.getDate()); }
function dataDe(iso){ var p = iso.split("-"); return new Date(+p[0], +p[1]-1, +p[2]); }
var MESES = ["Janeiro","Fevereiro","Março","Abril","Maio","Junho","Julho","Agosto","Setembro","Outubro","Novembro","Dezembro"];
var DIAS_SEMANA = ["Domingo","Segunda-feira","Terça-feira","Quarta-feira","Quinta-feira","Sexta-feira","Sábado"];
function fmtDataCurta(iso){ var d = dataDe(iso); return pad(d.getDate())+"/"+pad(d.getMonth()+1)+"/"+String(d.getFullYear()).slice(2); }
function fmtDataLonga(iso){ var d = dataDe(iso); return DIAS_SEMANA[d.getDay()]+" · "+pad(d.getDate())+"/"+pad(d.getMonth()+1)+"/"+d.getFullYear(); }
function minutos(hora){ var p = hora.split(":"); return (+p[0])*60 + (+p[1]||0); }
function horaDeMin(m){ return pad(Math.floor(m/60))+":"+pad(m%60); }
function fmtHoraCurta(hora){ var p = hora.split(":"); return (+p[0])+"h"+(p[1]!=="00" ? p[1] : ""); }
function fmtPeriodo(per){ return fmtHoraCurta(per.inicio)+"–"+fmtHoraCurta(per.fim); }
function horariosInicioPeriodo(per){
  var duracao = minutos(per.fim) - minutos(per.inicio);
  var intervaloExato = duracao / per.vagas;
  var intervalo = intervaloExato < 30
    ? Math.max(1, Math.round(intervaloExato))
    : Math.round(intervaloExato / 30) * 30;
  var horarios = [];
  for (var offset = 0; offset < duracao && horarios.length < per.vagas; offset += intervalo){
    horarios.push(horaDeMin(minutos(per.inicio) + offset));
  }
  return horarios;
}
function ativo(a){ return a.status!=="cancelado"; }
function ehHoje(iso){ return iso === isoDe(new Date()); }
function ehAmanha(iso){ var d = new Date(); d.setDate(d.getDate()+1); return iso === isoDe(d); }
function quandoTexto(iso){
  if (ehHoje(iso)) return "hoje";
  if (ehAmanha(iso)) return "amanhã";
  var d = dataDe(iso); return "em "+pad(d.getDate())+"/"+pad(d.getMonth()+1);
}
function periodosDoDia(iso){
  return periodos.filter(function(p){ return p.data===iso; })
                 .sort(function(a,b){ return minutos(a.inicio)-minutos(b.inicio); });
}
function agendamentosDoDia(iso){
  return agendamentos.filter(function(a){ return a.data===iso && ativo(a); })
                     .sort(function(a,b){ return minutos(a.hora)-minutos(b.hora); });
}
function servicosDoPeriodo(per){
  if (per.servicos.indexOf("todos")!==-1) return "Todos os serviços";
  return per.servicos.map(function(id){ return servicoDe(id).nome; }).join(" · ");
}
function periodoAceita(per, servicoId){
  return per.servicos.indexOf("todos")!==-1 || per.servicos.indexOf(servicoId)!==-1;
}
function vagasRestantesPeriodo(per){
  var ocupados = agendamentos.filter(function(a){
    return a.data===per.data && ativo(a) && minutos(a.hora)>=minutos(per.inicio) && minutos(a.hora)<minutos(per.fim);
  }).length;
  return Math.max(0, per.vagas - ocupados);
}
function toast(msg){
  var t = $("toast"); t.textContent = msg; t.classList.add("show");
  clearTimeout(t._h); t._h = setTimeout(function(){ t.classList.remove("show"); }, 4400);
}

/* ---------------- PIN ---------------- */
var pin = "";
(function montarTeclado(){
  var teclas = ["1","2","3","4","5","6","7","8","9","limpar","0","apagar"];
  $("keypad").innerHTML = teclas.map(function(t){
    if (t==="limpar") return '<button type="button" class="key-action" data-key="limpar">Limpar</button>';
    if (t==="apagar") return '<button type="button" class="key-action" data-key="apagar" aria-label="Apagar último dígito">⌫</button>';
    return '<button type="button" data-key="'+t+'">'+t+'</button>';
  }).join("");
  $("keypad").addEventListener("click", function(e){
    var k = e.target.getAttribute("data-key"); if (!k) return;
    if (k==="limpar") pin = "";
    else if (k==="apagar") pin = pin.slice(0,-1);
    else if (pin.length<4) pin += k;
    atualizarDots();
    if (pin.length===4) setTimeout(tentarEntrar, 180);
  });
  $("pinEnter").addEventListener("click", tentarEntrar);
  document.addEventListener("keydown", function(e){
    if ($("app").style.display==="block") return;
    if (/^[0-9]$/.test(e.key) && pin.length<4){ pin += e.key; atualizarDots(); if (pin.length===4) setTimeout(tentarEntrar,180); }
    if (e.key==="Backspace"){ pin = pin.slice(0,-1); atualizarDots(); }
    if (e.key==="Enter") tentarEntrar();
  });
})();
function atualizarDots(){
  var dots = $("pinDots").children;
  for (var i=0;i<dots.length;i++) dots[i].className = i<pin.length ? "on" : "";
  $("pinError").textContent = "";
}
async function tentarEntrar(){
  if (!pin){
    $("pinError").textContent = "Digite o PIN configurado no servidor.";
    return;
  }
  try {
    var login = await fetch("/api/admin/login", {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-admin-pin": pin }
    });
    var loginData = {};
    try { loginData = await login.json(); } catch (e) {}
    if (!login.ok) throw new Error(loginData.error || "PIN inválido.");
    API_PIN = pin;
    try { sessionStorage.setItem("676_admin_pin", pin); } catch (e) {}
    await carregarEstadoAdmin();
    $("pinScreen").style.display = "none";
    $("app").style.display = "block";
    iniciarPainel();
    window.scrollTo(0,0);
  } catch (error) {
    try { sessionStorage.removeItem("676_admin_pin"); } catch (e) {}
    $("pinError").textContent = error.message;
    var card = $("pinCard"); card.classList.remove("shake"); void card.offsetWidth; card.classList.add("shake");
    pin = ""; atualizarDots();
  }
}
$("btnLogout").addEventListener("click", function(){
  API_PIN = "";
  try { sessionStorage.removeItem("676_admin_pin"); } catch (e) {}
  $("app").style.display = "none";
  $("pinScreen").style.display = "grid";
  pin = ""; atualizarDots();
});
(function autoEntrarSessao(){
  try {
    var savedPin = sessionStorage.getItem("676_admin_pin");
    if (savedPin){ pin = savedPin; tentarEntrar(); }
  } catch (e) {}
})();

/* ---------------- Painel ---------------- */
var painelIniciado = false;
function iniciarPainel(){
  if (painelIniciado){ render(); return; }
  painelIniciado = true;

  function relogio(){
    var agora = new Date();
    $("clockNow").textContent = pad(agora.getHours())+":"+pad(agora.getMinutes());
    $("clockDate").textContent = fmtDataLonga(isoDe(agora));
  }
  relogio(); setInterval(relogio, 30000);

  Array.prototype.forEach.call(document.querySelectorAll(".view-tab"), function(t){
    t.addEventListener("click", function(){ mostrarView(t.getAttribute("data-view")); });
  });
  $("btnPrevMonth").addEventListener("click", function(){ virarMes(-1); });
  $("btnNextMonth").addEventListener("click", function(){ virarMes(1); });
  $("btnToday").addEventListener("click", function(){
    var d = new Date();
    viewAno = d.getFullYear(); viewMes = d.getMonth();
    diaSelecionado = isoDe(d);
    render();
  });
  $("btnVerTodos").addEventListener("click", function(){ filtroDia = null; renderNotas(); });
  $("btnSimulate").addEventListener("click", simularSolicitacao);
  iniciarEditor();
  render();
}
function mostrarView(nome){
  $("viewAdmin").hidden = nome!=="admin";
  $("viewPreview").hidden = nome!=="preview";
  Array.prototype.forEach.call(document.querySelectorAll(".view-tab"), function(t){
    t.setAttribute("aria-pressed", t.getAttribute("data-view")===nome ? "true" : "false");
  });
}
function virarMes(delta){
  viewMes += delta;
  if (viewMes < 0){ viewMes = 11; viewAno--; }
  if (viewMes > 11){ viewMes = 0; viewAno++; }
  renderCalendario(); renderStats();
}
function render(){ renderStats(); renderCalendario(); renderNotas(); renderPreview(); }

function renderStats(){
  var hojeIso = isoDe(new Date());
  var doMes = periodos.filter(function(p){
    var d = dataDe(p.data);
    return d.getFullYear()===viewAno && d.getMonth()===viewMes && !folgas[p.data];
  }).length;
  var dados = [
    { num: agendamentosDoDia(hojeIso).length, lbl: "Agendamentos hoje", cls: "" },
    { num: agendamentos.filter(function(a){ return a.status==="solicitado" && a.data>=hojeIso; }).length, lbl: "Aguardando confirmação", cls: "hot" },
    { num: doMes, lbl: "Horários abertos em " + MESES[viewMes].toLowerCase(), cls: "free" },
    { num: agendamentos.filter(function(a){ return ativo(a) && a.data>=hojeIso; }).length, lbl: "Agendamentos próximos", cls: "" }
  ];
  $("stats").innerHTML = dados.map(function(d){
    return '<div class="stat '+d.cls+'"><div class="num">'+d.num+'</div><div class="lbl">'+esc(d.lbl)+'</div></div>';
  }).join("");
}

/* ---------------- Calendário do mês ---------------- */
function renderCalendario(){
  $("calTitle").innerHTML = MESES[viewMes] + ' <span class="ano">' + viewAno + '</span>';
  var primeiro = new Date(viewAno, viewMes, 1);
  var inicioGrade = new Date(viewAno, viewMes, 1 - primeiro.getDay()); /* domingo da 1ª semana */
  var hojeIso = isoDe(new Date());
  var html = "";
  for (var i=0;i<42;i++){
    var d = new Date(inicioGrade.getFullYear(), inicioGrade.getMonth(), inicioGrade.getDate()+i);
    var iso = isoDe(d);
    var outroMes = d.getMonth() !== viewMes;
    if (i>=35 && outroMes && d.getDate()<8 && i%7===0) break; /* dispensa 6ª semana vazia */
    var ps = periodosDoDia(iso);
    var ags = agendamentosDoDia(iso);
    var novos = ags.filter(function(a){ return a.status==="solicitado"; }).length;
    var folga = folgas[iso];
    var cls = "day-cell" + (outroMes?" outro-mes":"") + (iso===hojeIso?" hoje":"") +
              (iso===diaSelecionado?" selecionado":"") + (folga?" folga":"");
    var rotulo = fmtDataLonga(iso) +
      (folga ? ". Sem atendimento: "+folga : ps.length ? ". Disponível: "+ps.map(fmtPeriodo).join(", ") : ". Sem horário disponível") +
      (ags.length ? ". "+ags.length+" agendamento(s)." : ".") + " Toque para editar os horários do dia.";
    html += '<button type="button" class="'+cls+'" data-dia="'+iso+'" aria-label="'+esc(rotulo)+'">' +
      '<span class="day-num">'+d.getDate()+(iso===hojeIso?'<small>Hoje</small>':'')+'</span>' +
      (ags.length ? '<span class="day-badge'+(novos?" tem-novo":"")+'" title="'+ags.length+' agendamento(s)">'+ags.length+'</span>' : '');
    if (folga){
      html += '<span class="folga-chip">Folga</span>';
    } else if (ps.length){
      html += ps.map(function(per){
        var horarios = horariosInicioPeriodo(per).map(fmtHoraCurta).join(", ");
        return '<span class="per-chip">'+fmtHoraCurta(per.inicio)+'–<wbr>'+fmtHoraCurta(per.fim)+'<small>'+vagasRestantesPeriodo(per)+' de '+per.vagas+' vaga'+(per.vagas>1?"s":"")+' · '+horarios+'</small></span>';
      }).join("");
    } else {
      html += '<span class="sem-atend">Sem atendimento</span>';
    }
    html += '</button>';
  }
  $("calGrid").innerHTML = html;
  Array.prototype.forEach.call($("calGrid").querySelectorAll("[data-dia]"), function(b){
    b.addEventListener("click", function(){
      var iso = b.getAttribute("data-dia");
      var d = dataDe(iso);
      if (d.getMonth()!==viewMes || d.getFullYear()!==viewAno){ viewMes = d.getMonth(); viewAno = d.getFullYear(); }
      diaSelecionado = iso;
      filtroDia = iso;            /* blocos de nota filtram pelo dia clicado */
      renderCalendario(); renderStats(); renderNotas();
      abrirEditor(iso);
    });
  });
}

/* ---------------- Blocos de nota ---------------- */
function linkWhatsApp(a){
  var digitos = a.whatsapp.replace(/\D/g,"");
  var msg = CONFIG.mensagemLembrete
    .replace("{nome}", a.cliente.split(" ")[0])
    .replace("{servico}", servicoDe(a.servico).nome.toLowerCase())
    .replace("{quando}", quandoTexto(a.data))
    .replace("{hora}", a.hora)
    .replace("{loja}", CONFIG.marca.nome);
  return "https://wa.me/55" + digitos + "?text=" + encodeURIComponent(msg);
}
function pertoDaHora(a){
  if (!ativo(a) || a.status==="entregue") return false;
  var quando = dataDe(a.data); var p = a.hora.split(":");
  quando.setHours(+p[0], +p[1]||0, 0, 0);
  var diff = quando.getTime() - Date.now();
  return diff >= -30*60000 && diff <= 3*3600*1000;
}
function renderNotas(){
  var hojeIso = isoDe(new Date());
  var lista = agendamentos.filter(function(a){
    if (filtroDia) return a.data===filtroDia;
    return a.data >= hojeIso || a.status==="solicitado";
  }).sort(function(x,y){
    return x.data<y.data ? -1 : x.data>y.data ? 1 : minutos(x.hora)-minutos(y.hora);
  });

  var chip = $("filterChip");
  if (filtroDia){
    chip.classList.add("show");
    $("filterChipText").textContent = "Mostrando só os agendamentos de " + fmtDataLonga(filtroDia) + " (" + lista.length + ")";
  } else chip.classList.remove("show");

  if (!lista.length){
    $("notes").innerHTML = '<div class="empty"><strong>' +
      (filtroDia ? "Nenhum agendamento neste dia." : "Nenhum agendamento por aqui ainda.") + '</strong>' +
      (filtroDia ? "Toque em “Ver todos” para ver os próximos agendamentos." :
                   "Quando alguém agendar num horário disponível, o bloco de nota aparece aqui embaixo.") + '</div>';
    return;
  }
  $("notes").innerHTML = lista.map(notaHTML).join("");
  Array.prototype.forEach.call($("notes").querySelectorAll("[data-acao]"), function(btn){
    btn.addEventListener("click", function(){
      var id = btn.getAttribute("data-id");
      var a = agendamentos.filter(function(x){ return x.id===id; })[0];
      if (!a) return;
      if (btn.getAttribute("data-acao")==="avancar") avancar(a);
      else confirmarCancelamento(a);
    });
  });
}
function notaHTML(a){
  var s = servicoDe(a.servico), st = statusDe(a.status);
  var tags = "";
  if (ehHoje(a.data)) tags += '<span class="note-tag hoje-tag">Hoje</span>';
  else if (ehAmanha(a.data)) tags += '<span class="note-tag">Amanhã</span>';
  if (pertoDaHora(a)) tags += '<span class="note-tag perto-tag">⏰ Perto da hora</span>';
  var acoes = '<a class="btn btn-wa btn-big" href="'+linkWhatsApp(a)+'" target="_blank" rel="noopener">💬 Chamar no WhatsApp</a>';
  var linha = "";
  if (st.proximo) linha += '<button type="button" class="btn btn-next btn-big" data-acao="avancar" data-id="'+a.id+'">'+esc(st.acao)+'</button>';
  if (a.status!=="entregue" && a.status!=="cancelado")
    linha += '<button type="button" class="btn btn-danger-ghost btn-big" data-acao="cancelar" data-id="'+a.id+'">Cancelar</button>';
  if (linha) acoes += '<div class="row">'+linha+'</div>';
  return '<article class="note'+(ehHoje(a.data)?" hoje":"")+(pertoDaHora(a)?" perto":"")+'" data-status="'+a.status+'" id="note-'+a.id+'">' +
    (tags ? '<div class="note-tags">'+tags+'</div>' : '') +
    '<h3>'+esc(a.cliente)+' '+(a.exemplo?'<span class="example-tag">exemplo</span>':'')+'</h3>' +
    '<div class="servico">'+esc(s.nome)+'</div>' +
    '<div class="quando">'+fmtDataCurta(a.data)+' · às '+a.hora+'<small>'+esc(DIAS_SEMANA[dataDe(a.data).getDay()])+' · duração estimada '+Math.round(s.duracao/60*10)/10+'h</small></div>' +
    '<div class="detalhes">' +
      (a.veiculo ? '🚗 <strong>'+esc(a.veiculo)+'</strong>'+(a.placa?' &nbsp;<span class="plate">'+esc(a.placa)+'</span>':'')+'<br>' : '') +
      '📱 WhatsApp: <a class="wa-num" href="'+linkWhatsApp(a)+'" target="_blank" rel="noopener">'+esc(a.whatsapp)+'</a><br>' +
      '<span class="pill st-'+a.status+'" style="margin-top:6px">'+esc(st.rotulo)+'</span>' +
    '</div>' +
    (a.obs ? '<div class="obs">📝 '+esc(a.obs)+'</div>' : '') +
    '<div class="note-actions">'+acoes+'</div>' +
  '</article>';
}
async function avancar(a){
  var st = statusDe(a.status);
  if (!st.proximo) return;
  try {
    await apiRequest("/api/admin/appointments/" + encodeURIComponent(a.id) + "/status", {
      method: "PUT",
      body: JSON.stringify({ status: st.proximo })
    });
    a.status = st.proximo;
    toast("“" + statusDe(a.status).rotulo + "” — " + a.cliente.split(" ")[0] + " · " + servicoDe(a.servico).nome + " em " + fmtDataCurta(a.data) + " às " + a.hora + ".");
    render();
  } catch (error) {
    toast(error.message);
  }
}
function confirmarCancelamento(a){
  abrirModal({
    titulo: "Cancelar agendamento?",
    texto: a.cliente + " · " + servicoDe(a.servico).nome + " em " + fmtDataCurta(a.data) + " às " + a.hora +
           ". O horário volta a ficar livre para outro cliente.",
    ok: "Sim, cancelar", perigo: true,
    aoConfirmar: async function(){
      try {
        await apiRequest("/api/admin/appointments/" + encodeURIComponent(a.id) + "/status", {
          method: "PUT",
          body: JSON.stringify({ status: "cancelado" })
        });
        a.status = "cancelado";
        toast("Agendamento cancelado. Avise o cliente no WhatsApp pelo bloco de nota.");
        render();
      } catch (error) {
        toast(error.message);
      }
    }
  });
}

/* ---------------- Editor do dia ---------------- */
function iniciarEditor(){
  var opHora = "";
  for (var m=6*60; m<=22*60; m+=30) opHora += '<option value="'+horaDeMin(m)+'">'+horaDeMin(m)+'</option>';
  $("pfInicio").innerHTML = opHora; $("pfFim").innerHTML = opHora;
  $("pfInicio").value = "14:00"; $("pfFim").value = "20:00";
  renderPfServicos();
  $("pfCancel").addEventListener("click", cancelarEdicaoPeriodo);
  $("btnFecharEditor").addEventListener("click", fecharEditor);
  $("btnFecharEditorTop").addEventListener("click", fecharEditor);
  $("editorBack").addEventListener("click", function(e){ if (e.target===$("editorBack")) fecharEditor(); });
  $("btnVerNotasDia").addEventListener("click", function(){
    filtroDia = editorData;
    fecharEditor();
    renderNotas();
    $("notes").scrollIntoView({ behavior:"smooth", block:"start" });
  });
  $("btnFolga").addEventListener("click", async function(){
    try {
      if (folgas[editorData]){
        await apiRequest("/api/admin/closures/" + encodeURIComponent(editorData), { method: "DELETE" });
        delete folgas[editorData];
        toast("Folga retirada de " + fmtDataCurta(editorData) + ". Valem os horários disponíveis do dia.");
      } else {
        await apiRequest("/api/admin/closures", {
          method: "POST",
          body: JSON.stringify({ date: editorData, reason: "Sem atendimento (marcado pelo administrador)" })
        });
        folgas[editorData] = "Sem atendimento (marcado pelo administrador)";
        toast(fmtDataCurta(editorData) + " marcado sem atendimento. O cliente não agenda neste dia.");
      }
      render(); renderEditor();
    } catch (error) {
      toast(error.message);
    }
  });
  $("periodForm").addEventListener("submit", async function(e){
    e.preventDefault();
    var inicio = $("pfInicio").value, fim = $("pfFim").value;
    if (minutos(fim) <= minutos(inicio)){ toast("O horário final precisa ser depois do inicial."); return; }
    var conflito = periodosDoDia(editorData).some(function(p){
      return p.id!==editandoPeriodoId && minutos(inicio)<minutos(p.fim) && minutos(fim)>minutos(p.inicio);
    });
    if (conflito){ toast("Esse horário encosta num período que já existe neste dia. Ajuste ou edite o período existente."); return; }
    var dados = { data: editorData, inicio: inicio, fim: fim,
                  vagas: parseInt($("pfVagas").value,10), servicos: pfServicosSel.slice() };
    try {
      if (editandoPeriodoId){
        var per = periodos.filter(function(x){ return x.id===editandoPeriodoId; })[0];
        if (!per) return;
        await apiRequest("/api/admin/availability/" + encodeURIComponent(per.id), {
          method: "PUT",
          body: JSON.stringify({ date: dados.data, start: dados.inicio, end: dados.fim,
                                  slots: dados.vagas, services: dados.servicos })
        });
        Object.assign(per, dados); per.exemplo = false;
        cancelarEdicaoPeriodo();
        toast("Horário atualizado: " + fmtDataCurta(editorData) + " das " + fmtHoraCurta(inicio) + " às " + fmtHoraCurta(fim) + ".");
      } else {
        var criado = await apiRequest("/api/admin/availability", {
          method: "POST",
          body: JSON.stringify({ date: dados.data, start: dados.inicio, end: dados.fim,
                                  slots: dados.vagas, services: dados.servicos })
        });
        periodoSeq++;
        periodos.push(Object.assign({ id: criado.id, exemplo: false }, dados));
        if (folgas[editorData]) delete folgas[editorData];
        toast("Horário disponível salvo: " + fmtDataCurta(editorData) + " das " + fmtHoraCurta(inicio) + " às " + fmtHoraCurta(fim) + ". O cliente já pode agendar nele.");
      }
      render(); renderEditor();
    } catch (error) {
      toast(error.message);
    }
  });
}
function abrirEditor(iso){
  editorData = iso;
  cancelarEdicaoPeriodo();
  var ps = periodosDoDia(iso);
  if (!ps.length){ $("pfInicio").value = "14:00"; $("pfFim").value = "20:00"; }
  renderEditor();
  $("editorBack").classList.add("show");
}
function fecharEditor(){ $("editorBack").classList.remove("show"); editorData = null; }
function renderEditor(){
  if (!editorData) return;
  var ps = periodosDoDia(editorData);
  var ags = agendamentosDoDia(editorData);
  $("editorTitle").textContent = fmtDataLonga(editorData);
  $("editorSub").textContent = ags.length
    ? ags.length + " agendamento(s) neste dia — veja os blocos de nota embaixo do calendário."
    : "Nenhum agendamento neste dia ainda.";
  $("editorFolga").innerHTML = folgas[editorData]
    ? '<div class="folga-box">🚫 <strong>Dia sem atendimento:</strong> ' + esc(folgas[editorData]) + '. O cliente não consegue agendar neste dia, mesmo com horário cadastrado.</div>'
    : "";
  $("btnFolga").textContent = folgas[editorData] ? "✅ Retirar folga deste dia" : "🚫 Marcar dia sem atendimento";
  $("editorPeriods").innerHTML = ps.length ? ps.map(function(per){
    return '<div class="editor-period">' +
      '<div class="when">'+fmtHoraCurta(per.inicio)+'–'+fmtHoraCurta(per.fim)+'</div>' +
      '<div class="det"><strong>'+per.vagas+' vaga'+(per.vagas>1?"s":"")+'</strong> ('+vagasRestantesPeriodo(per)+' livre'+(vagasRestantesPeriodo(per)===1?"":"s")+')'+(per.exemplo?' · exemplo':'')+'<br>'+esc(servicosDoPeriodo(per))+'</div>' +
      '<div class="acts"><button type="button" class="btn" data-edit-period="'+per.id+'">Editar</button>' +
      '<button type="button" class="btn btn-danger-ghost" data-del-period="'+per.id+'">Excluir</button></div></div>';
  }).join("") : '<div class="empty"><strong>Nenhum horário disponível neste dia.</strong>Adicione abaixo o período em que você pode atender — ex.: das 14h às 20h.</div>';
  Array.prototype.forEach.call($("editorPeriods").querySelectorAll("[data-edit-period]"), function(b){
    b.addEventListener("click", function(){ editarPeriodo(b.getAttribute("data-edit-period")); });
  });
  Array.prototype.forEach.call($("editorPeriods").querySelectorAll("[data-del-period]"), function(b){
    b.addEventListener("click", async function(){
      var per = periodos.filter(function(x){ return x.id===b.getAttribute("data-del-period"); })[0];
      if (!per) return;
      try {
        await apiRequest("/api/admin/availability/" + encodeURIComponent(per.id), { method: "DELETE" });
        periodos = periodos.filter(function(x){ return x.id!==per.id; });
        if (editandoPeriodoId===per.id) cancelarEdicaoPeriodo();
        toast("Horário " + fmtPeriodo(per) + " de " + fmtDataCurta(per.data) + " excluído. Agendamentos já recebidos continuam nos blocos de nota.");
        render(); renderEditor();
      } catch (error) {
        toast(error.message);
      }
    });
  });
}
function renderPfServicos(){
  var opcoes = [{id:"todos",nome:"Todos os serviços"}].concat(CONFIG.servicos);
  $("pfServicos").innerHTML = opcoes.map(function(o){
    return '<button type="button" class="svc-chip" data-svc="'+o.id+'" aria-pressed="'+(pfServicosSel.indexOf(o.id)!==-1)+'">'+esc(o.nome)+'</button>';
  }).join("");
  Array.prototype.forEach.call($("pfServicos").querySelectorAll("[data-svc]"), function(b){
    b.addEventListener("click", function(){
      var id = b.getAttribute("data-svc");
      if (id==="todos") pfServicosSel = ["todos"];
      else {
        var estava = b.getAttribute("aria-pressed")==="true";
        pfServicosSel = pfServicosSel.filter(function(x){ return x!=="todos" && x!==id; });
        if (!estava) pfServicosSel.push(id);
        if (!pfServicosSel.length) pfServicosSel = ["todos"];
      }
      renderPfServicos();
    });
  });
}
function cancelarEdicaoPeriodo(){
  editandoPeriodoId = null;
  pfServicosSel = ["todos"]; renderPfServicos();
  $("periodFormTitle").textContent = "Adicionar horário disponível";
  $("pfSubmit").textContent = "Salvar horário disponível";
  $("pfCancel").style.display = "none";
}
function editarPeriodo(id){
  var per = periodos.filter(function(x){ return x.id===id; })[0];
  if (!per) return;
  editandoPeriodoId = id;
  $("pfInicio").value = per.inicio; $("pfFim").value = per.fim; $("pfVagas").value = per.vagas;
  pfServicosSel = per.servicos.slice(); renderPfServicos();
  $("periodFormTitle").textContent = "Editar horário " + fmtPeriodo(per);
  $("pfSubmit").textContent = "Salvar alterações";
  $("pfCancel").style.display = "block";
  $("pfInicio").focus();
}

/* ---------------- Prévia do cliente ---------------- */
function renderPreview(){
  var hojeIso = isoDe(new Date());
  var lista = periodos.filter(function(per){ return per.data>=hojeIso && !folgas[per.data]; })
                      .sort(function(a,b){ return a.data<b.data?-1:a.data>b.data?1:minutos(a.inicio)-minutos(b.inicio); })
                      .slice(0,14);
  var html = lista.length ? lista.map(function(per){
    var rest = vagasRestantesPeriodo(per);
    var estado = rest===0 ? '<span class="badge full">Lotado</span>'
                           : '<span class="badge open">'+rest+' vaga'+(rest>1?"s":"")+' restante'+(rest>1?"s":"")+'</span>';
    return '<div class="preview-item"><div class="when">'+DIAS_SEMANA[dataDe(per.data).getDay()]+', '+fmtDataCurta(per.data)+' · '+fmtPeriodo(per)+' '+estado+'</div>' +
      '<div class="sub">'+esc(servicosDoPeriodo(per))+'</div></div>';
  }).join("") : '<div class="preview-item"><div class="when">Nenhum horário disponível no momento.</div><div class="sub">Volte em breve ou chame no WhatsApp.</div></div>';
  html += '<div class="preview-closed">🔒 <strong>Fora destes horários o agendamento fica fechado.</strong> O administrador libera os períodos conforme a escala dele — por isso a agenda abre aos poucos.</div>';
  $("previewList").innerHTML = html;
}

/* ---------------- Simular nova solicitação ---------------- */
var audioCtx = null;
function tocarAlerta(){
  try{
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === "suspended") audioCtx.resume();
    [880, 1174].forEach(function(freq, i){
      var o = audioCtx.createOscillator(), g = audioCtx.createGain();
      o.type = "sine"; o.frequency.value = freq;
      g.gain.setValueAtTime(0.0001, audioCtx.currentTime + i*0.18);
      g.gain.exponentialRampToValueAtTime(0.22, audioCtx.currentTime + i*0.18 + 0.03);
      g.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + i*0.18 + 0.32);
      o.connect(g); g.connect(audioCtx.destination);
      o.start(audioCtx.currentTime + i*0.18); o.stop(audioCtx.currentTime + i*0.18 + 0.35);
    });
  }catch(e){ /* som é opcional */ }
}
async function simularSolicitacao(){
  var base = SIMULACOES[simIdx % SIMULACOES.length]; simIdx++;
  /* Procura vaga SÓ dentro de um horário disponível no calendário,
     que aceite o serviço, caiba a duração e ainda não tenha passado. */
  var dur = servicoDe(base.servico).duracao, alvo = null, agora = Date.now();
  var ordenados = periodos.slice().sort(function(a,b){
    return a.data<b.data?-1:a.data>b.data?1:minutos(a.inicio)-minutos(b.inicio);
  });
  for (var i=0;i<ordenados.length && !alvo;i++){
    var per = ordenados[i];
    if (folgas[per.data] || !periodoAceita(per, base.servico)) continue;
    for (var m=minutos(per.inicio); m+dur<=minutos(per.fim); m+=30){
      var quando = dataDe(per.data); quando.setHours(Math.floor(m/60), m%60, 0, 0);
      if (quando.getTime() <= agora) continue;
      var ocupados = agendamentos.filter(function(a){
        if (a.data!==per.data || !ativo(a)) return false;
        var ini = minutos(a.hora), fim = ini + servicoDe(a.servico).duracao;
        return m < fim && (m+dur) > ini;
      }).length;
      if (ocupados < per.vagas){ alvo = { data: per.data, hora: horaDeMin(m) }; break; }
    }
  }
  if (!alvo){
    toast("Nenhum horário disponível com vaga para " + servicoDe(base.servico).nome.toLowerCase() + " — abra um horário no calendário, tocando num dia.");
    return;
  }
  var criado;
  try {
    criado = await apiRequest("/api/appointments", {
      method: "POST",
      body: JSON.stringify({
        date: alvo.data, time: alvo.hora, service: base.servico,
        client: base.cliente, whatsapp: base.whatsapp, vehicle: base.veiculo,
        plate: base.placa, observations: base.obs
      })
    });
  } catch (error) {
    toast(error.message);
    return;
  }
  agSeq++;
  var novo = { id: criado.id, data: alvo.data, hora: alvo.hora, cliente: base.cliente, whatsapp: base.whatsapp,
               veiculo: base.veiculo, placa: base.placa, servico: base.servico, status: "solicitado",
               obs: base.obs, exemplo: false };
  agendamentos.push(novo);
  filtroDia = null;
  var dAlvo = dataDe(alvo.data);
  viewAno = dAlvo.getFullYear(); viewMes = dAlvo.getMonth();
  diaSelecionado = alvo.data;
  mostrarView("admin");
  tocarAlerta();
  var alerta = $("alertNew");
  alerta.textContent = "🔔 Novo agendamento recebido: " + novo.cliente + " · " + servicoDe(novo.servico).nome +
    " · " + fmtDataCurta(novo.data) + " às " + novo.hora + ". O bloco de nota apareceu embaixo do calendário.";
  alerta.classList.add("show");
  clearTimeout(alerta._h); alerta._h = setTimeout(function(){ alerta.classList.remove("show"); }, 9000);
  render();
  var nota = $("note-"+novo.id);
  if (nota){ nota.classList.add("flash"); nota.scrollIntoView({ behavior:"smooth", block:"center" }); }
}

/* ---------------- Modal de confirmação ---------------- */
var modalCallback = null;
function abrirModal(opts){
  $("modalTitle").textContent = opts.titulo;
  $("modalText").textContent = opts.texto;
  var ok = $("modalOk");
  ok.textContent = opts.ok || "Confirmar";
  ok.style.background = opts.perigo ? "var(--red)" : "";
  ok.style.borderColor = opts.perigo ? "var(--red)" : "";
  ok.style.color = opts.perigo ? "#fff" : "";
  modalCallback = opts.aoConfirmar;
  $("modalBack").classList.add("show");
  ok.focus();
}
function fecharModal(){ $("modalBack").classList.remove("show"); modalCallback = null; }
$("modalCancel").addEventListener("click", fecharModal);
$("modalBack").addEventListener("click", function(e){ if (e.target === $("modalBack")) fecharModal(); });
$("modalOk").addEventListener("click", function(){ var cb = modalCallback; fecharModal(); if (cb) cb(); });
document.addEventListener("keydown", function(e){
  if (e.key==="Escape"){ fecharModal(); fecharEditor(); }
});
