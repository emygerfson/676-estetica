/* =====================================================================
   DASHBOARD 676 ESTÉTICA AUTOMOTIVA
   Leads, Remarketing no WhatsApp e Diagnóstico de Saúde do Negócio
   ===================================================================== */
var LOJA_NOME = "676 Estética Automotiva";
var SESSION_PIN_KEY = "676_admin_pin";

var SERVICOS = {
  "lavagem-simples":   "Lavagem simples",
  "lavagem-completa":  "Lavagem completa",
  "lavagem-detalhada": "Lavagem detalhada",
  "higienizacao":      "Higienização interna",
  "insulfilm":         "Insulfilm e películas",
  "cristalizacao":     "Cristalização",
  "polimento":         "Polimento",
  "vitrificacao":      "Vitrificação",
  "promocoes-gerais":  "Promoções em geral"
};

var ORIGENS = {
  "agendamento":          "Agendamento",
  "formulario-promo":     "Lista VIP / Promo",
  "whatsapp-sem-horario": "WhatsApp (sem horário)",
  "whatsapp-agendamento": "WhatsApp (agendamento)",
  "whatsapp-vitrine":     "WhatsApp (vitrine)",
  "manual":               "Manual"
};

var ETAPAS = {
  novo:       "Novo lead",
  contatado:  "Contatado",
  agendado:   "Agendado",
  cliente:    "Cliente",
  recorrente: "Recorrente",
  inativo:    "Inativo",
  perdido:    "Perdido"
};

var TEMPLATES_PROMO = {
  resgate: "Olá, {nome}! Vi que você demonstrou interesse em {servico} aqui na {loja}. Conseguimos liberar uma condição especial essa semana para cuidar do seu {veiculo}. Quer que eu veja um horário pra você?",
  retorno: "Oi, {nome}! Tudo bem? Já faz um tempinho desde o último atendimento do seu {veiculo} na {loja}. Que tal agendar uma manutenção para manter o brilho em dia? Tenho horários especiais nesta semana!",
  promo:   "Olá, {nome}! Passando para te avisar em primeira mão: estamos com promoção do mês em {servico} na {loja}! Vagas limitadas. Me responde aqui se quiser garantir a sua!",
  vaga:    "Oi, {nome}! Abriu uma vaga na agenda da {loja} para {servico}. Se você estava esperando um horário, consigo reservar pra você agora. Bora agendar?"
};

var API_PIN = "";
var DATA = {
  periodos: [], folgas: {}, agendamentos: [], leads: [], events: [],
  config: {
    servicePrices: {}, metaMensalFaturamento: 5000,
    diasRetornoLembrete: 30, diasSemPromo: 15
  }
};
var UI = {
  tab: "overview",
  days: 30,
  seg: "todos",
  editingLeadId: null,
  activeTpl: "resgate"
};

var $ = function(id){ return document.getElementById(id); };
function esc(s){
  return String(s == null ? "" : s).replace(/[&<>"']/g, function(c){
    return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c];
  });
}
function fmtBRL(v){
  return "R$ " + Number(v || 0).toLocaleString("pt-BR", { minimumFractionDigits: 0, maximumFractionDigits: 0 });
}
function fmtPct(v){ return Math.round(v) + "%"; }
function serviceLabel(id){ return SERVICOS[id] || id || "Estética automotiva"; }
function sourceLabel(id){ return ORIGENS[id] || id || "Outro"; }
function stageLabel(id){ return ETAPAS[id] || id || "Novo"; }
function normalizeDigits(v){
  var d = String(v || "").replace(/\D/g, "");
  if ((d.length === 12 || d.length === 13) && d.startsWith("55")) d = d.slice(2);
  return d;
}
function daysSince(iso){
  if (!iso) return null;
  var t = new Date(iso).getTime();
  if (Number.isNaN(t)) return null;
  return Math.max(0, Math.floor((Date.now() - t) / 86400000));
}
function fmtDateBr(iso){
  if (!iso) return "—";
  var d = new Date(iso.length === 10 ? iso + "T00:00:00" : iso);
  if (Number.isNaN(d.getTime())) return iso;
  return String(d.getDate()).padStart(2, "0") + "/" + String(d.getMonth() + 1).padStart(2, "0") + "/" + String(d.getFullYear()).slice(2);
}
function toast(msg){
  var t = $("toast"); t.textContent = msg; t.classList.add("show");
  clearTimeout(t._h); t._h = setTimeout(function(){ t.classList.remove("show"); }, 3800);
}
function apptValue(a){
  if (a.price != null && Number.isFinite(Number(a.price))) return Number(a.price);
  return Number((DATA.config.servicePrices && DATA.config.servicePrices[a.service]) || 120);
}
function parseApptDate(a){
  return new Date(a.date + "T" + (a.time || "12:00") + ":00");
}
function parseLeadDate(l){
  return new Date(l.createdAt || l.lastContactAt || Date.now());
}

/* ---------------- API ---------------- */
async function apiRequest(path, options){
  options = options || {};
  var headers = Object.assign({}, options.headers || {}, {
    "Content-Type": "application/json",
    "x-admin-pin": API_PIN
  });
  var res = await fetch(path, Object.assign({}, options, { headers: headers }));
  var data = {};
  try { data = await res.json(); } catch (e) {}
  if (!res.ok) throw new Error(data.error || "Erro ao acessar o servidor.");
  return data;
}

async function loadDashboard(){
  DATA = await apiRequest("/api/admin/dashboard");
  if (!DATA.config) DATA.config = { servicePrices: {}, metaMensalFaturamento: 5000, diasRetornoLembrete: 30, diasSemPromo: 15 };
  renderAll();
}

/* ---------------- PIN ---------------- */
var pin = "";
(function initKeypad(){
  var teclas = ["1","2","3","4","5","6","7","8","9","limpar","0","apagar"];
  $("keypad").innerHTML = teclas.map(function(t){
    if (t === "limpar") return '<button type="button" class="key-action" data-key="limpar">Limpar</button>';
    if (t === "apagar") return '<button type="button" class="key-action" data-key="apagar" aria-label="Apagar">⌫</button>';
    return '<button type="button" data-key="' + t + '">' + t + '</button>';
  }).join("");
  $("keypad").addEventListener("click", function(e){
    var k = e.target.getAttribute("data-key"); if (!k) return;
    if (k === "limpar") pin = "";
    else if (k === "apagar") pin = pin.slice(0, -1);
    else if (pin.length < 4) pin += k;
    updateDots();
    if (pin.length === 4) setTimeout(tryLogin, 160);
  });
  $("pinEnter").addEventListener("click", tryLogin);
  document.addEventListener("keydown", function(e){
    if ($("app").style.display === "block") return;
    if (/^[0-9]$/.test(e.key) && pin.length < 4){ pin += e.key; updateDots(); if (pin.length === 4) setTimeout(tryLogin, 160); }
    if (e.key === "Backspace"){ pin = pin.slice(0, -1); updateDots(); }
    if (e.key === "Enter") tryLogin();
  });
})();

function updateDots(){
  var dots = $("pinDots").children;
  for (var i = 0; i < dots.length; i++) dots[i].className = i < pin.length ? "on" : "";
  $("pinError").textContent = "";
}

async function tryLogin(silentPin){
  var candidate = typeof silentPin === "string" ? silentPin : pin;
  if (!candidate){
    $("pinError").textContent = "Digite o PIN configurado no servidor.";
    return;
  }
  try {
    var res = await fetch("/api/admin/login", {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-admin-pin": candidate }
    });
    var data = {};
    try { data = await res.json(); } catch (e) {}
    if (!res.ok) throw new Error(data.error || "PIN inválido.");
    API_PIN = candidate;
    try { sessionStorage.setItem(SESSION_PIN_KEY, candidate); } catch (e) {}
    await loadDashboard();
    $("pinScreen").style.display = "none";
    $("app").style.display = "block";
    initApp();
  } catch (err) {
    if (typeof silentPin === "string") {
      try { sessionStorage.removeItem(SESSION_PIN_KEY); } catch (e) {}
      return;
    }
    $("pinError").textContent = err.message;
    var card = $("pinCard"); card.classList.remove("shake"); void card.offsetWidth; card.classList.add("shake");
    pin = ""; updateDots();
  }
}

$("btnLogout").addEventListener("click", function(){
  API_PIN = "";
  try { sessionStorage.removeItem(SESSION_PIN_KEY); } catch (e) {}
  $("app").style.display = "none";
  $("pinScreen").style.display = "grid";
  pin = ""; updateDots();
});

/* ---------------- App init ---------------- */
var appReady = false;
function initApp(){
  if (appReady) return;
  appReady = true;

  // Populate service selects
  var svcOpts = Object.keys(SERVICOS).map(function(id){
    return '<option value="' + esc(id) + '">' + esc(SERVICOS[id]) + '</option>';
  }).join("");
  $("leadServiceFilter").innerHTML = '<option value="">Todos os serviços</option>' + svcOpts;
  $("lfInterest").innerHTML = '<option value="">Não informado</option>' + svcOpts;

  // Default promo template
  $("promoMessage").value = TEMPLATES_PROMO.resgate;
  markActiveTemplate("resgate");
  updatePromoPreview();

  // Tabs
  Array.prototype.forEach.call(document.querySelectorAll(".dash-tab"), function(btn){
    btn.addEventListener("click", function(){ switchTab(btn.getAttribute("data-tab")); });
  });

  // Period pills
  Array.prototype.forEach.call(document.querySelectorAll(".pill-btn"), function(btn){
    btn.addEventListener("click", function(){
      UI.days = Number(btn.getAttribute("data-days"));
      Array.prototype.forEach.call(document.querySelectorAll(".pill-btn"), function(b){
        b.setAttribute("aria-pressed", b === btn ? "true" : "false");
      });
      renderOverview();
    });
  });

  // Segment chips
  Array.prototype.forEach.call(document.querySelectorAll(".seg-chip"), function(btn){
    btn.addEventListener("click", function(){
      UI.seg = btn.getAttribute("data-seg");
      Array.prototype.forEach.call(document.querySelectorAll(".seg-chip"), function(b){
        b.setAttribute("aria-pressed", b === btn ? "true" : "false");
      });
      renderLeads();
    });
  });

  // Template buttons
  Array.prototype.forEach.call(document.querySelectorAll(".tpl-btn"), function(btn){
    btn.addEventListener("click", function(){
      var key = btn.getAttribute("data-tpl");
      UI.activeTpl = key;
      $("promoMessage").value = TEMPLATES_PROMO[key] || "";
      markActiveTemplate(key);
      updatePromoPreview();
    });
  });

  $("promoMessage").addEventListener("input", updatePromoPreview);
  $("leadSearch").addEventListener("input", renderLeads);
  $("leadServiceFilter").addEventListener("change", renderLeads);
  $("leadSourceFilter").addEventListener("change", renderLeads);

  $("btnRefresh").addEventListener("click", async function(){
    try { await loadDashboard(); toast("Dados atualizados!"); }
    catch (err) { toast(err.message); }
  });

  $("btnSyncLeads").addEventListener("click", syncLeadsFromAppointments);
  $("btnNewLead").addEventListener("click", function(){ openLeadModal(null); });
  $("btnCopyPhones").addEventListener("click", copyFilteredPhones);
  $("btnExportCsv").addEventListener("click", exportFilteredCsv);

  // Phone mask in modal
  $("lfPhone").addEventListener("input", function(){
    var n = this.value.replace(/\D/g, "").slice(0, 11);
    if (n.length > 6) this.value = "(" + n.slice(0, 2) + ") " + n.slice(2, n.length - 4) + "-" + n.slice(-4);
    else if (n.length > 2) this.value = "(" + n.slice(0, 2) + ") " + n.slice(2);
    else if (n.length) this.value = "(" + n;
    else this.value = "";
  });

  $("leadModalClose").addEventListener("click", closeLeadModal);
  $("leadModalCancel").addEventListener("click", closeLeadModal);
  $("leadModalBack").addEventListener("click", function(e){ if (e.target === $("leadModalBack")) closeLeadModal(); });
  $("leadForm").addEventListener("submit", saveLeadForm);
  $("configForm").addEventListener("submit", saveConfigForm);

  document.addEventListener("keydown", function(e){
    if (e.key === "Escape") closeLeadModal();
  });

  renderAll();
}

function switchTab(tab, seg, tpl){
  UI.tab = tab;
  $("tabOverview").hidden = tab !== "overview";
  $("tabLeads").hidden = tab !== "leads";
  $("tabSettings").hidden = tab !== "settings";
  Array.prototype.forEach.call(document.querySelectorAll(".dash-tab"), function(b){
    b.setAttribute("aria-pressed", b.getAttribute("data-tab") === tab ? "true" : "false");
  });
  if (seg){
    UI.seg = seg;
    Array.prototype.forEach.call(document.querySelectorAll(".seg-chip"), function(b){
      b.setAttribute("aria-pressed", b.getAttribute("data-seg") === seg ? "true" : "false");
    });
  }
  if (tpl && TEMPLATES_PROMO[tpl]){
    UI.activeTpl = tpl;
    $("promoMessage").value = TEMPLATES_PROMO[tpl];
    markActiveTemplate(tpl);
    updatePromoPreview();
  }
  if (tab === "leads") renderLeads();
  if (tab === "settings") renderSettings();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function markActiveTemplate(key){
  Array.prototype.forEach.call(document.querySelectorAll(".tpl-btn"), function(b){
    b.classList.toggle("active", b.getAttribute("data-tpl") === key);
  });
}

function renderAll(){
  renderOverview();
  renderLeads();
  renderSettings();
}

/* ---------------- Cálculo de Métricas e Saúde ---------------- */
function computeMetrics(days){
  var now = new Date();
  var endMs = now.getTime() + 86400000; // inclui hoje inteiro
  var startMs = days > 0 ? now.getTime() - days * 86400000 : 0;
  var prevStartMs = days > 0 ? startMs - days * 86400000 : 0;

  function inRange(dateObj, a, b){
    var ms = dateObj.getTime();
    return !Number.isNaN(ms) && ms >= a && ms < b;
  }

  var appts = DATA.agendamentos.filter(function(a){ return days === 0 || inRange(parseApptDate(a), startMs, endMs); });
  var prevAppts = days > 0 ? DATA.agendamentos.filter(function(a){ return inRange(parseApptDate(a), prevStartMs, startMs); }) : [];

  var leads = DATA.leads.filter(function(l){ return days === 0 || inRange(parseLeadDate(l), startMs, endMs); });
  var prevLeads = days > 0 ? DATA.leads.filter(function(l){ return inRange(parseLeadDate(l), prevStartMs, startMs); }) : [];

  var events = DATA.events.filter(function(ev){ return days === 0 || inRange(new Date(ev.createdAt), startMs, endMs); });
  var waClicks = events.filter(function(ev){ return ev.eventType === "whatsapp_click"; }).length;

  var totalAppts = appts.length;
  var canceled = appts.filter(function(a){ return a.status === "cancelado"; });
  var active = appts.filter(function(a){ return a.status !== "cancelado"; });
  var confirmedOrMore = appts.filter(function(a){ return ["confirmado","em-servico","pronto","entregue"].indexOf(a.status) !== -1; });
  var delivered = appts.filter(function(a){ return a.status === "entregue"; });
  var pipeline = appts.filter(function(a){ return ["confirmado","em-servico","pronto"].indexOf(a.status) !== -1; });

  var revenueRealized = delivered.reduce(function(sum, a){ return sum + apptValue(a); }, 0);
  var revenuePipeline = pipeline.reduce(function(sum, a){ return sum + apptValue(a); }, 0);
  var revenueLost = canceled.reduce(function(sum, a){ return sum + apptValue(a); }, 0);
  var avgTicket = delivered.length ? revenueRealized / delivered.length : (active.length ? active.reduce(function(s, a){ return s + apptValue(a); }, 0) / active.length : 0);

  var prevRevenue = prevAppts.filter(function(a){ return a.status === "entregue"; }).reduce(function(s, a){ return s + apptValue(a); }, 0);

  // Vagas abertas no período (desconsidera dias marcados como folga)
  var periodsInRange = DATA.periodos.filter(function(p){
    if (DATA.folgas && DATA.folgas[p.date]) return false;
    return days === 0 || inRange(new Date(p.date + "T12:00:00"), startMs, endMs);
  });
  var totalSlots = periodsInRange.reduce(function(s, p){ return s + Number(p.slots || 0); }, 0);
  var occupancy = totalSlots > 0 ? Math.min(100, (active.length / totalSlots) * 100) : 0;

  // Taxa de conversão (confirmados+ / total de solicitações; e base de leads)
  var convSolicitacoes = totalAppts > 0 ? (confirmedOrMore.length / totalAppts) * 100 : 0;
  var cancelRate = totalAppts > 0 ? (canceled.length / totalAppts) * 100 : 0;

  // Recorrência geral (clientes com 2+ agendamentos ativos no histórico)
  var byPhoneAll = {};
  DATA.agendamentos.forEach(function(a){
    if (a.status === "cancelado") return;
    var p = normalizeDigits(a.whatsapp);
    if (p.length < 10) return;
    byPhoneAll[p] = (byPhoneAll[p] || 0) + 1;
  });
  var uniqueCustomers = Object.keys(byPhoneAll).length;
  var returningCustomers = Object.keys(byPhoneAll).filter(function(p){ return byPhoneAll[p] >= 2; }).length;
  var retentionRate = uniqueCustomers > 0 ? (returningCustomers / uniqueCustomers) * 100 : 0;

  // Contagens para remarketing
  var diasRetorno = Number(DATA.config.diasRetornoLembrete || 30);
  var unbookedLeads = DATA.leads.filter(function(l){ return ["novo","contatado","perdido"].indexOf(l.stage) !== -1; });
  var returnLeads = DATA.leads.filter(function(l){
    var ds = daysSince(l.lastContactAt);
    return ["cliente","recorrente","inativo"].indexOf(l.stage) !== -1 && ds != null && ds >= diasRetorno;
  });
  var diasSemPromo = Number(DATA.config.diasSemPromo || 15);
  var promoReadyLeads = DATA.leads.filter(function(l){
    if (!l.optInPromo) return false;
    var dp = daysSince(l.lastPromoAt);
    return dp === null || dp >= diasSemPromo;
  });

  // Score ponderado 0–100 (4 pilares)
  var hasData = totalAppts > 0 || totalSlots > 0 || DATA.leads.length > 0;
  var sOcc = totalSlots > 0 ? Math.min(100, (occupancy / 65) * 100) : 50;
  var sConv = totalAppts > 0 ? Math.min(100, (convSolicitacoes / 75) * 100) : 50;
  var sCancel = totalAppts > 0 ? Math.max(0, Math.min(100, ((30 - cancelRate) / 25) * 100)) : 70;
  var sRet = uniqueCustomers > 0 ? Math.min(100, (retentionRate / 25) * 100) : 40;
  var score = hasData ? Math.round(sOcc * 0.30 + sConv * 0.25 + sCancel * 0.20 + sRet * 0.25) : 0;

  return {
    days: days, appts: appts, prevAppts: prevAppts, leads: leads, prevLeads: prevLeads,
    events: events, waClicks: waClicks, totalAppts: totalAppts, active: active,
    canceled: canceled, confirmedOrMore: confirmedOrMore, delivered: delivered,
    pipeline: pipeline, revenueRealized: revenueRealized, revenuePipeline: revenuePipeline,
    revenueLost: revenueLost, prevRevenue: prevRevenue, avgTicket: avgTicket,
    totalSlots: totalSlots, occupancy: occupancy, convSolicitacoes: convSolicitacoes,
    cancelRate: cancelRate, uniqueCustomers: uniqueCustomers,
    returningCustomers: returningCustomers, retentionRate: retentionRate,
    unbookedLeads: unbookedLeads, returnLeads: returnLeads, promoReadyLeads: promoReadyLeads,
    hasData: hasData, score: score,
    pillars: { occ: Math.round(sOcc), conv: Math.round(sConv), cancel: Math.round(sCancel), ret: Math.round(sRet) }
  };
}

function deltaHtml(curr, prev, suffix){
  suffix = suffix || "";
  if (UI.days === 0) return '<span class="kpi-delta d-flat">Visão histórica completa</span>';
  if (prev === 0 && curr === 0) return '<span class="kpi-delta d-flat">Sem variação</span>';
  if (prev === 0) return '<span class="kpi-delta d-up">↑ Novo no período</span>';
  var pct = Math.round(((curr - prev) / prev) * 100);
  if (pct === 0) return '<span class="kpi-delta d-flat">Estável vs. anterior</span>';
  var cls = pct > 0 ? "d-up" : "d-down";
  return '<span class="kpi-delta ' + cls + '">' + (pct > 0 ? "↑ +" : "↓ ") + pct + "%" + suffix + " vs. anterior</span>";
}

function renderOverview(){
  var m = computeMetrics(UI.days);
  var color = !m.hasData ? "#9db0bf" : m.score >= 72 ? "#4fd08a" : m.score >= 48 ? "#f2b84b" : "#ff8a7a";
  var badgeCls = !m.hasData ? "hb-warn" : m.score >= 72 ? "hb-good" : m.score >= 48 ? "hb-warn" : "hb-bad";
  var badgeTxt = !m.hasData ? "Coletando dados" : m.score >= 72 ? "Indo muito bem" : m.score >= 48 ? "Atenção" : "Alerta crítico";
  var circ = 2 * Math.PI * 58;
  var offset = circ * (1 - (m.score / 100));

  $("healthGauge").innerHTML =
    '<svg viewBox="0 0 150 150" aria-hidden="true">' +
      '<circle cx="75" cy="75" r="58" fill="none" stroke="rgba(128,144,160,.2)" stroke-width="14"/>' +
      '<circle cx="75" cy="75" r="58" fill="none" stroke="' + color + '" stroke-width="14" stroke-linecap="round" ' +
        'stroke-dasharray="' + circ.toFixed(1) + '" stroke-dashoffset="' + offset.toFixed(1) + '" transform="rotate(-90 75 75)"/>' +
      '<text x="75" y="72" text-anchor="middle" fill="currentColor" font-family="Barlow Condensed" font-size="40" font-weight="700">' + (m.hasData ? m.score : "—") + '</text>' +
      '<text x="75" y="94" text-anchor="middle" fill="#9db0bf" font-family="Barlow" font-size="11" font-weight="700" letter-spacing="1.2">SAÚDE / 100</text>' +
    '</svg>';

  $("healthBadge").className = "health-badge " + badgeCls;
  $("healthBadge").textContent = badgeTxt;
  $("healthTitle").textContent = !m.hasData
    ? "Comece a registrar dados"
    : m.score >= 72 ? "Seu negócio está saudável!"
    : m.score >= 48 ? "Há oportunidades claras de melhoria"
    : "Hora de agir para recuperar vendas";
  $("healthSummary").textContent = !m.hasData
    ? "Assim que entrarem os primeiros agendamentos, leads e cliques no WhatsApp, o score de 0 a 100 é calculado automaticamente combinando ocupação, conversão, cancelamentos e retorno de clientes."
    : m.score >= 72
      ? "Sua agenda, conversão e retenção estão em bom ritmo. Continue mantendo contato com os clientes antigos para sustentar o crescimento."
      : m.score >= 48
        ? "O negócio está rodando, mas existem pontos segurando o faturamento. Veja abaixo qual pilar precisa de atenção e use os atalhos de remarketing."
        : "Um ou mais indicadores estão abaixo da meta saudável (agenda ociosa, cancelamentos altos ou poucos clientes retornando). Use as ações imediatas abaixo.";

  var pillarDefs = [
    { lbl: "Ocupação (30%)", val: m.totalSlots ? fmtPct(m.occupancy) : "—", score: m.pillars.occ, meta: "Meta: ≥ 65% das vagas" },
    { lbl: "Conversão (25%)", val: m.totalAppts ? fmtPct(m.convSolicitacoes) : "—", score: m.pillars.conv, meta: "Meta: ≥ 75% confirmados" },
    { lbl: "Baixo cancel. (20%)", val: m.totalAppts ? fmtPct(m.cancelRate) : "—", score: m.pillars.cancel, meta: "Meta: ≤ 12% cancelados" },
    { lbl: "Retorno (25%)", val: m.uniqueCustomers ? fmtPct(m.retentionRate) : "—", score: m.pillars.ret, meta: "Meta: ≥ 25% recorrentes" }
  ];
  $("healthPillars").innerHTML = pillarDefs.map(function(p){
    var barColor = p.score >= 72 ? "var(--green)" : p.score >= 48 ? "var(--amber)" : "var(--red)";
    return '<div class="pillar">' +
      '<div class="pillar-top"><span>' + esc(p.lbl) + '</span></div>' +
      '<div class="pillar-val">' + p.val + '</div>' +
      '<div class="pillar-bar"><i style="width:' + Math.max(4, p.score) + '%;background:' + barColor + '"></i></div>' +
      '<div class="pillar-meta">' + esc(p.meta) + '</div>' +
    '</div>';
  }).join("");

  // KPIs
  var meta = Number(DATA.config.metaMensalFaturamento || 5000);
  var metaPct = meta > 0 ? Math.min(100, Math.round(((m.revenueRealized + m.revenuePipeline) / meta) * 100)) : 0;
  $("kpiGrid").innerHTML =
    '<div class="kpi"><span class="kpi-lbl">Faturamento realizado</span><span class="kpi-val">' + fmtBRL(m.revenueRealized) + '</span>' +
      '<span class="kpi-sub">' + m.delivered.length + ' serviço(s) entregue(s) · Meta: ' + fmtBRL(meta) + ' (' + metaPct + '%)</span>' +
      '<div class="meta-bar"><i style="width:' + metaPct + '%"></i></div>' +
      deltaHtml(m.revenueRealized, m.prevRevenue) +
    '</div>' +
    '<div class="kpi"><span class="kpi-lbl">Previsão na agenda</span><span class="kpi-val">' + fmtBRL(m.revenuePipeline) + '</span>' +
      '<span class="kpi-sub">' + m.pipeline.length + ' agendamento(s) confirmado(s), em serviço ou pronto(s)</span>' +
      '<span class="kpi-delta d-flat">Ticket médio: ' + fmtBRL(m.avgTicket) + '</span>' +
    '</div>' +
    '<div class="kpi"><span class="kpi-lbl">Leads capturados</span><span class="kpi-val">' + DATA.leads.length + '</span>' +
      '<span class="kpi-sub">' + m.leads.length + ' novo(s) neste período · ' + m.waClicks + ' clique(s) no WhatsApp</span>' +
      deltaHtml(m.leads.length, m.prevLeads.length) +
    '</div>' +
    '<div class="kpi"><span class="kpi-lbl">Ocupação da agenda</span><span class="kpi-val">' + (m.totalSlots ? fmtPct(m.occupancy) : "—") + '</span>' +
      '<span class="kpi-sub">' + m.active.length + ' agendado(s) de ' + m.totalSlots + ' vaga(s) aberta(s)</span>' +
      '<span class="kpi-delta ' + (m.occupancy >= 65 ? "d-up" : m.occupancy >= 40 ? "d-flat" : "d-down") + '">' + (m.totalSlots ? (m.occupancy >= 65 ? "Boa ocupação" : "Espaço para promoções") : "Abra vagas no Admin") + '</span>' +
    '</div>' +
    '<div class="kpi"><span class="kpi-lbl">Cancelamentos / Perda</span><span class="kpi-val">' + fmtPct(m.cancelRate) + '</span>' +
      '<span class="kpi-sub">' + m.canceled.length + ' cancelado(s) · perda estimada: ' + fmtBRL(m.revenueLost) + '</span>' +
      '<span class="kpi-delta ' + (m.cancelRate <= 12 ? "d-up" : "d-down") + '">' + (m.cancelRate <= 12 ? "Dentro da meta" : "Acima de 12%") + '</span>' +
    '</div>' +
    '<div class="kpi"><span class="kpi-lbl">Clientes recorrentes</span><span class="kpi-val">' + fmtPct(m.retentionRate) + '</span>' +
      '<span class="kpi-sub">' + m.returningCustomers + ' de ' + m.uniqueCustomers + ' cliente(s) voltaram 2+ vezes</span>' +
      '<span class="kpi-delta ' + (m.retentionRate >= 25 ? "d-up" : "d-flat") + '">' + m.returnLeads.length + ' pronto(s) p/ retorno</span>' +
    '</div>';

  renderInsights(m);
  renderTrendChart(m);
  renderFunnelChart(m);
  renderServicesChart(m);
  renderSourcesChart();
  renderWeekdaysChart(m);
}

function renderInsights(m){
  var list = [];
  if (m.unbookedLeads.length > 0){
    list.push({
      cls: "warn",
      title: m.unbookedLeads.length + " lead(s) entraram em contato e não agendaram",
      text: "Contatos quentes prontos para converter. Envie uma condição especial de resgate pelo WhatsApp.",
      cta: "Resgatar leads agora", seg: "nao-agendados", tpl: "resgate"
    });
  }
  if (m.returnLeads.length > 0){
    list.push({
      cls: "good",
      title: m.returnLeads.length + " cliente(s) pronto(s) para retorno",
      text: "Já faz " + DATA.config.diasRetornoLembrete + "+ dias desde o último serviço. Lembrete de manutenção gera receita rápida.",
      cta: "Chamar p/ retorno", seg: "retorno", tpl: "retorno"
    });
  }
  if (m.totalSlots > 0 && m.occupancy < 50){
    list.push({
      cls: "bad",
      title: "Agenda com ociosidade (" + fmtPct(m.occupancy) + " ocupada)",
      text: "Você tem vagas livres sobrando. Disparar a mensagem de 'Vaga aberta hoje' para quem aceita promoções ajuda a preencher rápido.",
      cta: "Divulgar vagas abertas", seg: "sem-promo", tpl: "vaga"
    });
  }
  if (m.cancelRate > 15 && m.totalAppts >= 3){
    list.push({
      cls: "bad",
      title: "Cancelamentos altos (" + fmtPct(m.cancelRate) + ")",
      text: "Perda estimada de " + fmtBRL(m.revenueLost) + ". Confirmar o horário no WhatsApp 1 dia antes reduz faltas drasticamente."
    });
  }
  if (m.totalAppts > 0 && m.convSolicitacoes < 60){
    list.push({
      cls: "warn",
      title: "Conversão de solicitações em " + fmtPct(m.convSolicitacoes),
      text: "Muitas solicitações ainda não viraram confirmadas. Responda rápido no WhatsApp e atualize o status no painel Admin."
    });
  }
  if (m.promoReadyLeads.length > 0){
    list.push({
      cls: "good",
      title: m.promoReadyLeads.length + " contato(s) liberados para nova promoção",
      text: "Optaram por promoções e não receberam campanha nos últimos " + DATA.config.diasSemPromo + " dias.",
      cta: "Montar promoção", seg: "sem-promo", tpl: "promo"
    });
  }
  if (!list.length){
    list.push({
      cls: "good",
      title: "Tudo em ordem por enquanto!",
      text: "Continue capturando todos os contatos na Vitrine e Agendamento para acompanhar tendências reais de crescimento e remarketing."
    });
  }

  $("insightsList").innerHTML = list.map(function(item){
    return '<div class="insight ' + item.cls + '">' +
      '<strong>' + esc(item.title) + '</strong>' +
      '<p>' + esc(item.text) + '</p>' +
      (item.cta ? '<button type="button" class="btn btn-sm btn-primary" data-jump-seg="' + item.seg + '" data-jump-tpl="' + item.tpl + '">' + esc(item.cta) + '</button>' : '') +
    '</div>';
  }).join("");

  Array.prototype.forEach.call($("insightsList").querySelectorAll("[data-jump-seg]"), function(b){
    b.addEventListener("click", function(){
      switchTab("leads", b.getAttribute("data-jump-seg"), b.getAttribute("data-jump-tpl"));
    });
  });
}

function renderTrendChart(m){
  var bucketDays = m.days === 7 ? 7 : m.days === 30 ? 10 : m.days === 90 ? 12 : 8;
  var totalSpan = m.days > 0 ? m.days : 60;
  var stepMs = (totalSpan * 86400000) / bucketDays;
  var endMs = Date.now() + 86400000 * 0.5;
  var startMs = endMs - totalSpan * 86400000;
  var buckets = [];
  for (var i = 0; i < bucketDays; i++){
    var a = startMs + i * stepMs;
    var b = a + stepMs;
    var d = new Date(a + stepMs / 2);
    buckets.push({
      lbl: String(d.getDate()).padStart(2, "0") + "/" + String(d.getMonth() + 1).padStart(2, "0"),
      appts: DATA.agendamentos.filter(function(x){ var t = parseApptDate(x).getTime(); return t >= a && t < b; }).length,
      leads: DATA.leads.filter(function(x){ var t = parseLeadDate(x).getTime(); return t >= a && t < b; }).length
    });
  }
  var maxVal = Math.max(1, buckets.reduce(function(mx, bk){ return Math.max(mx, bk.appts, bk.leads); }, 0));
  var W = 600, H = 220, padL = 32, padB = 28, padT = 16, innerW = W - padL - 12, innerH = H - padT - padB;
  var slotW = innerW / bucketDays, barW = Math.min(20, (slotW - 10) / 2);
  var svg = '<svg viewBox="0 0 ' + W + ' ' + H + '">';
  for (var g = 0; g <= 4; g++){
    var gy = padT + (innerH * g) / 4;
    var gv = Math.round(maxVal * (1 - g / 4));
    svg += '<line x1="' + padL + '" y1="' + gy + '" x2="' + (W - 8) + '" y2="' + gy + '" stroke="rgba(128,144,160,.18)"/>';
    svg += '<text x="' + (padL - 6) + '" y="' + (gy + 4) + '" text-anchor="end" fill="#9db0bf" font-size="10" font-weight="700">' + gv + '</text>';
  }
  buckets.forEach(function(bk, i){
    var cx = padL + i * slotW + slotW / 2;
    var hA = (bk.appts / maxVal) * innerH;
    var hL = (bk.leads / maxVal) * innerH;
    svg += '<rect x="' + (cx - barW - 2) + '" y="' + (padT + innerH - hA) + '" width="' + barW + '" height="' + Math.max(2, hA) + '" rx="4" fill="#17b6d4"><title>' + bk.lbl + ': ' + bk.appts + ' agendamentos</title></rect>';
    svg += '<rect x="' + (cx + 2) + '" y="' + (padT + innerH - hL) + '" width="' + barW + '" height="' + Math.max(2, hL) + '" rx="4" fill="#f2b84b"><title>' + bk.lbl + ': ' + bk.leads + ' leads</title></rect>';
    svg += '<text x="' + cx + '" y="' + (H - 8) + '" text-anchor="middle" fill="#9db0bf" font-size="10" font-weight="700">' + bk.lbl + '</text>';
  });
  svg += '</svg>';
  $("trendChart").innerHTML = svg;
  $("trendSub").textContent = (m.days > 0 ? "Últimos " + m.days + " dias" : "Últimos 60 dias") + " agrupados em " + bucketDays + " períodos";
}

function renderFunnelChart(m){
  var steps = [
    { lbl: "Cliques no WhatsApp", val: m.waClicks, color: "#6db1f5" },
    { lbl: "Leads capturados", val: m.leads.length, color: "#b79df2" },
    { lbl: "Solicitações de agendamento", val: m.totalAppts, color: "#17b6d4" },
    { lbl: "Confirmados / Em andamento", val: m.confirmedOrMore.length, color: "#f2b84b" },
    { lbl: "Serviços entregues", val: m.delivered.length, color: "#4fd08a" }
  ];
  var maxVal = Math.max(1, steps.reduce(function(mx, s){ return Math.max(mx, s.val); }, 0));
  $("funnelChart").innerHTML = steps.map(function(s){
    var w = Math.round((s.val / maxVal) * 100);
    return '<div class="funnel-step">' +
      '<div class="funnel-top"><span>' + esc(s.lbl) + '</span><span>' + s.val + '</span></div>' +
      '<div class="funnel-track"><div class="funnel-fill" style="width:' + (s.val ? Math.max(5, w) : 0) + '%;background:' + s.color + '"></div></div>' +
    '</div>';
  }).join("");
}

function renderServicesChart(m){
  var map = {};
  m.active.forEach(function(a){
    if (!map[a.service]) map[a.service] = { qty: 0, rev: 0 };
    map[a.service].qty++;
    map[a.service].rev += apptValue(a);
  });
  var rows = Object.keys(map).map(function(k){
    return { name: serviceLabel(k), qty: map[k].qty, rev: map[k].rev };
  }).sort(function(a, b){ return b.rev - a.rev; }).slice(0, 6);
  if (!rows.length){ $("servicesChart").innerHTML = '<div class="empty">Sem agendamentos neste período.</div>'; return; }
  var maxRev = Math.max(1, rows[0].rev);
  $("servicesChart").innerHTML = '<div class="hbar-list">' + rows.map(function(r){
    return '<div class="hbar-item"><div class="hbar-top"><span>' + esc(r.name) + '</span><span>' + r.qty + '× · ' + fmtBRL(r.rev) + '</span></div>' +
      '<div class="hbar-track"><div class="hbar-fill" style="width:' + Math.max(6, Math.round((r.rev / maxRev) * 100)) + '%"></div></div></div>';
  }).join("") + '</div>';
}

function renderSourcesChart(){
  var map = {};
  DATA.leads.forEach(function(l){ map[l.source] = (map[l.source] || 0) + 1; });
  var rows = Object.keys(map).map(function(k){ return { name: sourceLabel(k), qty: map[k] }; })
    .sort(function(a, b){ return b.qty - a.qty; });
  if (!rows.length){ $("sourcesChart").innerHTML = '<div class="empty">Nenhum lead capturado ainda.</div>'; return; }
  var maxQty = Math.max(1, rows[0].qty);
  $("sourcesChart").innerHTML = '<div class="hbar-list">' + rows.map(function(r){
    return '<div class="hbar-item"><div class="hbar-top"><span>' + esc(r.name) + '</span><span>' + r.qty + ' lead(s)</span></div>' +
      '<div class="hbar-track"><div class="hbar-fill" style="width:' + Math.max(6, Math.round((r.qty / maxQty) * 100)) + '%;background:var(--violet)"></div></div></div>';
  }).join("") + '</div>';
}

function renderWeekdaysChart(m){
  var names = ["Dom","Seg","Ter","Qua","Qui","Sex","Sáb"];
  var counts = [0,0,0,0,0,0,0];
  m.active.forEach(function(a){
    var d = new Date(a.date + "T12:00:00");
    if (!Number.isNaN(d.getDay())) counts[d.getDay()]++;
  });
  var maxC = Math.max(1, Math.max.apply(null, counts));
  $("weekdaysChart").innerHTML = '<div class="wk-grid">' + counts.map(function(c, i){
    var h = c ? Math.max(12, Math.round((c / maxC) * 100)) : 4;
    return '<div class="wk-col"><span class="wk-val">' + c + '</span>' +
      '<div class="wk-bar' + (c > 0 && c === maxC ? " best" : "") + '" style="height:' + h + '%"></div>' +
      '<span class="wk-lbl">' + names[i] + '</span></div>';
  }).join("") + '</div>';
}

/* ---------------- Leads & Remarketing ---------------- */
function getLeadStatsMap(){
  var map = {};
  DATA.agendamentos.forEach(function(a){
    var d = normalizeDigits(a.whatsapp);
    if (d.length < 10) return;
    if (!map[d]) map[d] = { total: 0, delivered: 0, spend: 0 };
    if (a.status !== "cancelado") map[d].total++;
    if (a.status === "entregue"){
      map[d].delivered++;
      map[d].spend += apptValue(a);
    }
  });
  return map;
}

function getFilteredLeads(){
  var q = $("leadSearch").value.trim().toLowerCase();
  var svc = $("leadServiceFilter").value;
  var src = $("leadSourceFilter").value;
  var diasRetorno = Number(DATA.config.diasRetornoLembrete || 30);
  var diasSemPromo = Number(DATA.config.diasSemPromo || 15);
  var stats = getLeadStatsMap();

  return DATA.leads.filter(function(l){
    var st = stats[l.phoneDigits] || { total: 0, delivered: 0, spend: 0 };
    if (UI.seg === "nao-agendados" && ["novo","contatado","perdido"].indexOf(l.stage) === -1) return false;
    if (UI.seg === "retorno"){
      var ds = daysSince(l.lastContactAt);
      if (["cliente","recorrente","inativo"].indexOf(l.stage) === -1 || ds == null || ds < diasRetorno) return false;
    }
    if (UI.seg === "recorrentes" && l.stage !== "recorrente" && st.delivered < 2) return false;
    if (UI.seg === "sem-promo"){
      var dp = daysSince(l.lastPromoAt);
      if (!l.optInPromo || (dp !== null && dp < diasSemPromo)) return false;
    }
    if (UI.seg === "optin" && !l.optInPromo) return false;
    if (svc && l.interest !== svc) return false;
    if (src && l.source !== src) return false;
    if (q){
      var hay = [l.name, l.whatsapp, l.phoneDigits, l.vehicle, l.plate, l.notes, serviceLabel(l.interest)].join(" ").toLowerCase();
      if (hay.indexOf(q) === -1) return false;
    }
    return true;
  });
}

function personalizeMessage(lead){
  var tpl = $("promoMessage").value || TEMPLATES_PROMO.resgate;
  var firstName = (lead && lead.name ? lead.name.split(" ")[0] : "Cliente");
  var svc = lead && lead.interest ? serviceLabel(lead.interest).toLowerCase() : "estética automotiva";
  var car = lead && lead.vehicle ? lead.vehicle : "carro";
  return tpl
    .replace(/\{nome\}/g, firstName)
    .replace(/\{servico\}/g, svc)
    .replace(/\{veiculo\}/g, car)
    .replace(/\{loja\}/g, LOJA_NOME);
}

function updatePromoPreview(){
  $("promoPreview").textContent = personalizeMessage({
    name: "Carlos Mendes",
    interest: "polimento",
    vehicle: "VW Gol Prata"
  });
}

function renderLeads(){
  var list = getFilteredLeads();
  var stats = getLeadStatsMap();
  $("filteredCount").textContent = list.length + (list.length === 1 ? " lead" : " leads");
  $("leadsEmpty").hidden = list.length > 0;

  $("leadsBody").innerHTML = list.map(function(l){
    var st = stats[l.phoneDigits] || { total: 0, delivered: 0, spend: 0 };
    var promoDays = daysSince(l.lastPromoAt);
    var promoTxt = promoDays === null ? "Nunca enviada" : (promoDays === 0 ? "Hoje" : "Há " + promoDays + " dia(s)");
    var waLink = "https://wa.me/55" + l.phoneDigits + "?text=" + encodeURIComponent(personalizeMessage(l));
    var stageOpts = Object.keys(ETAPAS).map(function(k){
      return '<option value="' + k + '"' + (l.stage === k ? " selected" : "") + '>' + esc(ETAPAS[k]) + '</option>';
    }).join("");
    return '<tr>' +
      '<td><div class="lead-name">' + esc(l.name) +
        (l.optInPromo ? '<span class="tag tag-opt">Promo OK</span>' : '<span class="tag tag-noopt">Sem promo</span>') +
      '</div><div class="lead-phone">' + esc(l.whatsapp) + '</div>' +
      (l.vehicle || l.plate ? '<div class="lead-car">🚗 ' + esc(l.vehicle || "Veículo") + (l.plate ? " · " + esc(l.plate) : "") + '</div>' : '') +
      (l.notes ? '<div class="lead-car" title="' + esc(l.notes) + '">📝 ' + esc(l.notes.slice(0, 60)) + (l.notes.length > 60 ? "…" : "") + '</div>' : '') +
      '</td>' +
      '<td><span class="tag tag-int">' + esc(serviceLabel(l.interest)) + '</span><br><span class="tag tag-src" style="margin-top:4px">' + esc(sourceLabel(l.source)) + '</span></td>' +
      '<td><select class="stage-select" data-stage-id="' + esc(l.id) + '" aria-label="Etapa de ' + esc(l.name) + '">' + stageOpts + '</select></td>' +
      '<td><strong>' + l.contactCount + ' contato(s)</strong><div class="lead-car">' + st.total + ' ag. · ' + st.delivered + ' entregue(s)</div>' +
        (st.spend > 0 ? '<div class="lead-car">' + fmtBRL(st.spend) + ' gastos</div>' : '') +
        '<div class="lead-car">Últ.: ' + fmtDateBr(l.lastContactAt) + '</div></td>' +
      '<td>' + esc(promoTxt) + '</td>' +
      '<td><div class="row-acts">' +
        '<a class="btn btn-wa btn-sm" href="' + waLink + '" target="_blank" rel="noopener" data-send-promo="' + esc(l.id) + '">💬 Enviar promo</a>' +
        '<button type="button" class="btn btn-sm" data-edit-lead="' + esc(l.id) + '">Editar</button>' +
        '<button type="button" class="btn btn-danger btn-sm" data-del-lead="' + esc(l.id) + '">Excluir</button>' +
      '</div></td>' +
    '</tr>';
  }).join("");

  Array.prototype.forEach.call($("leadsBody").querySelectorAll("[data-stage-id]"), function(sel){
    sel.addEventListener("change", async function(){
      var id = sel.getAttribute("data-stage-id");
      try {
        var res = await apiRequest("/api/admin/leads/" + encodeURIComponent(id), {
          method: "PUT", body: JSON.stringify({ stage: sel.value })
        });
        replaceLead(res.lead);
        toast("Etapa atualizada!");
        renderOverview();
      } catch (err) { toast(err.message); }
    });
  });

  Array.prototype.forEach.call($("leadsBody").querySelectorAll("[data-send-promo]"), function(a){
    a.addEventListener("click", async function(){
      var id = a.getAttribute("data-send-promo");
      try {
        var res = await apiRequest("/api/admin/leads/" + encodeURIComponent(id) + "/promo", { method: "POST" });
        replaceLead(res.lead);
        renderLeads();
        renderOverview();
        toast("Promoção registrada como enviada!");
      } catch (err) { /* link do WhatsApp já abriu */ }
    });
  });

  Array.prototype.forEach.call($("leadsBody").querySelectorAll("[data-edit-lead]"), function(btn){
    btn.addEventListener("click", function(){
      var id = btn.getAttribute("data-edit-lead");
      var lead = DATA.leads.filter(function(x){ return x.id === id; })[0];
      if (lead) openLeadModal(lead);
    });
  });

  Array.prototype.forEach.call($("leadsBody").querySelectorAll("[data-del-lead]"), function(btn){
    btn.addEventListener("click", async function(){
      var id = btn.getAttribute("data-del-lead");
      var lead = DATA.leads.filter(function(x){ return x.id === id; })[0];
      if (!lead || !confirm("Excluir o lead \"" + lead.name + "\"?")) return;
      try {
        await apiRequest("/api/admin/leads/" + encodeURIComponent(id), { method: "DELETE" });
        DATA.leads = DATA.leads.filter(function(x){ return x.id !== id; });
        renderAll();
        toast("Lead removido.");
      } catch (err) { toast(err.message); }
    });
  });
}

function replaceLead(updated){
  if (!updated) return;
  var found = false;
  DATA.leads = DATA.leads.map(function(l){
    if (l.id === updated.id){ found = true; return updated; }
    return l;
  });
  if (!found) DATA.leads.unshift(updated);
}

async function syncLeadsFromAppointments(){
  try {
    var res = await apiRequest("/api/admin/leads/sync", { method: "POST" });
    await loadDashboard();
    toast("Sincronização concluída (" + res.synced + " lead(s) novo(s)/atualizado(s)).");
  } catch (err) { toast(err.message); }
}

function copyFilteredPhones(){
  var list = getFilteredLeads();
  if (!list.length){ toast("Nenhum lead no filtro atual."); return; }
  var txt = list.map(function(l){ return "55" + l.phoneDigits; }).join("\n");
  if (navigator.clipboard && navigator.clipboard.writeText){
    navigator.clipboard.writeText(txt).then(function(){
      toast(list.length + " número(s) copiado(s)!");
    }, function(){ fallbackCopy(txt, list.length); });
  } else fallbackCopy(txt, list.length);
}
function fallbackCopy(txt, n){
  var ta = document.createElement("textarea");
  ta.value = txt; ta.style.position = "fixed"; ta.style.opacity = "0";
  document.body.appendChild(ta); ta.select();
  try { document.execCommand("copy"); toast(n + " número(s) copiado(s)!"); } catch (e) {}
  document.body.removeChild(ta);
}

function exportFilteredCsv(){
  var list = getFilteredLeads();
  if (!list.length){ toast("Nenhum lead no filtro atual para exportar."); return; }
  var stats = getLeadStatsMap();
  var headers = ["Nome","WhatsApp","Telefone_Internacional","Veiculo","Placa","Interesse","Origem","Etapa","OptIn_Promo","Contatos","Agendamentos","Entregues","Ultimo_Contato","Ultima_Promo","Observacoes"];
  function cell(v){ return '"' + String(v == null ? "" : v).replace(/"/g, '""').replace(/\r?\n/g, " ") + '"'; }
  var rows = [headers.join(";")].concat(list.map(function(l){
    var st = stats[l.phoneDigits] || { total: 0, delivered: 0 };
    return [
      l.name, l.whatsapp, "55" + l.phoneDigits, l.vehicle, l.plate,
      serviceLabel(l.interest), sourceLabel(l.source), stageLabel(l.stage),
      l.optInPromo ? "Sim" : "Não", l.contactCount, st.total, st.delivered,
      fmtDateBr(l.lastContactAt), l.lastPromoAt ? fmtDateBr(l.lastPromoAt) : "Nunca", l.notes
    ].map(cell).join(";");
  }));
  var blob = new Blob(["\uFEFF" + rows.join("\r\n")], { type: "text/csv;charset=utf-8;" });
  var url = URL.createObjectURL(blob);
  var a = document.createElement("a");
  a.href = url; a.download = "leads-676-estetica.csv";
  document.body.appendChild(a); a.click(); document.body.removeChild(a);
  setTimeout(function(){ URL.revokeObjectURL(url); }, 1000);
  toast("CSV exportado (" + list.length + " leads)!");
}

/* ---------------- Modal Criar / Editar Lead ---------------- */
function openLeadModal(lead){
  UI.editingLeadId = lead ? lead.id : null;
  $("leadModalTitle").textContent = lead ? "Editar lead" : "Novo lead";
  $("lfName").value = lead ? lead.name : "";
  $("lfPhone").value = lead ? lead.whatsapp : "";
  $("lfVehicle").value = lead ? lead.vehicle : "";
  $("lfPlate").value = lead ? lead.plate : "";
  $("lfInterest").value = lead ? lead.interest : "";
  $("lfStage").value = lead ? lead.stage : "novo";
  $("lfSource").value = lead ? lead.source : "manual";
  $("lfNotes").value = lead ? lead.notes : "";
  $("lfOptIn").checked = lead ? Boolean(lead.optInPromo) : true;
  $("leadModalBack").classList.add("show");
  $("lfName").focus();
}
function closeLeadModal(){
  $("leadModalBack").classList.remove("show");
  UI.editingLeadId = null;
}

async function saveLeadForm(e){
  e.preventDefault();
  var payload = {
    name: $("lfName").value.trim(),
    whatsapp: $("lfPhone").value.trim(),
    vehicle: $("lfVehicle").value.trim(),
    plate: $("lfPlate").value.trim().toUpperCase(),
    interest: $("lfInterest").value,
    stage: $("lfStage").value,
    source: $("lfSource").value,
    notes: $("lfNotes").value.trim(),
    optInPromo: $("lfOptIn").checked
  };
  var wasEditing = Boolean(UI.editingLeadId);
  try {
    var res = wasEditing
      ? await apiRequest("/api/admin/leads/" + encodeURIComponent(UI.editingLeadId), { method: "PUT", body: JSON.stringify(payload) })
      : await apiRequest("/api/admin/leads", { method: "POST", body: JSON.stringify(payload) });
    replaceLead(res.lead);
    closeLeadModal();
    renderAll();
    toast(wasEditing ? "Lead atualizado!" : "Lead salvo com sucesso!");
  } catch (err) { toast(err.message); }
}

/* ---------------- Settings & Prices ---------------- */
function renderSettings(){
  var cfg = DATA.config;
  $("cfgMeta").value = cfg.metaMensalFaturamento || 5000;
  $("cfgRetorno").value = cfg.diasRetornoLembrete || 30;
  $("cfgSemPromo").value = cfg.diasSemPromo || 15;

  var keys = Object.keys(SERVICOS).filter(function(k){ return k !== "promocoes-gerais"; });
  $("cfgServicePrices").innerHTML = keys.map(function(k){
    var val = (cfg.servicePrices && cfg.servicePrices[k] != null) ? cfg.servicePrices[k] : 0;
    return '<label class="field"><span>' + esc(SERVICOS[k]) + '</span>' +
      '<input type="number" min="0" step="10" data-price-key="' + esc(k) + '" value="' + val + '"></label>';
  }).join("");

  if (!DATA.agendamentos.length){
    $("apptPriceList").innerHTML = '<div class="empty">Nenhum agendamento cadastrado ainda.</div>';
    return;
  }
  $("apptPriceList").innerHTML = DATA.agendamentos.slice(0, 40).map(function(a){
    var val = a.price != null ? a.price : "";
    var est = apptValue(a);
    return '<div class="appt-price-row">' +
      '<div class="appt-price-info"><strong>' + esc(a.client) + ' · ' + esc(serviceLabel(a.service)) + '</strong>' +
        '<small>' + fmtDateBr(a.date) + ' às ' + esc(a.time) + ' · ' + esc(a.status) + ' (estimado: ' + fmtBRL(est) + ')</small></div>' +
      '<div class="appt-price-ctrl">' +
        '<input type="number" min="0" step="5" placeholder="' + est + '" value="' + val + '" id="aprice-' + esc(a.id) + '">' +
        '<button type="button" class="btn btn-sm btn-primary" data-save-price="' + esc(a.id) + '">Salvar</button>' +
      '</div></div>';
  }).join("");

  Array.prototype.forEach.call($("apptPriceList").querySelectorAll("[data-save-price]"), function(btn){
    btn.addEventListener("click", async function(){
      var id = btn.getAttribute("data-save-price");
      var inp = $("aprice-" + id);
      var raw = inp.value.trim();
      try {
        var res = await apiRequest("/api/admin/appointments/" + encodeURIComponent(id) + "/price", {
          method: "PUT", body: JSON.stringify({ price: raw === "" ? null : Number(raw) })
        });
        DATA.agendamentos = DATA.agendamentos.map(function(a){
          return a.id === id ? Object.assign({}, a, { price: res.price }) : a;
        });
        renderOverview();
        toast("Valor salvo!");
      } catch (err) { toast(err.message); }
    });
  });
}

async function saveConfigForm(e){
  e.preventDefault();
  var servicePrices = {};
  Array.prototype.forEach.call($("cfgServicePrices").querySelectorAll("[data-price-key]"), function(inp){
    servicePrices[inp.getAttribute("data-price-key")] = Number(inp.value || 0);
  });
  try {
    var res = await apiRequest("/api/admin/dashboard/config", {
      method: "PUT",
      body: JSON.stringify({
        metaMensalFaturamento: Number($("cfgMeta").value || 0),
        diasRetornoLembrete: Number($("cfgRetorno").value || 30),
        diasSemPromo: Number($("cfgSemPromo").value || 15),
        servicePrices: servicePrices
      })
    });
    DATA.config = res.config;
    renderAll();
    toast("Valores e metas salvos!");
  } catch (err) { toast(err.message); }
}

/* Auto-login se veio do painel Admin na mesma sessão */
(function autoAuthFromSession(){
  try {
    var saved = sessionStorage.getItem(SESSION_PIN_KEY);
    if (saved) tryLogin(saved);
  } catch (e) {}
})();
