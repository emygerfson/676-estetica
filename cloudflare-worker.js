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
    const result = await env.DB.prepare(
      "UPDATE appointments SET status=?,updated_at=CURRENT_TIMESTAMP WHERE id=?"
    ).bind(status, id).run();
    if (!result.meta.changes) return json({ error: "Agendamento não encontrado." }, 404);
    return json({ ok: true });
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
