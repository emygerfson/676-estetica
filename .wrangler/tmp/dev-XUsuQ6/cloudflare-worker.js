var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });

// cloudflare-worker.js
var serviceDurations = {
  "lavagem-detalhada": 150,
  "lavagem-simples": 60,
  "lavagem-completa": 120,
  "insulfilm": 180,
  "polimento": 240,
  "cristalizacao": 180,
  "vitrificacao": 240,
  "higienizacao": 180
};
var statusFlow = {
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
__name(json, "json");
function pinHash(pin) {
  return crypto.subtle.digest("SHA-256", new TextEncoder().encode(String(pin))).then((buffer) => Array.from(new Uint8Array(buffer)).map((byte) => byte.toString(16).padStart(2, "0")).join(""));
}
__name(pinHash, "pinHash");
function toMinutes(value) {
  const parts = String(value).split(":");
  return Number(parts[0]) * 60 + Number(parts[1] || 0);
}
__name(toMinutes, "toMinutes");
function minutesToTime(minutes) {
  return String(Math.floor(minutes / 60)).padStart(2, "0") + ":" + String(minutes % 60).padStart(2, "0");
}
__name(minutesToTime, "minutesToTime");
function periodStartTimes(period) {
  const duration = toMinutes(period.end) - toMinutes(period.start);
  const exactInterval = duration / period.slots;
  const interval = exactInterval < 30 ? Math.max(1, Math.round(exactInterval)) : Math.round(exactInterval / 30) * 30;
  const starts = [];
  for (let offset = 0; offset < duration && starts.length < period.slots; offset += interval) {
    starts.push(minutesToTime(toMinutes(period.start) + offset));
  }
  return starts;
}
__name(periodStartTimes, "periodStartTimes");
function nearestPeriodStart(period, time) {
  const starts = periodStartTimes(period);
  const target = toMinutes(time);
  return starts.reduce(
    (nearest, start) => Math.abs(toMinutes(start) - target) < Math.abs(toMinutes(nearest) - target) ? start : nearest
  );
}
__name(nearestPeriodStart, "nearestPeriodStart");
function isoDate(date) {
  return date.toISOString().slice(0, 10);
}
__name(isoDate, "isoDate");
function isDate(value) {
  return /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value + "T00:00:00Z"));
}
__name(isDate, "isDate");
function isTime(value) {
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
}
__name(isTime, "isTime");
function oidFilter(id) {
  return { $oid: id };
}
__name(oidFilter, "oidFilter");
function oidString(value) {
  return value && typeof value === "object" ? value.$oid : String(value || "");
}
__name(oidString, "oidString");
function parseObjectId(value) {
  return /^[0-9a-fA-F]{24}$/.test(String(value || "")) ? String(value) : null;
}
__name(parseObjectId, "parseObjectId");
async function dataApi(env, action, body) {
  if (!env.MONGODB_DATA_API_ENDPOINT) {
    throw new Error("MONGODB_DATA_API_ENDPOINT n\xE3o configurado.");
  }
  if (!env.MONGODB_DATA_API_KEY) {
    throw new Error("MONGODB_DATA_API_KEY n\xE3o configurado.");
  }
  const response = await fetch(env.MONGODB_DATA_API_ENDPOINT + "/action/" + action, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "api-key": env.MONGODB_DATA_API_KEY
    },
    body: JSON.stringify({
      dataSource: env.MONGODB_DATA_SOURCE || "Cluster0",
      database: env.MONGODB_DATABASE || "676_estetica",
      ...body
    })
  });
  const result = await response.json();
  if (!response.ok) {
    throw new Error(result.error || result.message || "Erro ao acessar o MongoDB Data API.");
  }
  return result;
}
__name(dataApi, "dataApi");
async function find(env, collection, filter, options = {}) {
  const result = await dataApi(env, "find", {
    collection,
    filter,
    ...options
  });
  return result.documents || [];
}
__name(find, "find");
async function findOne(env, collection, filter, options = {}) {
  const result = await dataApi(env, "findOne", {
    collection,
    filter,
    ...options
  });
  return result.document || null;
}
__name(findOne, "findOne");
async function insertOne(env, collection, document) {
  const result = await dataApi(env, "insertOne", { collection, document });
  return oidString(result.insertedId);
}
__name(insertOne, "insertOne");
async function updateOne(env, collection, filter, update, options = {}) {
  return dataApi(env, "updateOne", {
    collection,
    filter,
    update,
    ...options
  });
}
__name(updateOne, "updateOne");
async function deleteOne(env, collection, filter) {
  return dataApi(env, "deleteOne", { collection, filter });
}
__name(deleteOne, "deleteOne");
async function syncAdminPin(env) {
  if (!env.ADMIN_PIN) throw new Error("ADMIN_PIN n\xE3o configurado.");
  await updateOne(
    env,
    "settings",
    { key: "adminPin" },
    { $set: { key: "adminPin", valueHash: await pinHash(env.ADMIN_PIN) } },
    { upsert: true }
  );
}
__name(syncAdminPin, "syncAdminPin");
async function requireAdmin(request, env) {
  await syncAdminPin(env);
  const supplied = String(request.headers.get("x-admin-pin") || "");
  const setting = await findOne(env, "settings", { key: "adminPin" });
  return Boolean(setting && await pinHash(supplied) === setting.valueHash);
}
__name(requireAdmin, "requireAdmin");
function publicAvailability(period, occupiedAppointments) {
  const startTimes = periodStartTimes(period);
  const occupiedStarts = new Set(occupiedAppointments.map(
    (appointment) => nearestPeriodStart(period, appointment.time)
  ));
  const availableStarts = startTimes.filter((start) => !occupiedStarts.has(start));
  return {
    id: oidString(period._id),
    date: period.date,
    start: period.start,
    end: period.end,
    slots: period.slots,
    availableSlots: availableStarts.length,
    starts: availableStarts,
    services: period.services
  };
}
__name(publicAvailability, "publicAvailability");
async function readJson(request) {
  try {
    return await request.json();
  } catch {
    return {};
  }
}
__name(readJson, "readJson");
async function handleApi(request, env, url) {
  const path = url.pathname;
  const method = request.method;
  if (path === "/api/admin/login" && method === "POST") {
    if (!await requireAdmin(request, env)) return json({ error: "PIN inv\xE1lido." }, 401);
    return json({ ok: true });
  }
  if (path === "/api/admin/state" && method === "GET") {
    if (!await requireAdmin(request, env)) return json({ error: "PIN inv\xE1lido." }, 401);
    const [periods, closures, appointments] = await Promise.all([
      find(env, "availabilities", {}, { sort: { date: 1, start: 1 } }),
      find(env, "closures", {}, { sort: { date: 1 } }),
      find(env, "appointments", {}, { sort: { date: 1, time: 1 } })
    ]);
    return json({
      periodos: periods.map((period) => ({
        id: oidString(period._id),
        date: period.date,
        start: period.start,
        end: period.end,
        slots: period.slots,
        services: period.services
      })),
      folgas: closures.reduce((result, closure) => {
        result[closure.date] = closure.reason;
        return result;
      }, {}),
      agendamentos: appointments.map((appointment) => ({
        id: oidString(appointment._id),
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
    if (!await requireAdmin(request, env)) return json({ error: "PIN inv\xE1lido." }, 401);
    const { date, start, end, slots, services } = await readJson(request);
    if (!isDate(date) || !isTime(start) || !isTime(end) || toMinutes(end) <= toMinutes(start)) {
      return json({ error: "Data ou hor\xE1rio inv\xE1lido." }, 400);
    }
    if (!Number.isInteger(slots) || slots < 1 || !Array.isArray(services) || !services.length) {
      return json({ error: "Informe vagas e servi\xE7os v\xE1lidos." }, 400);
    }
    const conflict = await findOne(env, "availabilities", {
      date,
      start: { $lt: end },
      end: { $gt: start }
    });
    if (conflict) return json({ error: "Esse hor\xE1rio encosta em outro per\xEDodo j\xE1 cadastrado." }, 409);
    const id = await insertOne(env, "availabilities", { date, start, end, slots, services });
    await deleteOne(env, "closures", { date });
    return json({ id }, 201);
  }
  const availabilityMatch = path.match(/^\/api\/admin\/availability\/([^/]+)$/);
  if (availabilityMatch && method === "PUT") {
    if (!await requireAdmin(request, env)) return json({ error: "PIN inv\xE1lido." }, 401);
    const id = parseObjectId(availabilityMatch[1]);
    if (!id) return json({ error: "ID inv\xE1lido." }, 400);
    const { date, start, end, slots, services } = await readJson(request);
    if (!isDate(date) || !isTime(start) || !isTime(end) || toMinutes(end) <= toMinutes(start)) {
      return json({ error: "Data ou hor\xE1rio inv\xE1lido." }, 400);
    }
    if (!Number.isInteger(slots) || slots < 1 || !Array.isArray(services) || !services.length) {
      return json({ error: "Informe vagas e servi\xE7os v\xE1lidos." }, 400);
    }
    const conflict = await findOne(env, "availabilities", {
      _id: { $ne: oidFilter(id) },
      date,
      start: { $lt: end },
      end: { $gt: start }
    });
    if (conflict) return json({ error: "Esse hor\xE1rio encosta em outro per\xEDodo j\xE1 cadastrado." }, 409);
    const result = await updateOne(
      env,
      "availabilities",
      { _id: oidFilter(id) },
      { $set: { date, start, end, slots, services } }
    );
    if (!result.matchedCount) return json({ error: "Hor\xE1rio n\xE3o encontrado." }, 404);
    await deleteOne(env, "closures", { date });
    return json({ ok: true });
  }
  if (availabilityMatch && method === "DELETE") {
    if (!await requireAdmin(request, env)) return json({ error: "PIN inv\xE1lido." }, 401);
    const id = parseObjectId(availabilityMatch[1]);
    if (!id) return json({ error: "ID inv\xE1lido." }, 400);
    const result = await deleteOne(env, "availabilities", { _id: oidFilter(id) });
    if (!result.deletedCount) return json({ error: "Hor\xE1rio n\xE3o encontrado." }, 404);
    return json({ ok: true });
  }
  if (path === "/api/admin/closures" && method === "POST") {
    if (!await requireAdmin(request, env)) return json({ error: "PIN inv\xE1lido." }, 401);
    const { date, reason } = await readJson(request);
    if (!isDate(date)) return json({ error: "Data inv\xE1lida." }, 400);
    await updateOne(
      env,
      "closures",
      { date },
      { $set: { date, reason: String(reason || "Sem atendimento") } },
      { upsert: true }
    );
    return json({ ok: true }, 201);
  }
  const closureMatch = path.match(/^\/api\/admin\/closures\/([^/]+)$/);
  if (closureMatch && method === "DELETE") {
    if (!await requireAdmin(request, env)) return json({ error: "PIN inv\xE1lido." }, 401);
    if (!isDate(closureMatch[1])) return json({ error: "Data inv\xE1lida." }, 400);
    await deleteOne(env, "closures", { date: closureMatch[1] });
    return json({ ok: true });
  }
  const statusMatch = path.match(/^\/api\/admin\/appointments\/([^/]+)\/status$/);
  if (statusMatch && method === "PUT") {
    if (!await requireAdmin(request, env)) return json({ error: "PIN inv\xE1lido." }, 401);
    const id = parseObjectId(statusMatch[1]);
    if (!id) return json({ error: "ID inv\xE1lido." }, 400);
    const { status } = await readJson(request);
    if (!Object.prototype.hasOwnProperty.call(statusFlow, status)) {
      return json({ error: "Status inv\xE1lido." }, 400);
    }
    const result = await updateOne(
      env,
      "appointments",
      { _id: oidFilter(id) },
      { $set: { status } }
    );
    if (!result.matchedCount) return json({ error: "Agendamento n\xE3o encontrado." }, 404);
    return json({ ok: true });
  }
  if (path === "/api/public/availability" && method === "GET") {
    const days = Math.min(31, Math.max(1, Number(url.searchParams.get("days")) || 14));
    const today = /* @__PURE__ */ new Date();
    today.setHours(0, 0, 0, 0);
    const end = new Date(today);
    end.setDate(end.getDate() + days - 1);
    const from = isoDate(today);
    const to = isoDate(end);
    const [periods, closures, appointments] = await Promise.all([
      find(env, "availabilities", { date: { $gte: from, $lte: to } }, {
        sort: { date: 1, start: 1 }
      }),
      find(env, "closures", { date: { $gte: from, $lte: to } }),
      find(env, "appointments", {
        date: { $gte: from, $lte: to },
        status: { $ne: "cancelado" }
      })
    ]);
    const closureDates = new Set(closures.map((closure) => closure.date));
    const result = [];
    for (let offset = 0; offset < days; offset++) {
      const date = new Date(today);
      date.setDate(date.getDate() + offset);
      const iso = isoDate(date);
      if (closureDates.has(iso)) {
        result.push({ date: iso, periods: [] });
        continue;
      }
      const periodsForDate = periods.filter((period) => period.date === iso);
      const periodData = periodsForDate.map((period) => {
        const occupiedAppointments = appointments.filter(
          (appointment) => appointment.date === iso && toMinutes(appointment.time) >= toMinutes(period.start) && toMinutes(appointment.time) < toMinutes(period.end)
        );
        return publicAvailability(period, occupiedAppointments);
      });
      result.push({ date: iso, periods: periodData });
    }
    return json({ days: result });
  }
  if (path === "/api/appointments" && method === "POST") {
    const {
      date,
      time,
      service,
      client,
      whatsapp,
      vehicle,
      plate,
      observations
    } = await readJson(request);
    if (!isDate(date) || !isTime(time) || !service || !client || !whatsapp) {
      return json({ error: "Preencha data, hor\xE1rio, servi\xE7o, nome e WhatsApp." }, 400);
    }
    const period = await findOne(env, "availabilities", {
      date,
      start: { $lte: time },
      end: { $gt: time },
      $or: [{ services: "todos" }, { services: service }]
    });
    if (!period) return json({ error: "Este hor\xE1rio n\xE3o est\xE1 mais dispon\xEDvel." }, 409);
    if (!periodStartTimes(period).includes(time)) {
      return json({ error: "Escolha um dos hor\xE1rios iniciais dispon\xEDveis." }, 409);
    }
    const closure = await findOne(env, "closures", { date });
    if (closure) return json({ error: "A loja marcou este dia sem atendimento." }, 409);
    const duration = serviceDurations[service] || 60;
    if (toMinutes(time) + duration > toMinutes(period.end)) {
      return json({ error: "O servi\xE7o n\xE3o cabe neste per\xEDodo." }, 409);
    }
    const occupiedAppointments = await find(env, "appointments", {
      date,
      status: { $ne: "cancelado" },
      time: { $gte: period.start, $lt: period.end }
    });
    const occupiedStarts = new Set(occupiedAppointments.map(
      (appointment) => nearestPeriodStart(period, appointment.time)
    ));
    if (occupiedStarts.has(time)) {
      return json({ error: "Todas as vagas deste per\xEDodo foram preenchidas." }, 409);
    }
    const id = await insertOne(env, "appointments", {
      date,
      time,
      service,
      client: String(client).trim(),
      whatsapp: String(whatsapp).trim(),
      vehicle: String(vehicle || "").trim(),
      plate: String(plate || "").trim().toUpperCase(),
      observations: String(observations || "").trim(),
      status: "solicitado"
    });
    return json({ id }, 201);
  }
  return json({ error: "Endpoint n\xE3o encontrado." }, 404);
}
__name(handleApi, "handleApi");
var cloudflare_worker_default = {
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
    if (!env.ASSETS) return new Response("Assets n\xE3o configurados.", { status: 500 });
    return env.ASSETS.fetch(request);
  }
};

// node_modules/wrangler/templates/middleware/middleware-ensure-req-body-drained.ts
var drainBody = /* @__PURE__ */ __name(async (request, env, _ctx, middlewareCtx) => {
  try {
    return await middlewareCtx.next(request, env);
  } finally {
    try {
      if (request.body !== null && !request.bodyUsed) {
        const reader = request.body.getReader();
        while (!(await reader.read()).done) {
        }
      }
    } catch (e) {
      console.error("Failed to drain the unused request body.", e);
    }
  }
}, "drainBody");
var middleware_ensure_req_body_drained_default = drainBody;

// node_modules/wrangler/templates/middleware/middleware-miniflare3-json-error.ts
function reduceError(e) {
  return {
    name: e?.name,
    message: e?.message ?? String(e),
    stack: e?.stack,
    cause: e?.cause === void 0 ? void 0 : reduceError(e.cause)
  };
}
__name(reduceError, "reduceError");
var jsonError = /* @__PURE__ */ __name(async (request, env, _ctx, middlewareCtx) => {
  try {
    return await middlewareCtx.next(request, env);
  } catch (e) {
    const error = reduceError(e);
    const body = JSON.stringify(error);
    const headers = {
      "Content-Type": "application/json",
      "MF-Experimental-Error-Stack": "true"
    };
    const encoded = encodeURIComponent(body);
    if (encoded.length <= 8192) {
      headers["MF-Experimental-Error-Stack-Payload"] = encoded;
    }
    return new Response(body, { status: 500, headers });
  }
}, "jsonError");
var middleware_miniflare3_json_error_default = jsonError;

// .wrangler/tmp/bundle-BTMt1a/middleware-insertion-facade.js
var __INTERNAL_WRANGLER_MIDDLEWARE__ = [
  middleware_ensure_req_body_drained_default,
  middleware_miniflare3_json_error_default
];
var middleware_insertion_facade_default = cloudflare_worker_default;

// node_modules/wrangler/templates/middleware/common.ts
var __facade_middleware__ = [];
function __facade_register__(...args) {
  __facade_middleware__.push(...args.flat());
}
__name(__facade_register__, "__facade_register__");
function __facade_invokeChain__(request, env, ctx, dispatch, middlewareChain) {
  const [head, ...tail] = middlewareChain;
  const middlewareCtx = {
    dispatch,
    next(newRequest, newEnv) {
      return __facade_invokeChain__(newRequest, newEnv, ctx, dispatch, tail);
    }
  };
  return head(request, env, ctx, middlewareCtx);
}
__name(__facade_invokeChain__, "__facade_invokeChain__");
function __facade_invoke__(request, env, ctx, dispatch, finalMiddleware) {
  return __facade_invokeChain__(request, env, ctx, dispatch, [
    ...__facade_middleware__,
    finalMiddleware
  ]);
}
__name(__facade_invoke__, "__facade_invoke__");

// .wrangler/tmp/bundle-BTMt1a/middleware-loader.entry.ts
var __Facade_ScheduledController__ = class ___Facade_ScheduledController__ {
  constructor(scheduledTime, cron, noRetry) {
    this.scheduledTime = scheduledTime;
    this.cron = cron;
    this.#noRetry = noRetry;
  }
  scheduledTime;
  cron;
  static {
    __name(this, "__Facade_ScheduledController__");
  }
  #noRetry;
  noRetry() {
    if (!(this instanceof ___Facade_ScheduledController__)) {
      throw new TypeError("Illegal invocation");
    }
    this.#noRetry();
  }
};
function wrapExportedHandler(worker) {
  if (__INTERNAL_WRANGLER_MIDDLEWARE__ === void 0 || __INTERNAL_WRANGLER_MIDDLEWARE__.length === 0) {
    return worker;
  }
  for (const middleware of __INTERNAL_WRANGLER_MIDDLEWARE__) {
    __facade_register__(middleware);
  }
  const fetchDispatcher = /* @__PURE__ */ __name(function(request, env, ctx) {
    if (worker.fetch === void 0) {
      throw new Error("Handler does not export a fetch() function.");
    }
    return worker.fetch(request, env, ctx);
  }, "fetchDispatcher");
  return {
    ...worker,
    fetch(request, env, ctx) {
      const dispatcher = /* @__PURE__ */ __name(function(type, init) {
        if (type === "scheduled" && worker.scheduled !== void 0) {
          const controller = new __Facade_ScheduledController__(
            Date.now(),
            init.cron ?? "",
            () => {
            }
          );
          return worker.scheduled(controller, env, ctx);
        }
      }, "dispatcher");
      return __facade_invoke__(request, env, ctx, dispatcher, fetchDispatcher);
    }
  };
}
__name(wrapExportedHandler, "wrapExportedHandler");
function wrapWorkerEntrypoint(klass) {
  if (__INTERNAL_WRANGLER_MIDDLEWARE__ === void 0 || __INTERNAL_WRANGLER_MIDDLEWARE__.length === 0) {
    return klass;
  }
  for (const middleware of __INTERNAL_WRANGLER_MIDDLEWARE__) {
    __facade_register__(middleware);
  }
  return class extends klass {
    #fetchDispatcher = /* @__PURE__ */ __name((request, env, ctx) => {
      this.env = env;
      this.ctx = ctx;
      if (super.fetch === void 0) {
        throw new Error("Entrypoint class does not define a fetch() function.");
      }
      return super.fetch(request);
    }, "#fetchDispatcher");
    #dispatcher = /* @__PURE__ */ __name((type, init) => {
      if (type === "scheduled" && super.scheduled !== void 0) {
        const controller = new __Facade_ScheduledController__(
          Date.now(),
          init.cron ?? "",
          () => {
          }
        );
        return super.scheduled(controller);
      }
    }, "#dispatcher");
    fetch(request) {
      return __facade_invoke__(
        request,
        this.env,
        this.ctx,
        this.#dispatcher,
        this.#fetchDispatcher
      );
    }
  };
}
__name(wrapWorkerEntrypoint, "wrapWorkerEntrypoint");
var WRAPPED_ENTRY;
if (typeof middleware_insertion_facade_default === "object") {
  WRAPPED_ENTRY = wrapExportedHandler(middleware_insertion_facade_default);
} else if (typeof middleware_insertion_facade_default === "function") {
  WRAPPED_ENTRY = wrapWorkerEntrypoint(middleware_insertion_facade_default);
}
var middleware_loader_entry_default = WRAPPED_ENTRY;
export {
  __INTERNAL_WRANGLER_MIDDLEWARE__,
  middleware_loader_entry_default as default
};
//# sourceMappingURL=cloudflare-worker.js.map
