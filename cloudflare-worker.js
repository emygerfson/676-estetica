const serviceDurations = {
  "lavagem-detalhada": 150,
  "lavagem-simples": 60,
  "lavagem-completa": 120,
  "insulfilm": 180,
  "polimento": 240,
  "cristalizacao": 180,
  "vitrificacao": 240,
  "higienizacao": 180
};

const statusFlow = {
  solicitado: "confirmado",
  confirmado: "em-servico",
  "em-servico": "pronto",
  pronto: "entregue",
  entregue: null,
  cancelado: null
};

const DEFAULT_DASHBOARD_CONFIG = {
  servicePrices: {
    "lavagem-simples": 70,
    "lavagem-completa": 130,
    "lavagem-detalhada": 180,
    "higienizacao": 280,
    "insulfilm": 350,
    "cristalizacao": 320,
    "polimento": 550,
    "vitrificacao": 1200
  },
  metaMensalFaturamento: 5000,
  diasRetornoLembrete: 30,
  diasSemPromo: 15
};

const LEAD_STAGES = ["novo", "contatado", "agendado", "cliente", "recorrente", "inativo", "perdido"];
const LEAD_SOURCES = ["agendamento", "whatsapp-vitrine", "whatsapp-agendamento", "whatsapp-sem-horario", "formulario-promo", "manual"];
const EVENT_TYPES = ["whatsapp_click", "agendamento_click", "promo_click"];

let crmSchemaReady = false;
async function ensureCrmSchema(env) {
  if (crmSchemaReady) return;
  await env.DB.batch([
    env.DB.prepare(
      "CREATE TABLE IF NOT EXISTS leads (" +
      "id TEXT PRIMARY KEY, name TEXT NOT NULL, whatsapp TEXT NOT NULL, phone_digits TEXT NOT NULL UNIQUE, " +
      "vehicle TEXT NOT NULL DEFAULT '', plate TEXT NOT NULL DEFAULT '', interest TEXT NOT NULL DEFAULT '', " +
      "source TEXT NOT NULL DEFAULT 'manual', stage TEXT NOT NULL DEFAULT 'novo', opt_in_promo INTEGER NOT NULL DEFAULT 1, " +
      "notes TEXT NOT NULL DEFAULT '', contact_count INTEGER NOT NULL DEFAULT 1, " +
      "last_contact_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, last_promo_at TEXT, " +
      "created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP)"
    ),
    env.DB.prepare("CREATE INDEX IF NOT EXISTS idx_leads_last_contact ON leads(last_contact_at)"),
    env.DB.prepare(
      "CREATE TABLE IF NOT EXISTS lead_events (" +
      "id TEXT PRIMARY KEY, event_type TEXT NOT NULL, source TEXT NOT NULL DEFAULT 'vitrine', " +
      "service TEXT NOT NULL DEFAULT '', created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP)"
    ),
    env.DB.prepare("CREATE INDEX IF NOT EXISTS idx_lead_events_created_at ON lead_events(created_at)"),
    env.DB.prepare(
      "CREATE TABLE IF NOT EXISTS app_configs (" +
      "key TEXT PRIMARY KEY, value_json TEXT NOT NULL, updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP)"
    )
  ]);
  try {
    await env.DB.prepare("ALTER TABLE appointments ADD COLUMN price REAL").run();
  } catch {
    /* coluna já existe */
  }
  crmSchemaReady = true;
}

function normalizePhoneDigits(value) {
  let digits = String(value || "").replace(/\D/g, "");
  if ((digits.length === 12 || digits.length === 13) && digits.startsWith("55")) {
    digits = digits.slice(2);
  }
  return digits;
}

function formatPhoneBr(digits) {
  if (digits.length === 11) {
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
  }
  if (digits.length === 10) {
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`;
  }
  return digits;
}

function cleanText(value, maxLen = 200) {
  return String(value || "").trim().slice(0, maxLen);
}

function serializeLeadRow(row) {
  return {
    id: row.id,
    name: row.name,
    whatsapp: row.whatsapp,
    phoneDigits: row.phone_digits,
    vehicle: row.vehicle || "",
    plate: row.plate || "",
    interest: row.interest || "",
    source: row.source || "manual",
    stage: row.stage || "novo",
    optInPromo: Boolean(row.opt_in_promo),
    notes: row.notes || "",
    contactCount: Number(row.contact_count || 1),
    lastContactAt: row.last_contact_at || new Date().toISOString(),
    lastPromoAt: row.last_promo_at || null,
    createdAt: row.created_at || new Date().toISOString()
  };
}

async function upsertLeadD1(env, { name, whatsapp, vehicle, plate, interest, source, optInPromo, notes, forceStage, incrementContact = true, contactAt }) {
  await ensureCrmSchema(env);
  const digits = normalizePhoneDigits(whatsapp);
  if (digits.length < 10 || digits.length > 11) return null;
  const displayPhone = formatPhoneBr(digits);
  const safeName = cleanText(name, 120) || "Contato WhatsApp";
  const safeSource = LEAD_SOURCES.includes(source) ? source : "manual";
  const safeVehicle = cleanText(vehicle, 120);
  const safePlate = cleanText(plate, 12).toUpperCase();
  const safeInterest = cleanText(interest, 80);
  const safeNotes = cleanText(notes, 600);
  const nowIso = contactAt || new Date().toISOString();

  const existing = await env.DB.prepare(
    "SELECT * FROM leads WHERE phone_digits=? LIMIT 1"
  ).bind(digits).first();

  if (!existing) {
    const id = crypto.randomUUID();
    const stage = LEAD_STAGES.includes(forceStage) ? forceStage : "novo";
    const optIn = optInPromo === undefined ? 1 : (optInPromo ? 1 : 0);
    await env.DB.prepare(
      "INSERT INTO leads (id,name,whatsapp,phone_digits,vehicle,plate,interest,source,stage,opt_in_promo,notes,contact_count,last_contact_at,created_at,updated_at) " +
      "VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)"
    ).bind(
      id, safeName, displayPhone, digits, safeVehicle, safePlate, safeInterest,
      safeSource, stage, optIn, safeNotes, 1, nowIso, nowIso, nowIso
    ).run();
    const created = await env.DB.prepare("SELECT * FROM leads WHERE id=? LIMIT 1").bind(id).first();
    return serializeLeadRow(created);
  }

  const nextName = (safeName && safeName !== "Contato WhatsApp") ? safeName : existing.name;
  const nextVehicle = safeVehicle || existing.vehicle || "";
  const nextPlate = safePlate || existing.plate || "";
  const nextInterest = safeInterest || existing.interest || "";
  const nextNotes = safeNotes
    ? (existing.notes ? `${existing.notes}\n${safeNotes}`.slice(0, 600) : safeNotes)
    : (existing.notes || "");
  const nextOptIn = optInPromo === undefined ? existing.opt_in_promo : (optInPromo ? 1 : 0);
  const nextCount = Number(existing.contact_count || 1) + (incrementContact ? 1 : 0);
  const nextLastContact = (!existing.last_contact_at || nowIso > existing.last_contact_at)
    ? nowIso
    : existing.last_contact_at;
  let nextStage = existing.stage || "novo";
  if (forceStage === "agendado" && ["novo", "contatado", "perdido", "inativo"].includes(nextStage)) {
    nextStage = "agendado";
  } else if (forceStage === "cliente" && ["novo", "contatado", "agendado", "perdido", "inativo"].includes(nextStage)) {
    nextStage = "cliente";
  } else if (forceStage === "recorrente") {
    nextStage = "recorrente";
  }

  await env.DB.prepare(
    "UPDATE leads SET name=?,whatsapp=?,vehicle=?,plate=?,interest=?,opt_in_promo=?,notes=?,stage=?,contact_count=?,last_contact_at=?,updated_at=? WHERE id=?"
  ).bind(
    nextName, displayPhone, nextVehicle, nextPlate, nextInterest, nextOptIn, nextNotes,
    nextStage, nextCount, nextLastContact, new Date().toISOString(), existing.id
  ).run();
  const updated = await env.DB.prepare("SELECT * FROM leads WHERE id=? LIMIT 1").bind(existing.id).first();
  return serializeLeadRow(updated);
}

async function promoteLeadFromDeliveredD1(env, whatsapp) {
  await ensureCrmSchema(env);
  const digits = normalizePhoneDigits(whatsapp);
  if (digits.length < 10) return;
  const rows = await env.DB.prepare(
    "SELECT whatsapp FROM appointments WHERE status='entregue'"
  ).all();
  const deliveredCount = rows.results.filter((r) => normalizePhoneDigits(r.whatsapp) === digits).length;
  if (deliveredCount >= 2) {
    await env.DB.prepare(
      "UPDATE leads SET stage='recorrente',updated_at=? WHERE phone_digits=?"
    ).bind(new Date().toISOString(), digits).run();
  } else if (deliveredCount === 1) {
    await env.DB.prepare(
      "UPDATE leads SET stage='cliente',updated_at=? WHERE phone_digits=? AND stage IN ('novo','contatado','agendado','inativo','perdido')"
    ).bind(new Date().toISOString(), digits).run();
  }
}

async function getDashboardConfigD1(env) {
  await ensureCrmSchema(env);
  const row = await env.DB.prepare(
    "SELECT value_json FROM app_configs WHERE key='dashboard' LIMIT 1"
  ).first();
  let saved = {};
  if (row && row.value_json) {
    try { saved = JSON.parse(row.value_json); } catch {}
  }
  return {
    servicePrices: Object.assign({}, DEFAULT_DASHBOARD_CONFIG.servicePrices, saved.servicePrices || {}),
    metaMensalFaturamento: Number(saved.metaMensalFaturamento || DEFAULT_DASHBOARD_CONFIG.metaMensalFaturamento),
    diasRetornoLembrete: Number(saved.diasRetornoLembrete || DEFAULT_DASHBOARD_CONFIG.diasRetornoLembrete),
    diasSemPromo: Number(saved.diasSemPromo || DEFAULT_DASHBOARD_CONFIG.diasSemPromo)
  };
}

function json(value, status = 200) {
  return new Response(JSON.stringify(value), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8" }
  });
}

async function pinHash(pin) {
  const buffer = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(String(pin)));
  return Array.from(new Uint8Array(buffer))
    .map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

function toMinutes(value) {
  const parts = String(value).split(":");
  return Number(parts[0]) * 60 + Number(parts[1] || 0);
}

function minutesToTime(minutes) {
  return String(Math.floor(minutes / 60)).padStart(2, "0") + ":" +
    String(minutes % 60).padStart(2, "0");
}

function periodStartTimes(period) {
  const duration = toMinutes(period.end) - toMinutes(period.start);
  const exactInterval = duration / period.slots;
  const interval = exactInterval < 30
    ? Math.max(1, Math.round(exactInterval))
    : Math.round(exactInterval / 30) * 30;
  const starts = [];
  for (let offset = 0; offset < duration && starts.length < period.slots; offset += interval) {
    starts.push(minutesToTime(toMinutes(period.start) + offset));
  }
  return starts;
}

function nearestPeriodStart(period, time) {
  const starts = periodStartTimes(period);
  const target = toMinutes(time);
  return starts.reduce((nearest, start) =>
    Math.abs(toMinutes(start) - target) < Math.abs(toMinutes(nearest) - target)
      ? start
      : nearest
  );
}

function isoDate(date) {
  return date.toISOString().slice(0, 10);
}

function isDate(value) {
  return /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value + "T00:00:00Z"));
}

function isTime(value) {
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
}

function parseId(value) {
  return /^[0-9a-fA-F-]{24,36}$/.test(String(value || "")) ? String(value) : null;
}

function parseServices(value) {
  try {
    return JSON.parse(value || "[]");
  } catch {
    return [];
  }
}

async function readJson(request) {
  try {
    return await request.json();
  } catch {
    return {};
  }
}

async function syncAdminPin(env) {
  if (!env.ADMIN_PIN) throw new Error("ADMIN_PIN não configurado.");
  await env.DB.prepare(
    "INSERT INTO settings (key, value_hash) VALUES (?, ?) " +
    "ON CONFLICT(key) DO UPDATE SET value_hash=excluded.value_hash, updated_at=CURRENT_TIMESTAMP"
  ).bind("adminPin", await pinHash(env.ADMIN_PIN)).run();
}

async function requireAdmin(request, env) {
  await syncAdminPin(env);
  const supplied = String(request.headers.get("x-admin-pin") || "");
  const setting = await env.DB.prepare(
    "SELECT value_hash FROM settings WHERE key='adminPin'"
  ).first();
  if (!setting) return false;
  return await pinHash(supplied) === setting.value_hash;
}

function publicAvailability(period, occupiedAppointments) {
  const startTimes = periodStartTimes(period);
  const occupiedStarts = new Set(occupiedAppointments.map((appointment) =>
    nearestPeriodStart(period, appointment.time)
  ));
  const availableStarts = startTimes.filter((start) => !occupiedStarts.has(start));
  return {
    id: period.id,
    date: period.date,
    start: period.start,
    end: period.end,
    slots: period.slots,
    availableSlots: availableStarts.length,
    starts: availableStarts,
    services: parseServices(period.services)
  };
}

async function handleApi(request, env, url) {
  const path = url.pathname;
  const method = request.method;

  if (path === "/api/admin/login" && method === "POST") {
    if (!await requireAdmin(request, env)) return json({ error: "PIN inválido." }, 401);
    return json({ ok: true });
  }

  if (path === "/api/admin/state" && method === "GET") {
    if (!await requireAdmin(request, env)) return json({ error: "PIN inválido." }, 401);
    const [periods, closures, appointments] = await Promise.all([
      env.DB.prepare(
        'SELECT id,date,start,"end",slots,services FROM availabilities ORDER BY date,start'
      ).all(),
      env.DB.prepare("SELECT date,reason FROM closures ORDER BY date").all(),
      env.DB.prepare(
        "SELECT id,date,time,client,whatsapp,vehicle,plate,service,status,observations " +
        "FROM appointments ORDER BY date,time"
      ).all()
    ]);
    return json({
      periodos: periods.results.map((period) => ({
        id: period.id,
        date: period.date,
        start: period.start,
        end: period.end,
        slots: period.slots,
        services: parseServices(period.services)
      })),
      folgas: closures.results.reduce((result, closure) => {
        result[closure.date] = closure.reason;
        return result;
      }, {}),
      agendamentos: appointments.results.map((appointment) => ({
        id: appointment.id,
        date: appointment.date,
        time: appointment.time,
        client: appointment.client,
        whatsapp: appointment.whatsapp,
        vehicle: appointment.vehicle,
        plate: appointment.plate,
        service: appointment.service,
        status: appointment.status,
        observations: appointment.observations
      }))
    });
  }

  if (path === "/api/admin/availability" && method === "POST") {
    if (!await requireAdmin(request, env)) return json({ error: "PIN inválido." }, 401);
    const { date, start, end, slots, services } = await readJson(request);
    if (!isDate(date) || !isTime(start) || !isTime(end) || toMinutes(end) <= toMinutes(start)) {
      return json({ error: "Data ou horário inválido." }, 400);
    }
    if (!Number.isInteger(slots) || slots < 1 || !Array.isArray(services) || !services.length) {
      return json({ error: "Informe vagas e serviços válidos." }, 400);
    }
    const conflict = await env.DB.prepare(
      'SELECT 1 FROM availabilities WHERE date=? AND start<? AND "end">? LIMIT 1'
    ).bind(date, end, start).first();
    if (conflict) return json({ error: "Esse horário encosta em outro período já cadastrado." }, 409);
    const id = crypto.randomUUID();
    await env.DB.prepare(
      'INSERT INTO availabilities (id,date,start,"end",slots,services) VALUES (?,?,?,?,?,?)'
    ).bind(id, date, start, end, slots, JSON.stringify(services)).run();
    await env.DB.prepare("DELETE FROM closures WHERE date=?").bind(date).run();
    return json({ id }, 201);
  }

  const availabilityMatch = path.match(/^\/api\/admin\/availability\/([^/]+)$/);
  if (availabilityMatch && method === "PUT") {
    if (!await requireAdmin(request, env)) return json({ error: "PIN inválido." }, 401);
    const id = parseId(availabilityMatch[1]);
    if (!id) return json({ error: "ID inválido." }, 400);
    const { date, start, end, slots, services } = await readJson(request);
    if (!isDate(date) || !isTime(start) || !isTime(end) || toMinutes(end) <= toMinutes(start)) {
      return json({ error: "Data ou horário inválido." }, 400);
    }
    if (!Number.isInteger(slots) || slots < 1 || !Array.isArray(services) || !services.length) {
      return json({ error: "Informe vagas e serviços válidos." }, 400);
    }
    const conflict = await env.DB.prepare(
      'SELECT 1 FROM availabilities WHERE id<>? AND date=? AND start<? AND "end">? LIMIT 1'
    ).bind(id, date, end, start).first();
    if (conflict) return json({ error: "Esse horário encosta em outro período já cadastrado." }, 409);
    const result = await env.DB.prepare(
      'UPDATE availabilities SET date=?,start=?,"end"=?,slots=?,services=?,updated_at=CURRENT_TIMESTAMP ' +
      "WHERE id=?"
    ).bind(date, start, end, slots, JSON.stringify(services), id).run();
    if (!result.meta.changes) return json({ error: "Horário não encontrado." }, 404);
    await env.DB.prepare("DELETE FROM closures WHERE date=?").bind(date).run();
    return json({ ok: true });
  }

  if (availabilityMatch && method === "DELETE") {
    if (!await requireAdmin(request, env)) return json({ error: "PIN inválido." }, 401);
    const id = parseId(availabilityMatch[1]);
    if (!id) return json({ error: "ID inválido." }, 400);
    const result = await env.DB.prepare(
      "DELETE FROM availabilities WHERE id=?"
    ).bind(id).run();
    if (!result.meta.changes) return json({ error: "Horário não encontrado." }, 404);
    return json({ ok: true });
  }

  if (path === "/api/admin/closures" && method === "POST") {
    if (!await requireAdmin(request, env)) return json({ error: "PIN inválido." }, 401);
    const { date, reason } = await readJson(request);
    if (!isDate(date)) return json({ error: "Data inválida." }, 400);
    await env.DB.prepare(
      "INSERT INTO closures (date,reason) VALUES (?,?) " +
      "ON CONFLICT(date) DO UPDATE SET reason=excluded.reason,updated_at=CURRENT_TIMESTAMP"
    ).bind(date, String(reason || "Sem atendimento")).run();
    return json({ ok: true }, 201);
  }

  const closureMatch = path.match(/^\/api\/admin\/closures\/([^/]+)$/);
  if (closureMatch && method === "DELETE") {
    if (!await requireAdmin(request, env)) return json({ error: "PIN inválido." }, 401);
    if (!isDate(closureMatch[1])) return json({ error: "Data inválida." }, 400);
    await env.DB.prepare("DELETE FROM closures WHERE date=?").bind(closureMatch[1]).run();
    return json({ ok: true });
  }

  const statusMatch = path.match(/^\/api\/admin\/appointments\/([^/]+)\/status$/);
  if (statusMatch && method === "PUT") {
    if (!await requireAdmin(request, env)) return json({ error: "PIN inválido." }, 401);
    const id = parseId(statusMatch[1]);
    if (!id) return json({ error: "ID inválido." }, 400);
    const { status } = await readJson(request);
    if (!Object.prototype.hasOwnProperty.call(statusFlow, status)) {
      return json({ error: "Status inválido." }, 400);
    }
    const existing = await env.DB.prepare(
      "SELECT whatsapp FROM appointments WHERE id=? LIMIT 1"
    ).bind(id).first();
    const result = await env.DB.prepare(
      "UPDATE appointments SET status=?,updated_at=CURRENT_TIMESTAMP WHERE id=?"
    ).bind(status, id).run();
    if (!result.meta.changes) return json({ error: "Agendamento não encontrado." }, 404);
    if (status === "entregue" && existing) {
      try { await promoteLeadFromDeliveredD1(env, existing.whatsapp); } catch {}
    }
    return json({ ok: true });
  }

  const priceMatch = path.match(/^\/api\/admin\/appointments\/([^/]+)\/price$/);
  if (priceMatch && method === "PUT") {
    if (!await requireAdmin(request, env)) return json({ error: "PIN inválido." }, 401);
    await ensureCrmSchema(env);
    const id = parseId(priceMatch[1]);
    if (!id) return json({ error: "ID inválido." }, 400);
    const body = await readJson(request);
    const raw = body.price;
    const price = raw === null || raw === "" || raw === undefined ? null : Number(raw);
    if (price !== null && (!Number.isFinite(price) || price < 0 || price > 1000000)) {
      return json({ error: "Informe um valor válido." }, 400);
    }
    const result = await env.DB.prepare(
      "UPDATE appointments SET price=?,updated_at=CURRENT_TIMESTAMP WHERE id=?"
    ).bind(price, id).run();
    if (!result.meta.changes) return json({ error: "Agendamento não encontrado." }, 404);
    return json({ ok: true, price });
  }

  if (path === "/api/admin/dashboard" && method === "GET") {
    if (!await requireAdmin(request, env)) return json({ error: "PIN inválido." }, 401);
    await ensureCrmSchema(env);
    const [periods, closures, appointments, leads, events, config] = await Promise.all([
      env.DB.prepare(
        'SELECT id,date,start,"end",slots,services FROM availabilities ORDER BY date,start'
      ).all(),
      env.DB.prepare("SELECT date,reason FROM closures ORDER BY date").all(),
      env.DB.prepare(
        "SELECT id,date,time,client,whatsapp,vehicle,plate,service,status,observations,price,created_at " +
        "FROM appointments ORDER BY date DESC,time DESC"
      ).all(),
      env.DB.prepare("SELECT * FROM leads ORDER BY last_contact_at DESC").all(),
      env.DB.prepare(
        "SELECT id,event_type,source,service,created_at FROM lead_events ORDER BY created_at DESC LIMIT 5000"
      ).all(),
      getDashboardConfigD1(env)
    ]);
    return json({
      periodos: periods.results.map((period) => ({
        id: period.id,
        date: period.date,
        start: period.start,
        end: period.end,
        slots: period.slots,
        services: parseServices(period.services)
      })),
      folgas: closures.results.reduce((result, closure) => {
        result[closure.date] = closure.reason;
        return result;
      }, {}),
      agendamentos: appointments.results.map((a) => ({
        id: a.id,
        date: a.date,
        time: a.time,
        client: a.client,
        whatsapp: a.whatsapp,
        phoneDigits: normalizePhoneDigits(a.whatsapp),
        vehicle: a.vehicle || "",
        plate: a.plate || "",
        service: a.service,
        status: a.status,
        observations: a.observations || "",
        price: a.price == null ? null : Number(a.price),
        createdAt: a.created_at || null
      })),
      leads: leads.results.map(serializeLeadRow),
      events: events.results.map((ev) => ({
        id: ev.id,
        eventType: ev.event_type,
        source: ev.source || "vitrine",
        service: ev.service || "",
        createdAt: ev.created_at || new Date().toISOString()
      })),
      config
    });
  }

  if (path === "/api/admin/leads" && method === "POST") {
    if (!await requireAdmin(request, env)) return json({ error: "PIN inválido." }, 401);
    const body = await readJson(request);
    const digits = normalizePhoneDigits(body.whatsapp);
    if (digits.length < 10 || digits.length > 11) {
      return json({ error: "Informe um WhatsApp válido com DDD." }, 400);
    }
    if (!cleanText(body.name, 120)) {
      return json({ error: "Informe o nome do contato." }, 400);
    }
    const lead = await upsertLeadD1(env, {
      name: body.name,
      whatsapp: body.whatsapp,
      vehicle: body.vehicle,
      plate: body.plate,
      interest: body.interest,
      source: body.source || "manual",
      optInPromo: body.optInPromo === undefined ? true : Boolean(body.optInPromo),
      notes: body.notes,
      forceStage: LEAD_STAGES.includes(body.stage) ? body.stage : "novo",
      incrementContact: false
    });
    return json({ lead }, 201);
  }

  if (path === "/api/admin/leads/sync" && method === "POST") {
    if (!await requireAdmin(request, env)) return json({ error: "PIN inválido." }, 401);
    await ensureCrmSchema(env);
    const rows = await env.DB.prepare(
      "SELECT date,time,client,whatsapp,vehicle,plate,service,status FROM appointments ORDER BY date,time"
    ).all();
    const byPhone = new Map();
    for (const appt of rows.results) {
      const digits = normalizePhoneDigits(appt.whatsapp);
      if (digits.length < 10 || digits.length > 11) continue;
      if (!byPhone.has(digits)) byPhone.set(digits, []);
      byPhone.get(digits).push(appt);
    }
    let synced = 0;
    for (const [digits, list] of byPhone.entries()) {
      const latest = list[list.length - 1];
      const delivered = list.filter((a) => a.status === "entregue").length;
      const active = list.filter((a) => a.status !== "cancelado").length;
      const stage = delivered >= 2 ? "recorrente" : delivered === 1 ? "cliente" : active >= 1 ? "agendado" : "perdido";
      const lastIso = `${latest.date}T${latest.time || "12:00"}:00`;
      const existing = await env.DB.prepare(
        "SELECT * FROM leads WHERE phone_digits=? LIMIT 1"
      ).bind(digits).first();
      if (!existing) {
        await env.DB.prepare(
          "INSERT INTO leads (id,name,whatsapp,phone_digits,vehicle,plate,interest,source,stage,opt_in_promo,notes,contact_count,last_contact_at,created_at,updated_at) " +
          "VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)"
        ).bind(
          crypto.randomUUID(), cleanText(latest.client, 120), formatPhoneBr(digits), digits,
          cleanText(latest.vehicle, 120), cleanText(latest.plate, 12).toUpperCase(),
          cleanText(latest.service, 80), "agendamento", stage, 1, "", list.length,
          lastIso, new Date().toISOString(), new Date().toISOString()
        ).run();
        synced++;
      } else {
        const nextCount = Math.max(Number(existing.contact_count || 1), list.length);
        let nextStage = existing.stage || "novo";
        if (delivered >= 2) nextStage = "recorrente";
        else if (delivered === 1 && ["novo", "contatado", "agendado", "perdido", "inativo"].includes(nextStage)) nextStage = "cliente";
        else if (active >= 1 && ["novo", "contatado", "perdido", "inativo"].includes(nextStage)) nextStage = "agendado";
        const nextVehicle = existing.vehicle || cleanText(latest.vehicle, 120);
        const nextPlate = existing.plate || cleanText(latest.plate, 12).toUpperCase();
        if (
          nextCount !== Number(existing.contact_count || 1) ||
          nextStage !== existing.stage ||
          nextVehicle !== existing.vehicle ||
          nextPlate !== existing.plate
        ) {
          await env.DB.prepare(
            "UPDATE leads SET contact_count=?,stage=?,vehicle=?,plate=?,updated_at=? WHERE id=?"
          ).bind(nextCount, nextStage, nextVehicle, nextPlate, new Date().toISOString(), existing.id).run();
          synced++;
        }
      }
    }
    return json({ ok: true, synced });
  }

  const leadPromoMatch = path.match(/^\/api\/admin\/leads\/([^/]+)\/promo$/);
  if (leadPromoMatch && method === "POST") {
    if (!await requireAdmin(request, env)) return json({ error: "PIN inválido." }, 401);
    await ensureCrmSchema(env);
    const id = parseId(leadPromoMatch[1]);
    if (!id) return json({ error: "ID inválido." }, 400);
    const existing = await env.DB.prepare("SELECT * FROM leads WHERE id=? LIMIT 1").bind(id).first();
    if (!existing) return json({ error: "Lead não encontrado." }, 404);
    const nowIso = new Date().toISOString();
    const nextStage = existing.stage === "novo" ? "contatado" : existing.stage;
    await env.DB.prepare(
      "UPDATE leads SET last_promo_at=?,stage=?,updated_at=? WHERE id=?"
    ).bind(nowIso, nextStage, nowIso, id).run();
    const updated = await env.DB.prepare("SELECT * FROM leads WHERE id=? LIMIT 1").bind(id).first();
    return json({ lead: serializeLeadRow(updated) });
  }

  const leadMatch = path.match(/^\/api\/admin\/leads\/([^/]+)$/);
  if (leadMatch && method === "PUT") {
    if (!await requireAdmin(request, env)) return json({ error: "PIN inválido." }, 401);
    await ensureCrmSchema(env);
    const id = parseId(leadMatch[1]);
    if (!id) return json({ error: "ID inválido." }, 400);
    const existing = await env.DB.prepare("SELECT * FROM leads WHERE id=? LIMIT 1").bind(id).first();
    if (!existing) return json({ error: "Lead não encontrado." }, 404);
    const body = await readJson(request);
    let nextName = existing.name;
    let nextWhatsapp = existing.whatsapp;
    let nextDigits = existing.phone_digits;
    if (body.name !== undefined) {
      nextName = cleanText(body.name, 120);
      if (!nextName) return json({ error: "Informe o nome do contato." }, 400);
    }
    if (body.whatsapp !== undefined) {
      const d = normalizePhoneDigits(body.whatsapp);
      if (d.length < 10 || d.length > 11) {
        return json({ error: "Informe um WhatsApp válido com DDD." }, 400);
      }
      if (d !== existing.phone_digits) {
        const dup = await env.DB.prepare(
          "SELECT 1 FROM leads WHERE phone_digits=? AND id<>? LIMIT 1"
        ).bind(d, id).first();
        if (dup) return json({ error: "Já existe um lead com esse WhatsApp." }, 409);
      }
      nextDigits = d;
      nextWhatsapp = formatPhoneBr(d);
    }
    const nextVehicle = body.vehicle !== undefined ? cleanText(body.vehicle, 120) : existing.vehicle;
    const nextPlate = body.plate !== undefined ? cleanText(body.plate, 12).toUpperCase() : existing.plate;
    const nextInterest = body.interest !== undefined ? cleanText(body.interest, 80) : existing.interest;
    const nextSource = body.source !== undefined && LEAD_SOURCES.includes(body.source) ? body.source : existing.source;
    let nextStage = existing.stage;
    if (body.stage !== undefined) {
      if (!LEAD_STAGES.includes(body.stage)) return json({ error: "Etapa inválida." }, 400);
      nextStage = body.stage;
    }
    const nextOptIn = body.optInPromo !== undefined ? (body.optInPromo ? 1 : 0) : existing.opt_in_promo;
    const nextNotes = body.notes !== undefined ? cleanText(body.notes, 600) : existing.notes;
    const nextLastPromo = body.lastPromoAt !== undefined ? (body.lastPromoAt || null) : existing.last_promo_at;
    await env.DB.prepare(
      "UPDATE leads SET name=?,whatsapp=?,phone_digits=?,vehicle=?,plate=?,interest=?,source=?,stage=?,opt_in_promo=?,notes=?,last_promo_at=?,updated_at=? WHERE id=?"
    ).bind(
      nextName, nextWhatsapp, nextDigits, nextVehicle, nextPlate, nextInterest,
      nextSource, nextStage, nextOptIn, nextNotes, nextLastPromo, new Date().toISOString(), id
    ).run();
    const updated = await env.DB.prepare("SELECT * FROM leads WHERE id=? LIMIT 1").bind(id).first();
    return json({ lead: serializeLeadRow(updated) });
  }

  if (leadMatch && method === "DELETE") {
    if (!await requireAdmin(request, env)) return json({ error: "PIN inválido." }, 401);
    await ensureCrmSchema(env);
    const id = parseId(leadMatch[1]);
    if (!id) return json({ error: "ID inválido." }, 400);
    const result = await env.DB.prepare("DELETE FROM leads WHERE id=?").bind(id).run();
    if (!result.meta.changes) return json({ error: "Lead não encontrado." }, 404);
    return json({ ok: true });
  }

  if (path === "/api/admin/dashboard/config" && method === "PUT") {
    if (!await requireAdmin(request, env)) return json({ error: "PIN inválido." }, 401);
    const body = await readJson(request);
    const current = await getDashboardConfigD1(env);
    const servicePrices = Object.assign({}, current.servicePrices);
    if (body.servicePrices && typeof body.servicePrices === "object") {
      for (const [k, v] of Object.entries(body.servicePrices)) {
        const num = Number(v);
        if (Number.isFinite(num) && num >= 0 && num <= 1000000) {
          servicePrices[cleanText(k, 40)] = num;
        }
      }
    }
    const nextConfig = {
      servicePrices,
      metaMensalFaturamento: Math.max(0, Number(body.metaMensalFaturamento ?? current.metaMensalFaturamento) || 0),
      diasRetornoLembrete: Math.min(365, Math.max(7, Math.round(Number(body.diasRetornoLembrete ?? current.diasRetornoLembrete) || 30))),
      diasSemPromo: Math.min(180, Math.max(1, Math.round(Number(body.diasSemPromo ?? current.diasSemPromo) || 15)))
    };
    await env.DB.prepare(
      "INSERT INTO app_configs (key,value_json,updated_at) VALUES (?,?,?) " +
      "ON CONFLICT(key) DO UPDATE SET value_json=excluded.value_json,updated_at=excluded.updated_at"
    ).bind("dashboard", JSON.stringify(nextConfig), new Date().toISOString()).run();
    return json({ ok: true, config: nextConfig });
  }

  if (path === "/api/public/leads" && method === "POST") {
    const body = await readJson(request);
    const digits = normalizePhoneDigits(body.whatsapp);
    if (digits.length < 10 || digits.length > 11) {
      return json({ error: "Informe seu WhatsApp com DDD." }, 400);
    }
    if (!cleanText(body.name, 120)) {
      return json({ error: "Informe seu nome." }, 400);
    }
    const allowedPublicSources = ["whatsapp-vitrine", "whatsapp-agendamento", "whatsapp-sem-horario", "formulario-promo"];
    const lead = await upsertLeadD1(env, {
      name: body.name,
      whatsapp: body.whatsapp,
      vehicle: body.vehicle,
      plate: body.plate,
      interest: body.interest,
      source: allowedPublicSources.includes(body.source) ? body.source : "formulario-promo",
      optInPromo: body.optInPromo === undefined ? true : Boolean(body.optInPromo),
      notes: body.notes,
      incrementContact: true
    });
    return json({ ok: true, id: lead.id }, 201);
  }

  if (path === "/api/public/events" && method === "POST") {
    await ensureCrmSchema(env);
    const body = await readJson(request);
    if (!EVENT_TYPES.includes(body.eventType)) {
      return json({ error: "Evento inválido." }, 400);
    }
    await env.DB.prepare(
      "INSERT INTO lead_events (id,event_type,source,service,created_at) VALUES (?,?,?,?,?)"
    ).bind(
      crypto.randomUUID(),
      body.eventType,
      cleanText(body.source || "vitrine", 40),
      cleanText(body.service || "", 60),
      new Date().toISOString()
    ).run();
    return json({ ok: true }, 201);
  }

  if (path === "/api/public/availability" && method === "GET") {
    const days = Math.min(31, Math.max(1, Number(url.searchParams.get("days")) || 14));
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const end = new Date(today);
    end.setDate(end.getDate() + days - 1);
    const from = isoDate(today);
    const to = isoDate(end);
    const [periods, closures, appointments] = await Promise.all([
      env.DB.prepare(
        'SELECT id,date,start,"end",slots,services FROM availabilities ' +
        "WHERE date>=? AND date<=? ORDER BY date,start"
      ).bind(from, to).all(),
      env.DB.prepare(
        "SELECT date,reason FROM closures WHERE date>=? AND date<=?"
      ).bind(from, to).all(),
      env.DB.prepare(
        "SELECT date,time FROM appointments WHERE date>=? AND date<=? AND status!='cancelado'"
      ).bind(from, to).all()
    ]);
    const closureDates = new Set(closures.results.map((closure) => closure.date));
    const result = [];
    for (let offset = 0; offset < days; offset++) {
      const date = new Date(today);
      date.setDate(date.getDate() + offset);
      const iso = isoDate(date);
      if (closureDates.has(iso)) {
        result.push({ date: iso, periods: [] });
        continue;
      }
      const periodsForDate = periods.results.filter((period) => period.date === iso);
      const periodData = periodsForDate.map((period) => {
        const occupiedAppointments = appointments.results.filter((appointment) =>
          appointment.date === iso &&
          toMinutes(appointment.time) >= toMinutes(period.start) &&
          toMinutes(appointment.time) < toMinutes(period.end)
        );
        return publicAvailability(period, occupiedAppointments);
      });
      result.push({ date: iso, periods: periodData });
    }
    return json({ days: result });
  }

  if (path === "/api/appointments" && method === "POST") {
    const {
      date, time, service, client, whatsapp, vehicle, plate, observations
    } = await readJson(request);
    if (!isDate(date) || !isTime(time) || !service || !client || !whatsapp) {
      return json({ error: "Preencha data, horário, serviço, nome e WhatsApp." }, 400);
    }
    const period = await env.DB.prepare(
      'SELECT id,date,start,"end",slots,services FROM availabilities ' +
      'WHERE date=? AND start<=? AND "end">? AND ' +
      "(EXISTS (SELECT 1 FROM json_each(services) WHERE value='todos') OR " +
      "EXISTS (SELECT 1 FROM json_each(services) WHERE value=?)) LIMIT 1"
    ).bind(date, time, time, service).first();
    if (!period) return json({ error: "Este horário não está mais disponível." }, 409);
    if (!periodStartTimes(period).includes(time)) {
      return json({ error: "Escolha um dos horários iniciais disponíveis." }, 409);
    }
    const closure = await env.DB.prepare(
      "SELECT 1 FROM closures WHERE date=? LIMIT 1"
    ).bind(date).first();
    if (closure) return json({ error: "A loja marcou este dia sem atendimento." }, 409);
    const duration = serviceDurations[service] || 60;
    if (toMinutes(time) + duration > toMinutes(period.end)) {
      return json({ error: "O serviço não cabe neste período." }, 409);
    }
    const occupied = await env.DB.prepare(
      "SELECT time FROM appointments " +
      "WHERE date=? AND status!='cancelado' AND time>=? AND time<?"
    ).bind(date, period.start, period.end).all();
    const occupiedStarts = new Set(occupied.results.map((appointment) =>
      nearestPeriodStart(period, appointment.time)
    ));
    if (occupiedStarts.has(time)) {
      return json({ error: "Todas as vagas deste período foram preenchidas." }, 409);
    }
    const id = crypto.randomUUID();
    await env.DB.prepare(
      "INSERT INTO appointments " +
      "(id,date,time,client,whatsapp,vehicle,plate,service,status,observations) " +
      "VALUES (?,?,?,?,?,?,?,?,?,?)"
    ).bind(
      id, date, time, String(client).trim(), String(whatsapp).trim(),
      String(vehicle || "").trim(), String(plate || "").trim().toUpperCase(),
      service, "solicitado", String(observations || "").trim()
    ).run();
    try {
      await upsertLeadD1(env, {
        name: client,
        whatsapp,
        vehicle,
        plate,
        interest: service,
        source: "agendamento",
        forceStage: "agendado",
        incrementContact: true
      });
    } catch {}
    return json({ id }, 201);
  }

  return json({ error: "Endpoint não encontrado." }, 404);
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname.startsWith("/api/")) {
      try {
        return await handleApi(request, env, url);
      } catch (error) {
        console.error("Erro na API:", error);
        return json({ error: error.message || "Erro interno do servidor." }, 500);
      }
    }
    if (!env.ASSETS) return new Response("Assets não configurados.", { status: 500 });
    return env.ASSETS.fetch(request);
  }
};
