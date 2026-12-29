/* =====================================================================
   CONFIG DO CLIENTE — 676 Estética Automotiva (proposta demonstrativa)
   ---------------------------------------------------------------------
   Página PÚBLICA e SEPARADA só de agendamento do cliente.
   A vitrine (trabalhos, fotos e vídeos) fica em outra página, e a
   página do dono — onde ele libera os períodos que consegue atender —
   também é separada. Aqui o cliente só vê os períodos já liberados.

   TUDO que é do cliente mora neste bloco. Para reaproveitar em outro
   prestador que atende em períodos variáveis (estética, barbearia,
   oficina, personal…), troque só os valores daqui: marca, loja,
   serviços/durações, disponibilidade de exemplo, mensagens e links.
   O restante do código é o motor e não precisa ser mexido.
   ===================================================================== */
var CONFIG = {

  /* ---------- MARCA (logo e cores são proposta visual, a confirmar) ---------- */
  marca: {
    nome: "676 Estética Automotiva",
    nomeCurto: "676 Estética",
    monograma: "676",              // provisório: trocar pela logo oficial
    cidade: "Alumínio-SP",
    corDestaque: "#ffb400"         // amarelo da proposta visual
  },

  /* ---------- LOJA (dados públicos do Instagram @676esteticaautomotivaa) ---------- */
  loja: {
    instagram: "https://www.instagram.com/676esteticaautomotivaa/",
    instagramHandle: "@676esteticaautomotivaa",
    // Número divulgado em legenda pública do perfil — CONFIRMAR com o dono
    // se é o WhatsApp oficial de agendamento antes de publicar.
    whatsappNumero: "5511953059243",
    whatsappExibicao: "(11) 95305-9243"
  },

  /* ---------- LINKS DAS OUTRAS PÁGINAS ---------- */
  links: {
    // Página de vitrine (trabalhos, fotos e vídeos). Enquanto ela não tem
    // endereço público final, aponta para o Instagram da loja; ao publicar
    // a vitrine, troque aqui pelo endereço dela.
    vitrine: "index.html",
    admin: "admin.html"
  },

  /* ---------- SERVIÇOS (da bio do perfil; preço/duração a confirmar) ----------
     duracaoMin: tempo usado para encaixar o início dentro do período.
     periodoInteiro: serviço longo — começa no início do período e a
     entrega é combinada na confirmação (ex.: polimento de um dia).     */
  servicos: [
    { id:"lavagem-detalhada", nome:"Lavagem detalhada",
      duracaoTexto:"≈ 2h a 3h (exemplo)", duracaoMin:150, preco:"Consultar valor",
      resumo:"Limpeza completa por dentro e por fora, nos cantinhos que a lavagem comum não alcança." },
    { id:"lavagem-simples", nome:"Lavagem simples",
      duracaoTexto:"≈ 1h (exemplo)", duracaoMin:60, preco:"Consultar valor",
      resumo:"Para manter o carro limpo no dia a dia, com o capricho da 676." },
    { id:"insulfilm", nome:"Insulfilm e películas",
      duracaoTexto:"≈ 2h a 4h (exemplo)", duracaoMin:180, preco:"Consultar valor",
      resumo:"Películas carbono e nano cerâmico (G05, G20, G35) e troca de película antiga." },
    { id:"polimento", nome:"Polimento",
      duracaoTexto:"≈ 1 dia (exemplo)", periodoInteiro:true, preco:"Consultar valor",
      resumo:"Remove riscos leves e marcas de lavagem e devolve o brilho fundo da pintura." },
    { id:"cristalizacao", nome:"Cristalização",
      duracaoTexto:"≈ meio dia (exemplo)", periodoInteiro:true, preco:"Consultar valor",
      resumo:"Proteção e brilho para a pintura, com repelência de água." },
    { id:"vitrificacao", nome:"Vitrificação",
      duracaoTexto:"≈ 1 a 2 dias (exemplo)", periodoInteiro:true, preco:"Consultar valor",
      resumo:"A proteção mais duradoura para a pintura: brilho intenso e defesa contra sol e chuva." },
    { id:"higienizacao", nome:"Higienização interna",
      duracaoTexto:"≈ meio dia (exemplo)", periodoInteiro:true, preco:"Consultar valor",
      resumo:"Limpeza profunda de bancos, carpetes, teto e plásticos." }
  ],

  tiposVeiculo: ["Hatch", "Sedã", "SUV", "Picape", "Moto", "Outro"],

  /* ---------- DISPONIBILIDADE DE EXEMPLO ----------
     Como a estética é a segunda fonte de renda do dono, ele não atende
     em horário comercial fixo: libera períodos conforme a semana (na
     página dele). Abaixo é só um EXEMPLO configurável desse padrão —
     algumas noites de semana e sábado de manhã/tarde. Na versão real,
     estes períodos vêm do que o dono liberou no sistema, já com as
     vagas ocupadas descontadas.

     porDiaDaSemana: 0 = domingo … 6 = sábado. Lista vazia = sem
     atendimento naquele dia. vagas = quantos carros cabem no período.
     lotadoNaOcorrencia: 1 = a 1ª vez que esse período aparece no
     calendário já vem lotado (exemplo de período cheio).            */
  disponibilidade: {
    diasParaFrente: 14,            // quantos dias mostrar a partir de hoje
    intervaloInicioMin: 30,        // horários de início de 30 em 30 min
    antecedenciaMinimaMin: 0,      // permite agendar horários futuros ainda no dia de hoje
    porDiaDaSemana: {
      0: [],                       // domingo: sem atendimento (exemplo)
      1: [],                       // segunda: sem atendimento (exemplo)
      2: [ { rotulo:"Noite", inicio:"18:00", fim:"21:00", vagas:2 } ],
      3: [],                       // quarta: sem atendimento (exemplo)
      4: [ { rotulo:"Noite", inicio:"18:00", fim:"21:00", vagas:1, lotadoNaOcorrencia:1 } ],
      5: [ { rotulo:"Noite", inicio:"18:00", fim:"21:00", vagas:2 } ],
      6: [ { rotulo:"Manhã", inicio:"08:00", fim:"12:00", vagas:2 },
           { rotulo:"Tarde", inicio:"13:00", fim:"17:00", vagas:1, lotadoNaOcorrencia:1 } ]
    }
  },

  /* ---------- MENSAGENS ---------- */
  mensagens: {
    avisoDemo: "Proposta demonstrativa, não oficial — períodos, durações e valores de exemplo, a confirmar com a 676.",
    dicaCalendario: "Estes são os períodos liberados para atendimento (exemplo demonstrativo). Dia apagado é dia sem atendimento; período riscado já lotou.",
    whatsappDireto: "Olá! Vim pela página de agendamento da 676 Estética Automotiva e quero saber mais sobre os serviços.",
    whatsappSemPeriodo: "Olá! Vim pela página de agendamento da 676 Estética Automotiva, mas nenhum período disponível serviu para mim. Podemos combinar outra possibilidade?",
    rodape: "Página demonstrativa de agendamento, feita para apresentação à 676 Estética Automotiva (Alumínio-SP) — não é a página oficial da loja. Serviços retirados do perfil público @676esteticaautomotivaa; períodos, durações e valores são de exemplo e serão confirmados com a loja, assim como o WhatsApp de agendamento. A solicitação só fica garantida após a confirmação da 676 no WhatsApp."
  }
};

/* ================= MOTOR DA PÁGINA (não é dado do cliente) ================= */
var $ = function(s){ return document.querySelector(s); };
function esc(s){ return String(s == null ? "" : s).replace(/[&<>"']/g, function(c){
  return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]; }); }
function svcById(id){ return CONFIG.servicos.filter(function(s){ return s.id === id; })[0]; }
function whatsLink(text){ return "https://wa.me/" + CONFIG.loja.whatsappNumero + "?text=" + encodeURIComponent(text); }
function toMin(hhmm){ var p = hhmm.split(":"); return (+p[0]) * 60 + (+p[1]); }
function fmtHora(min){ var h = Math.floor(min / 60), m = min % 60;
  return h + "h" + (m ? (m < 10 ? "0" : "") + m : ""); }
function fmtPeriodo(p){ return fmtHora(toMin(p.inicio)) + "–" + fmtHora(toMin(p.fim)); }

var DOW = ["domingo","segunda-feira","terça-feira","quarta-feira","quinta-feira","sexta-feira","sábado"];
var DOW_CURTO = ["dom","seg","ter","qua","qui","sex","sáb"];
var MES_CURTO = ["jan","fev","mar","abr","mai","jun","jul","ago","set","out","nov","dez"];
function fmtData(d){
  var dd = d.getDate(), mm = d.getMonth() + 1;
  return (dd < 10 ? "0" : "") + dd + "/" + (mm < 10 ? "0" : "") + mm + "/" + d.getFullYear();
}

/* Monta os próximos dias com os períodos liberados (exemplo do CONFIG). */
function buildStaticDays(){
  var days = [], ocorrencias = {}, hoje = new Date();
  hoje.setHours(0, 0, 0, 0);
  for (var i = 0; i < CONFIG.disponibilidade.diasParaFrente; i++){
    var d = new Date(hoje); d.setDate(hoje.getDate() + i);
    var modelo = CONFIG.disponibilidade.porDiaDaSemana[d.getDay()] || [];
    var periodos = modelo.map(function(p){
      var chave = d.getDay() + "|" + p.inicio;
      ocorrencias[chave] = (ocorrencias[chave] || 0) + 1;
      return {
        rotulo: p.rotulo, inicio: p.inicio, fim: p.fim, vagas: p.vagas,
        lotado: p.lotadoNaOcorrencia === ocorrencias[chave],
        services: ["todos"]
      };
    });
    days.push({ data: d, ehHoje: i === 0, periodos: periodos });
  }
  return days;
}
var DAYS = [];

async function buildDays(){
  var response = await fetch("/api/public/availability?days=" + CONFIG.disponibilidade.diasParaFrente);
  var data = {};
  try { data = await response.json(); } catch (e) {}
  if (!response.ok) throw new Error(data.error || "Não foi possível carregar os horários.");
  var hoje = new Date(); hoje.setHours(0,0,0,0);
  return data.days.map(function(day){
    var date = new Date(day.date + "T00:00:00");
    return {
      data: date,
      ehHoje: day.date === [
        hoje.getFullYear(),
        String(hoje.getMonth()+1).padStart(2,"0"),
        String(hoje.getDate()).padStart(2,"0")
      ].join("-"),
      periodos: day.periods.map(function(period){
        return {
          id: period.id,
          rotulo: "Período",
          inicio: period.start,
          fim: period.end,
          vagas: period.availableSlots,
          lotado: period.availableSlots <= 0,
          starts: period.starts,
          services: period.services
        };
      })
    };
  });
}

async function loadAvailability(){
  try {
    DAYS = await buildDays();
    $("#calHint").textContent = CONFIG.mensagens.dicaCalendario;
  } catch (error) {
    DAYS = buildStaticDays();
    $("#calHint").textContent = "Banco indisponível: exibindo dados de demonstração. " + error.message;
  }
  renderCal();
  renderStarts();
}

var state = {
  servicoId: CONFIG.servicos[0].id,
  veiculo: CONFIG.tiposVeiculo[0],
  diaIdx: null,          // índice em DAYS
  periodoIdx: null,      // índice em DAYS[diaIdx].periodos
  inicioMin: null        // horário de início escolhido, em minutos
};

function selDia(){ return state.diaIdx == null ? null : DAYS[state.diaIdx]; }
function selPeriodo(){
  var d = selDia();
  return (!d || state.periodoIdx == null) ? null : d.periodos[state.periodoIdx];
}

function periodoAceitaServico(periodo){
  return periodo.services.indexOf("todos") !== -1 ||
    periodo.services.indexOf(state.servicoId) !== -1;
}

/* Horários de início que cabem no período para o serviço escolhido. */
function horariosInicio(dia, periodo, servico){
  var ini = toMin(periodo.inicio), fim = toMin(periodo.fim), out = [];
  if (periodo.starts){
    out = periodo.starts.map(toMin);
  } else if (servico.periodoInteiro){
    out.push(ini);
  } else {
    var passo = CONFIG.disponibilidade.intervaloInicioMin;
    for (var t = ini; t + servico.duracaoMin <= fim; t += passo) out.push(t);
  }
  out = out.filter(function(t){ return t + servico.duracaoMin <= fim; });
  if (dia.ehHoje){
    var agora = new Date(), limite = agora.getHours() * 60 + agora.getMinutes()
      + CONFIG.disponibilidade.antecedenciaMinimaMin;
    out = out.filter(function(t){ return t >= limite; });
  }
  return out;
}

/* ---------- render: serviços ---------- */
function renderServicos(){
  $("#svcList").innerHTML = CONFIG.servicos.map(function(s){
    return '<button type="button" class="svc" data-svc="' + s.id + '" aria-pressed="'
      + (state.servicoId === s.id) + '">'
      + "<b>" + esc(s.nome) + "</b>"
      + '<span class="meta">' + esc(s.duracaoTexto) + "<br><b>" + esc(s.preco) + "</b></span>"
      + "<small>" + esc(s.resumo) + "</small></button>";
  }).join("");
  Array.prototype.forEach.call(document.querySelectorAll("[data-svc]"), function(btn){
    btn.addEventListener("click", function(){
      state.servicoId = btn.getAttribute("data-svc");
      /* se o início escolhido não cabe mais no período, limpa só o início */
      var dia = selDia(), per = selPeriodo();
      if (dia && per){
        if (!periodoAceitaServico(per)){
          state.diaIdx = null;
          state.periodoIdx = null;
          state.inicioMin = null;
        } else {
          var validos = horariosInicio(dia, per, svcById(state.servicoId));
          if (validos.indexOf(state.inicioMin) === -1) state.inicioMin = null;
          if (svcById(state.servicoId).periodoInteiro && validos.length) state.inicioMin = validos[0];
        }
      }
      renderServicos(); renderCal(); renderStarts(); updateSummary();
    });
  });
}

/* ---------- render: calendário de períodos ---------- */
function renderCal(){
  $("#cal").innerHTML = DAYS.map(function(dia, di){
    var d = dia.data;
    var head = '<span class="dow">' + DOW_CURTO[d.getDay()] + (dia.ehHoje ? ' · <span class="today-tag">hoje</span>' : "") + "</span>"
      + '<span class="dnum">' + d.getDate() + " <small>" + MES_CURTO[d.getMonth()] + "</small></span>";
    if (!dia.periodos.length){
      return '<div class="day off' + (dia.ehHoje ? " today" : "") + '">' + head
        + '<span class="nope">Sem atendimento</span></div>';
    }
    var periodos = dia.periodos.filter(periodoAceitaServico);
    if (!periodos.length){
      return '<div class="day off' + (dia.ehHoje ? " today" : "") + '">' + head
        + '<span class="nope">Sem atendimento</span></div>';
    }
    var btns = periodos.map(function(p){
      var origIdx = dia.periodos.indexOf(p);
      var sel = state.diaIdx === di && state.periodoIdx === origIdx;
      var validos = horariosInicio(dia, p, svcById(state.servicoId));
      var semHorarioHoje = !p.lotado && dia.ehHoje && !validos.length;
      var bloqueado = p.lotado || semHorarioHoje;
      var vagasTxt = p.lotado ? "Lotado"
        : semHorarioHoje ? "Sem horário p/ hoje"
        : (p.vagas === 1 ? "Última vaga" : p.vagas + " vagas");
      return '<button type="button" class="period" data-dia="' + di + '" data-per="' + origIdx + '"'
        + ' aria-pressed="' + sel + '"' + (bloqueado ? " disabled" : "")
        + ' aria-label="' + esc(DOW[d.getDay()] + ", " + fmtData(d) + ", período da " + p.rotulo.toLowerCase()
          + ", " + fmtPeriodo(p) + ", " + vagasTxt.toLowerCase()) + '">'
        + "<b>" + esc(p.rotulo) + " · " + fmtPeriodo(p) + "</b>"
        + "<small>" + vagasTxt + "</small></button>";
    }).join("");
    return '<div class="day' + (dia.ehHoje ? " today" : "") + '">' + head + btns + "</div>";
  }).join("");
  Array.prototype.forEach.call(document.querySelectorAll(".period:not(:disabled)"), function(btn){
    btn.addEventListener("click", function(){
      state.diaIdx = +btn.getAttribute("data-dia");
      state.periodoIdx = +btn.getAttribute("data-per");
      var validos = horariosInicio(selDia(), selPeriodo(), svcById(state.servicoId));
      state.inicioMin = validos.length ? validos[0] : null;
      renderCal(); renderStarts(); updateSummary();
    });
  });
}

/* ---------- render: horários de início ---------- */
function renderStarts(){
  var dia = selDia(), per = selPeriodo(), svc = svcById(state.servicoId);
  var hint = $("#startsHint"), box = $("#startPick");
  if (!dia || !per){
    hint.textContent = "Escolha um período no calendário para ver os horários de início.";
    box.innerHTML = "";
    return;
  }
  var validos = horariosInicio(dia, per, svc);
  var quando = DOW[dia.data.getDay()] + ", " + fmtData(dia.data)
    + " · " + per.rotulo.toLowerCase() + " (" + fmtPeriodo(per) + ")";
  if (!validos.length){
    hint.innerHTML = "<b>" + esc(quando) + "</b> — "
      + (dia.ehHoje
        ? "não há mais horários de início disponíveis hoje para este serviço."
        : "este serviço não cabe neste período.")
      + " Escolha outro período no calendário.";
    box.innerHTML = "";
    return;
  }
  hint.innerHTML = "<b>" + esc(quando) + "</b> — "
    + (svc.periodoInteiro
      ? "serviço longo: escolha o horário inicial; a entrega é combinada na confirmação."
      : "a que horas você quer começar? (duração estimada: " + esc(svc.duracaoTexto.replace(" (exemplo)", "")) + ")");
  box.innerHTML = validos.map(function(t){
    return '<button type="button" data-start="' + t + '" aria-pressed="' + (state.inicioMin === t) + '">'
      + fmtHora(t) + "</button>";
  }).join("");
  Array.prototype.forEach.call(box.querySelectorAll("[data-start]"), function(btn){
    btn.addEventListener("click", function(){
      state.inicioMin = +btn.getAttribute("data-start");
      renderStarts(); updateSummary();
    });
  });
}

/* ---------- render: tipo de veículo ---------- */
function renderVeiculos(){
  $("#vehicleTypes").innerHTML = CONFIG.tiposVeiculo.map(function(t){
    return '<button type="button" data-veh="' + esc(t) + '" aria-pressed="'
      + (state.veiculo === t) + '">' + esc(t) + "</button>";
  }).join("");
  Array.prototype.forEach.call(document.querySelectorAll("[data-veh]"), function(btn){
    btn.addEventListener("click", function(){
      state.veiculo = btn.getAttribute("data-veh");
      renderVeiculos(); updateSummary();
    });
  });
}

/* ---------- resumo ao vivo + mensagem ---------- */
function dados(){
  return {
    servico: svcById(state.servicoId),
    dia: selDia(), periodo: selPeriodo(), inicioMin: state.inicioMin,
    veiculo: state.veiculo,
    modelo: $("#fModel").value.trim(),
    placa: $("#fPlate").value.trim().toUpperCase(),
    nome: $("#fName").value.trim(),
    telefone: $("#fPhone").value.trim(),
    obs: $("#fNotes").value.trim()
  };
}
function linhaDia(d){
  if (!d.dia || !d.periodo) return null;
  return DOW[d.dia.data.getDay()] + ", " + fmtData(d.dia.data);
}
function updateSummary(){
  var d = dados();
  var rows = [
    ["Serviço", d.servico.nome],
    ["Duração estimada", d.servico.duracaoTexto],
    ["Valor", d.servico.preco],
    ["Dia", linhaDia(d)],
    ["Período", d.periodo ? d.periodo.rotulo + " · " + fmtPeriodo(d.periodo) : null],
    ["Início", d.inicioMin == null ? null : fmtHora(d.inicioMin)],
    ["Veículo", d.modelo ? d.veiculo + " · " + d.modelo : null, "a informar"],
    ["Placa", d.placa || null, "opcional"],
    ["Nome", d.nome || null, "a informar"],
    ["WhatsApp", d.telefone || null, "a informar"]
  ];
  $("#summaryList").innerHTML = rows.map(function(r){
    return '<div class="row"><dt>' + r[0] + '</dt><dd class="'
      + (r[1] ? "" : "pending") + '">' + esc(r[1] || r[2] || "a escolher") + "</dd></div>";
  }).join("");
  $("#barTitle").textContent = d.dia && d.periodo
    ? DOW_CURTO[d.dia.data.getDay()] + " " + fmtData(d.dia.data).slice(0, 5)
      + " · " + (d.inicioMin == null ? fmtPeriodo(d.periodo) : fmtHora(d.inicioMin))
    : "Escolha um período";
  $("#barSub").textContent = d.servico.nome + " · " + d.servico.preco.toLowerCase();
}
function montarMensagem(d){
  var linhas = [
    "Olá, " + CONFIG.marca.nome + "! Quero solicitar um agendamento pela página de agendamento.",
    "",
    "Serviço: " + d.servico.nome + " (" + d.servico.duracaoTexto + ")",
    "Dia: " + linhaDia(d),
    "Período: " + d.periodo.rotulo + " (" + fmtPeriodo(d.periodo) + ") · Início: " + fmtHora(d.inicioMin),
    "Veículo: " + d.veiculo + " — " + d.modelo + (d.placa ? " · Placa: " + d.placa : ""),
    "Nome: " + d.nome,
    "Meu WhatsApp: " + d.telefone
  ];
  if (d.obs) linhas.push("Observações: " + d.obs);
  linhas.push("", "Valor a consultar. Aguardo a confirmação de vocês para o horário ficar reservado. Obrigado!");
  return linhas.join("\n");
}

/* ---------- validação e envio ---------- */
function validar(){
  var d = dados(), faltas = [];
  ["fModel","fName","fPhone"].forEach(function(id){ $("#" + id).classList.remove("invalid"); });
  if (!d.dia || !d.periodo) faltas.push("escolher um dia e período disponíveis");
  else if (d.inicioMin == null) faltas.push("escolher o horário de início");
  if (!d.modelo){ faltas.push("informar o modelo do veículo"); $("#fModel").classList.add("invalid"); }
  if (!d.nome){ faltas.push("informar seu nome"); $("#fName").classList.add("invalid"); }
  if (d.telefone.replace(/\D/g, "").length < 10){
    faltas.push("informar seu WhatsApp com DDD"); $("#fPhone").classList.add("invalid");
  }
  return faltas;
}
function mostrarErro(faltas){
  var box = $("#errBox");
  if (!faltas.length){ box.className = "err"; box.textContent = ""; return; }
  box.textContent = "Falta " + faltas.join(", ") + " para enviar a solicitação.";
  box.className = "err show";
  box.scrollIntoView({ behavior: "smooth", block: "center" });
}
async function enviar(){
  var faltas = validar();
  mostrarErro(faltas);
  if (faltas.length) return;
  var d = dados(), msg = montarMensagem(d), link = whatsLink(msg);
  var popup = window.open("", "_blank");
  if (!popup){
    mostrarErro(["permitir pop-ups para abrir o WhatsApp"]);
    return;
  }
  try {
    var response = await fetch("/api/appointments", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        date: [
          d.dia.data.getFullYear(),
          String(d.dia.data.getMonth()+1).padStart(2,"0"),
          String(d.dia.data.getDate()).padStart(2,"0")
        ].join("-"),
        time: String(Math.floor(d.inicioMin / 60)).padStart(2, "0") + ":" +
          String(d.inicioMin % 60).padStart(2, "0"),
        service: d.servico.id,
        client: d.nome,
        whatsapp: d.telefone,
        vehicle: d.veiculo + " — " + d.modelo,
        plate: d.placa,
        observations: d.obs
      })
    });
    var result = {};
    try { result = await response.json(); } catch (e) {}
    if (!response.ok) throw new Error(result.error || "Não foi possível salvar o agendamento.");
  } catch (error) {
    popup.close();
    mostrarErro([error.message]);
    return;
  }
  $("#successWhats").href = link;
  $("#successText").textContent = d.nome.split(" ")[0] + ", sua solicitação de "
    + d.servico.nome.toLowerCase() + " para " + linhaDia(d) + ", às " + fmtHora(d.inicioMin)
    + ", foi montada para o WhatsApp da loja (" + CONFIG.loja.whatsappExibicao + ").";
  $("#successBox").className = "success show";
  popup.location.href = link;
  $("#successBox").scrollIntoView({ behavior: "smooth", block: "center" });
}

/* ---------- máscaras leves ---------- */
$("#fPhone").addEventListener("input", function(){
  var n = this.value.replace(/\D/g, "").slice(0, 11);
  if (n.length > 6) this.value = "(" + n.slice(0, 2) + ") " + n.slice(2, n.length - 4) + "-" + n.slice(-4);
  else if (n.length > 2) this.value = "(" + n.slice(0, 2) + ") " + n.slice(2);
  else if (n.length) this.value = "(" + n;
  else this.value = "";
  updateSummary();
});
["fModel","fPlate","fName","fNotes"].forEach(function(id){
  $("#" + id).addEventListener("input", updateSummary);
});
$("#sendBtn").addEventListener("click", enviar);
$("#barSendBtn").addEventListener("click", enviar);
$("#bookForm").addEventListener("submit", function(e){ e.preventDefault(); enviar(); });
$("#copyBtn").addEventListener("click", function(){
  var faltas = validar();
  mostrarErro(faltas);
  if (faltas.length) return;
  var msg = montarMensagem(dados());
  function done(){
    $("#copiedMsg").className = "copied show";
    setTimeout(function(){ $("#copiedMsg").className = "copied"; }, 4000);
  }
  if (navigator.clipboard && navigator.clipboard.writeText){
    navigator.clipboard.writeText(msg).then(done, function(){ fallbackCopy(msg); done(); });
  } else { fallbackCopy(msg); done(); }
});
function fallbackCopy(text){
  var ta = document.createElement("textarea");
  ta.value = text; ta.style.position = "fixed"; ta.style.opacity = "0";
  document.body.appendChild(ta); ta.select();
  try { document.execCommand("copy"); } catch (e) {}
  document.body.removeChild(ta);
}
$("#againBtn").addEventListener("click", function(){
  $("#successBox").className = "success";
  state.diaIdx = null; state.periodoIdx = null; state.inicioMin = null;
  renderCal(); renderStarts(); updateSummary();
  document.querySelector("main").scrollIntoView({ behavior: "smooth" });
});

/* ---------- textos e links vindos do CONFIG ---------- */
document.documentElement.style.setProperty("--accent", CONFIG.marca.corDestaque);
$("#brandName").textContent = CONFIG.marca.nomeCurto;
$("#footBrand").textContent = CONFIG.marca.nome;
$("#calHint").textContent = CONFIG.mensagens.dicaCalendario;
$("#footFine").textContent = CONFIG.mensagens.rodape;
["vitrineLinkTop","vitrineLinkHelp","vitrineLinkFoot"].forEach(function(id){
  $("#" + id).href = CONFIG.links.vitrine;
});
$("#instaLink").href = CONFIG.loja.instagram;
$("#instaLink").textContent = "Instagram " + CONFIG.loja.instagramHandle;
$("#helpWhats").href = whatsLink(CONFIG.mensagens.whatsappSemPeriodo);
$("#footWhats").href = whatsLink(CONFIG.mensagens.whatsappDireto);

renderServicos();
renderVeiculos();
updateSummary();
loadAvailability();

/* ---------- rastreamento de cliques e captura rápida de leads ---------- */
function trackEvent(eventType, source, service){
  try {
    var payload = JSON.stringify({ eventType: eventType, source: source, service: service || state.servicoId || "" });
    if (navigator.sendBeacon){
      navigator.sendBeacon("/api/public/events", new Blob([payload], { type: "application/json" }));
    } else {
      fetch("/api/public/events", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: payload, keepalive: true
      }).catch(function(){});
    }
  } catch (e) {}
}

function captureDraftLeadIfFilled(source){
  var name = $("#fName").value.trim();
  var phone = $("#fPhone").value.trim();
  if (!name || phone.replace(/\D/g, "").length < 10) return;
  try {
    var payload = JSON.stringify({
      name: name,
      whatsapp: phone,
      vehicle: $("#fModel").value.trim() ? (state.veiculo + " — " + $("#fModel").value.trim()) : "",
      plate: $("#fPlate").value.trim().toUpperCase(),
      interest: state.servicoId,
      source: source,
      optInPromo: true
    });
    if (navigator.sendBeacon){
      navigator.sendBeacon("/api/public/leads", new Blob([payload], { type: "application/json" }));
    } else {
      fetch("/api/public/leads", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: payload, keepalive: true
      }).catch(function(){});
    }
  } catch (e) {}
}

$("#helpWhats").addEventListener("click", function(){
  trackEvent("whatsapp_click", "agendamento-sem-horario", state.servicoId);
  captureDraftLeadIfFilled("whatsapp-sem-horario");
});
$("#footWhats").addEventListener("click", function(){
  trackEvent("whatsapp_click", "rodape-agendamento", state.servicoId);
  captureDraftLeadIfFilled("whatsapp-agendamento");
});

(function initLeadMiniForm(){
  var form = $("#leadMiniForm");
  if (!form) return;
  var phone = $("#leadMiniPhone");
  phone.addEventListener("input", function(){
    var n = this.value.replace(/\D/g, "").slice(0, 11);
    if (n.length > 6) this.value = "(" + n.slice(0, 2) + ") " + n.slice(2, n.length - 4) + "-" + n.slice(-4);
    else if (n.length > 2) this.value = "(" + n.slice(0, 2) + ") " + n.slice(2);
    else if (n.length) this.value = "(" + n;
    else this.value = "";
  });
  form.addEventListener("submit", async function(e){
    e.preventDefault();
    var msg = $("#leadMiniMsg"), btn = $("#leadMiniBtn");
    msg.className = "lead-mini-msg";
    var name = $("#leadMiniName").value.trim() || $("#fName").value.trim();
    var whatsapp = phone.value.trim() || $("#fPhone").value.trim();
    if (!name){
      msg.textContent = "Informe seu nome.";
      msg.classList.add("err");
      $("#leadMiniName").focus();
      return;
    }
    if (whatsapp.replace(/\D/g, "").length < 10){
      msg.textContent = "Informe seu WhatsApp com DDD.";
      msg.classList.add("err");
      phone.focus();
      return;
    }
    btn.disabled = true;
    msg.textContent = "Salvando...";
    try {
      var res = await fetch("/api/public/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name,
          whatsapp: whatsapp,
          vehicle: $("#fModel").value.trim() ? (state.veiculo + " — " + $("#fModel").value.trim()) : "",
          plate: $("#fPlate").value.trim().toUpperCase(),
          interest: state.servicoId,
          source: "formulario-promo",
          optInPromo: $("#leadMiniOptIn").checked
        })
      });
      var data = {};
      try { data = await res.json(); } catch (err) {}
      if (!res.ok) throw new Error(data.error || "Não foi possível salvar agora.");
      msg.textContent = "Contato salvo! Avisaremos assim que abrir vaga ou promoção.";
      trackEvent("promo_click", "agendamento", state.servicoId);
      form.reset();
      $("#leadMiniOptIn").checked = true;
    } catch (err) {
      msg.textContent = err.message;
      msg.classList.add("err");
    } finally {
      btn.disabled = false;
    }
  });
})();
