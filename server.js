require("dotenv").config();

const crypto = require("crypto");
const express = require("express");
const mongoose = require("mongoose");

const app = express();
const PORT = Number(process.env.PORT || 3000);
const MONGODB_URI = process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/676_estetica";
const ADMIN_PIN = process.env.ADMIN_PIN || "1234";

app.use(express.json({ limit: "50kb" }));

const availabilitySchema = new mongoose.Schema({
  date: { type: String, required: true, index: true },
  start: { type: String, required: true },
  end: { type: String, required: true },
  slots: { type: Number, required: true, min: 1 },
  services: { type: [String], required: true }
}, { timestamps: true });

const closureSchema = new mongoose.Schema({
  date: { type: String, required: true, unique: true },
  reason: { type: String, default: "" }
}, { timestamps: true });

const appointmentSchema = new mongoose.Schema({
  date: { type: String, required: true, index: true },
  time: { type: String, required: true },
  client: { type: String, required: true },
  whatsapp: { type: String, required: true },
  vehicle: { type: String, default: "" },
  plate: { type: String, default: "" },
  service: { type: String, required: true },
  status: {
    type: String,
    enum: ["solicitado", "confirmado", "em-servico", "pronto", "entregue", "cancelado"],
    default: "solicitado"
  },
  observations: { type: String, default: "" },
  price: { type: Number, default: null }
}, { timestamps: true });

const leadSchema = new mongoose.Schema({
  name: { type: String, required: true },
  whatsapp: { type: String, required: true },
  phoneDigits: { type: String, required: true, unique: true, index: true },
  vehicle: { type: String, default: "" },
  plate: { type: String, default: "" },
  interest: { type: String, default: "" },
  source: { type: String, default: "manual" },
  stage: {
    type: String,
    enum: ["novo", "contatado", "agendado", "cliente", "recorrente", "inativo", "perdido"],
    default: "novo"
  },
  optInPromo: { type: Boolean, default: true },
  notes: { type: String, default: "" },
  contactCount: { type: Number, default: 1 },
  lastContactAt: { type: Date, default: Date.now },
  lastPromoAt: { type: Date, default: null }
}, { timestamps: true });

const leadEventSchema = new mongoose.Schema({
  eventType: { type: String, required: true },
  source: { type: String, default: "vitrine" },
  service: { type: String, default: "" }
}, { timestamps: true });

const appConfigSchema = new mongoose.Schema({
  key: { type: String, required: true, unique: true },
  value: { type: mongoose.Schema.Types.Mixed, default: {} }
}, { timestamps: true });

const settingSchema = new mongoose.Schema({
  key: { type: String, required: true, unique: true },
  valueHash: { type: String, required: true }
}, { timestamps: true });

const Availability = mongoose.model("Availability", availabilitySchema);
const Closure = mongoose.model("Closure", closureSchema);
const Appointment = mongoose.model("Appointment", appointmentSchema);
const Lead = mongoose.model("Lead", leadSchema);
const LeadEvent = mongoose.model("LeadEvent", leadEventSchema);
const AppConfig = mongoose.model("AppConfig", appConfigSchema);
const Setting = mongoose.model("Setting", settingSchema);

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

function serializeLead(lead) {
  return {
    id: String(lead._id),
    name: lead.name,
    whatsapp: lead.whatsapp,
    phoneDigits: lead.phoneDigits,
    vehicle: lead.vehicle || "",
    plate: lead.plate || "",
    interest: lead.interest || "",
    source: lead.source || "manual",
    stage: lead.stage || "novo",
    optInPromo: lead.optInPromo !== false,
    notes: lead.notes || "",
    contactCount: Number(lead.contactCount || 1),
    lastContactAt: lead.lastContactAt ? new Date(lead.lastContactAt).toISOString() : new Date().toISOString(),
    lastPromoAt: lead.lastPromoAt ? new Date(lead.lastPromoAt).toISOString() : null,
    createdAt: lead.createdAt ? new Date(lead.createdAt).toISOString() : new Date().toISOString()
  };
}

async function upsertLeadRecord({ name, whatsapp, vehicle, plate, interest, source, optInPromo, notes, forceStage, incrementContact = true, contactAt }) {
  const digits = normalizePhoneDigits(whatsapp);
  if (digits.length < 10 || digits.length > 11) return null;
  const displayPhone = formatPhoneBr(digits);
  const safeName = cleanText(name, 120) || "Contato WhatsApp";
  const safeSource = LEAD_SOURCES.includes(source) ? source : "manual";
  const safeVehicle = cleanText(vehicle, 120);
  const safePlate = cleanText(plate, 12).toUpperCase();
  const safeInterest = cleanText(interest, 80);
  const safeNotes = cleanText(notes, 600);
  const when = contactAt ? new Date(contactAt) : new Date();

  const existing = await Lead.findOne({ phoneDigits: digits });
  if (!existing) {
    const initialStage = LEAD_STAGES.includes(forceStage) ? forceStage : "novo";
    return await Lead.create({
      name: safeName,
      whatsapp: displayPhone,
      phoneDigits: digits,
      vehicle: safeVehicle,
      plate: safePlate,
      interest: safeInterest,
      source: safeSource,
      stage: initialStage,
      optInPromo: optInPromo === undefined ? true : Boolean(optInPromo),
      notes: safeNotes,
      contactCount: 1,
      lastContactAt: when
    });
  }

  if (safeName && safeName !== "Contato WhatsApp") existing.name = safeName;
  existing.whatsapp = displayPhone;
  if (safeVehicle) existing.vehicle = safeVehicle;
  if (safePlate) existing.plate = safePlate;
  if (safeInterest) existing.interest = safeInterest;
  if (safeNotes) {
    existing.notes = existing.notes
      ? `${existing.notes}\n${safeNotes}`.slice(0, 600)
      : safeNotes;
  }
  if (optInPromo !== undefined) existing.optInPromo = Boolean(optInPromo);
  if (incrementContact) existing.contactCount = Number(existing.contactCount || 1) + 1;
  if (!existing.lastContactAt || when > existing.lastContactAt) existing.lastContactAt = when;

  if (forceStage === "agendado" && ["novo", "contatado", "perdido", "inativo"].includes(existing.stage)) {
    existing.stage = "agendado";
  } else if (forceStage === "cliente" && ["novo", "contatado", "agendado", "perdido", "inativo"].includes(existing.stage)) {
    existing.stage = "cliente";
  } else if (forceStage === "recorrente") {
    existing.stage = "recorrente";
  }
  await existing.save();
  return existing;
}

async function promoteLeadFromDeliveredAppointments(whatsapp) {
  const digits = normalizePhoneDigits(whatsapp);
  if (digits.length < 10) return;
  const allAppointments = await Appointment.find({ status: "entregue" }).lean();
  const deliveredCount = allAppointments.filter((a) => normalizePhoneDigits(a.whatsapp) === digits).length;
  if (deliveredCount >= 2) {
    await Lead.updateOne({ phoneDigits: digits }, { $set: { stage: "recorrente" } });
  } else if (deliveredCount === 1) {
    await Lead.updateOne(
      { phoneDigits: digits, stage: { $in: ["novo", "contatado", "agendado", "inativo", "perdido"] } },
      { $set: { stage: "cliente" } }
    );
  }
}

async function getDashboardConfig() {
  const row = await AppConfig.findOne({ key: "dashboard" }).lean();
  const saved = (row && row.value) || {};
  return {
    servicePrices: Object.assign({}, DEFAULT_DASHBOARD_CONFIG.servicePrices, saved.servicePrices || {}),
    metaMensalFaturamento: Number(saved.metaMensalFaturamento || DEFAULT_DASHBOARD_CONFIG.metaMensalFaturamento),
    diasRetornoLembrete: Number(saved.diasRetornoLembrete || DEFAULT_DASHBOARD_CONFIG.diasRetornoLembrete),
    diasSemPromo: Number(saved.diasSemPromo || DEFAULT_DASHBOARD_CONFIG.diasSemPromo)
  };
}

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

function pinHash(pin) {
  return crypto.createHash("sha256").update(String(pin)).digest("hex");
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

function activeAppointmentFilter(date) {
  return { date, status: { $ne: "cancelado" } };
}

function parseObjectId(value) {
  return mongoose.isValidObjectId(value) ? value : null;
}

async function requireAdmin(req, res, next) {
  try {
    const supplied = String(req.get("x-admin-pin") || "");
    const setting = await Setting.findOne({ key: "adminPin" }).lean();
    if (!setting || pinHash(supplied) !== setting.valueHash) {
      return res.status(401).json({ error: "PIN inválido." });
    }
    next();
  } catch (error) {
    next(error);
  }
}

function publicAvailability(period, occupiedAppointments) {
  const startTimes = periodStartTimes(period);
  const occupiedStarts = new Set(occupiedAppointments.map((appointment) =>
    nearestPeriodStart(period, appointment.time)
  ));
  const availableStarts = startTimes.filter((start) => !occupiedStarts.has(start));
  return {
    id: String(period._id),
    date: period.date,
    start: period.start,
    end: period.end,
    slots: period.slots,
    availableSlots: availableStarts.length,
    starts: availableStarts,
    services: period.services
  };
}

app.post("/api/admin/login", requireAdmin, (req, res) => {
  res.json({ ok: true });
});

app.get("/api/admin/state", requireAdmin, async (req, res, next) => {
  try {
    const [periods, closures, appointments] = await Promise.all([
      Availability.find().sort({ date: 1, start: 1 }).lean(),
      Closure.find().sort({ date: 1 }).lean(),
      Appointment.find().sort({ date: 1, time: 1 }).lean()
    ]);

    res.json({
      periodos: periods.map((period) => ({
        id: String(period._id),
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
        id: String(appointment._id),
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
  } catch (error) {
    next(error);
  }
});

app.post("/api/admin/availability", requireAdmin, async (req, res, next) => {
  try {
    const { date, start, end, slots, services } = req.body;
    if (!isDate(date) || !isTime(start) || !isTime(end) || toMinutes(end) <= toMinutes(start)) {
      return res.status(400).json({ error: "Data ou horário inválido." });
    }
    if (!Number.isInteger(slots) || slots < 1 || !Array.isArray(services) || !services.length) {
      return res.status(400).json({ error: "Informe vagas e serviços válidos." });
    }
    const conflict = await Availability.findOne({
      date,
      start: { $lt: end },
      end: { $gt: start }
    }).lean();
    if (conflict) {
      return res.status(409).json({ error: "Esse horário encosta em outro período já cadastrado." });
    }
    const period = await Availability.create({ date, start, end, slots, services });
    await Closure.deleteOne({ date });
    res.status(201).json({ id: String(period._id) });
  } catch (error) {
    next(error);
  }
});

app.put("/api/admin/availability/:id", requireAdmin, async (req, res, next) => {
  try {
    const id = parseObjectId(req.params.id);
    if (!id) return res.status(400).json({ error: "ID inválido." });
    const { date, start, end, slots, services } = req.body;
    if (!isDate(date) || !isTime(start) || !isTime(end) || toMinutes(end) <= toMinutes(start)) {
      return res.status(400).json({ error: "Data ou horário inválido." });
    }
    if (!Number.isInteger(slots) || slots < 1 || !Array.isArray(services) || !services.length) {
      return res.status(400).json({ error: "Informe vagas e serviços válidos." });
    }
    const conflict = await Availability.findOne({
      _id: { $ne: id },
      date,
      start: { $lt: end },
      end: { $gt: start }
    }).lean();
    if (conflict) {
      return res.status(409).json({ error: "Esse horário encosta em outro período já cadastrado." });
    }
    const period = await Availability.findByIdAndUpdate(
      id,
      { date, start, end, slots, services },
      { returnDocument: "after" }
    );
    if (!period) return res.status(404).json({ error: "Horário não encontrado." });
    await Closure.deleteOne({ date });
    res.json({ ok: true });
  } catch (error) {
    next(error);
  }
});

app.delete("/api/admin/availability/:id", requireAdmin, async (req, res, next) => {
  try {
    const id = parseObjectId(req.params.id);
    if (!id) return res.status(400).json({ error: "ID inválido." });
    const period = await Availability.findByIdAndDelete(id);
    if (!period) return res.status(404).json({ error: "Horário não encontrado." });
    res.json({ ok: true });
  } catch (error) {
    next(error);
  }
});

app.post("/api/admin/closures", requireAdmin, async (req, res, next) => {
  try {
    const { date, reason } = req.body;
    if (!isDate(date)) return res.status(400).json({ error: "Data inválida." });
    await Closure.findOneAndUpdate(
      { date },
      { date, reason: String(reason || "Sem atendimento") },
      { upsert: true, returnDocument: "after" }
    );
    res.status(201).json({ ok: true });
  } catch (error) {
    next(error);
  }
});

app.delete("/api/admin/closures/:date", requireAdmin, async (req, res, next) => {
  try {
    if (!isDate(req.params.date)) return res.status(400).json({ error: "Data inválida." });
    await Closure.deleteOne({ date: req.params.date });
    res.json({ ok: true });
  } catch (error) {
    next(error);
  }
});

app.put("/api/admin/appointments/:id/status", requireAdmin, async (req, res, next) => {
  try {
    const id = parseObjectId(req.params.id);
    if (!id) return res.status(400).json({ error: "ID inválido." });
    const { status } = req.body;
    if (!Object.prototype.hasOwnProperty.call(statusFlow, status)) {
      return res.status(400).json({ error: "Status inválido." });
    }
    const appointment = await Appointment.findByIdAndUpdate(
      id,
      { status },
      { returnDocument: "after" }
    );
    if (!appointment) return res.status(404).json({ error: "Agendamento não encontrado." });
    if (status === "entregue") {
      try { await promoteLeadFromDeliveredAppointments(appointment.whatsapp); } catch (e) {}
    }
    res.json({ ok: true });
  } catch (error) {
    next(error);
  }
});

app.put("/api/admin/appointments/:id/price", requireAdmin, async (req, res, next) => {
  try {
    const id = parseObjectId(req.params.id);
    if (!id) return res.status(400).json({ error: "ID inválido." });
    const raw = req.body.price;
    const price = raw === null || raw === "" || raw === undefined ? null : Number(raw);
    if (price !== null && (!Number.isFinite(price) || price < 0 || price > 1000000)) {
      return res.status(400).json({ error: "Informe um valor válido." });
    }
    const appointment = await Appointment.findByIdAndUpdate(
      id,
      { price },
      { returnDocument: "after" }
    );
    if (!appointment) return res.status(404).json({ error: "Agendamento não encontrado." });
    res.json({ ok: true, price: appointment.price });
  } catch (error) {
    next(error);
  }
});

app.get("/api/admin/dashboard", requireAdmin, async (req, res, next) => {
  try {
    const [periods, closures, appointments, leads, events, config] = await Promise.all([
      Availability.find().sort({ date: 1, start: 1 }).lean(),
      Closure.find().sort({ date: 1 }).lean(),
      Appointment.find().sort({ date: -1, time: -1 }).lean(),
      Lead.find().sort({ lastContactAt: -1 }).lean(),
      LeadEvent.find().sort({ createdAt: -1 }).limit(5000).lean(),
      getDashboardConfig()
    ]);

    res.json({
      periodos: periods.map((period) => ({
        id: String(period._id),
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
        id: String(appointment._id),
        date: appointment.date,
        time: appointment.time,
        client: appointment.client,
        whatsapp: appointment.whatsapp,
        phoneDigits: normalizePhoneDigits(appointment.whatsapp),
        vehicle: appointment.vehicle || "",
        plate: appointment.plate || "",
        service: appointment.service,
        status: appointment.status,
        observations: appointment.observations || "",
        price: appointment.price == null ? null : Number(appointment.price),
        createdAt: appointment.createdAt ? new Date(appointment.createdAt).toISOString() : null
      })),
      leads: leads.map(serializeLead),
      events: events.map((ev) => ({
        id: String(ev._id),
        eventType: ev.eventType,
        source: ev.source || "vitrine",
        service: ev.service || "",
        createdAt: ev.createdAt ? new Date(ev.createdAt).toISOString() : new Date().toISOString()
      })),
      config
    });
  } catch (error) {
    next(error);
  }
});

app.post("/api/admin/leads", requireAdmin, async (req, res, next) => {
  try {
    const { name, whatsapp, vehicle, plate, interest, source, stage, optInPromo, notes } = req.body || {};
    const digits = normalizePhoneDigits(whatsapp);
    if (digits.length < 10 || digits.length > 11) {
      return res.status(400).json({ error: "Informe um WhatsApp válido com DDD." });
    }
    if (!cleanText(name, 120)) {
      return res.status(400).json({ error: "Informe o nome do contato." });
    }
    const lead = await upsertLeadRecord({
      name, whatsapp, vehicle, plate, interest,
      source: source || "manual",
      optInPromo: optInPromo === undefined ? true : Boolean(optInPromo),
      notes,
      forceStage: LEAD_STAGES.includes(stage) ? stage : "novo",
      incrementContact: false
    });
    res.status(201).json({ lead: serializeLead(lead) });
  } catch (error) {
    next(error);
  }
});

app.put("/api/admin/leads/:id", requireAdmin, async (req, res, next) => {
  try {
    const id = parseObjectId(req.params.id);
    if (!id) return res.status(400).json({ error: "ID inválido." });
    const body = req.body || {};
    const update = {};
    if (body.name !== undefined) {
      const name = cleanText(body.name, 120);
      if (!name) return res.status(400).json({ error: "Informe o nome do contato." });
      update.name = name;
    }
    if (body.whatsapp !== undefined) {
      const digits = normalizePhoneDigits(body.whatsapp);
      if (digits.length < 10 || digits.length > 11) {
        return res.status(400).json({ error: "Informe um WhatsApp válido com DDD." });
      }
      update.whatsapp = formatPhoneBr(digits);
      update.phoneDigits = digits;
    }
    if (body.vehicle !== undefined) update.vehicle = cleanText(body.vehicle, 120);
    if (body.plate !== undefined) update.plate = cleanText(body.plate, 12).toUpperCase();
    if (body.interest !== undefined) update.interest = cleanText(body.interest, 80);
    if (body.source !== undefined && LEAD_SOURCES.includes(body.source)) update.source = body.source;
    if (body.stage !== undefined) {
      if (!LEAD_STAGES.includes(body.stage)) return res.status(400).json({ error: "Etapa inválida." });
      update.stage = body.stage;
    }
    if (body.optInPromo !== undefined) update.optInPromo = Boolean(body.optInPromo);
    if (body.notes !== undefined) update.notes = cleanText(body.notes, 600);
    if (body.lastPromoAt !== undefined) update.lastPromoAt = body.lastPromoAt ? new Date(body.lastPromoAt) : null;

    const lead = await Lead.findByIdAndUpdate(id, { $set: update }, { returnDocument: "after" });
    if (!lead) return res.status(404).json({ error: "Lead não encontrado." });
    res.json({ lead: serializeLead(lead) });
  } catch (error) {
    if (error && error.code === 11000) {
      return res.status(409).json({ error: "Já existe um lead com esse WhatsApp." });
    }
    next(error);
  }
});

app.post("/api/admin/leads/:id/promo", requireAdmin, async (req, res, next) => {
  try {
    const id = parseObjectId(req.params.id);
    if (!id) return res.status(400).json({ error: "ID inválido." });
    const lead = await Lead.findById(id);
    if (!lead) return res.status(404).json({ error: "Lead não encontrado." });
    lead.lastPromoAt = new Date();
    if (lead.stage === "novo") lead.stage = "contatado";
    await lead.save();
    res.json({ lead: serializeLead(lead) });
  } catch (error) {
    next(error);
  }
});

app.delete("/api/admin/leads/:id", requireAdmin, async (req, res, next) => {
  try {
    const id = parseObjectId(req.params.id);
    if (!id) return res.status(400).json({ error: "ID inválido." });
    const deleted = await Lead.findByIdAndDelete(id);
    if (!deleted) return res.status(404).json({ error: "Lead não encontrado." });
    res.json({ ok: true });
  } catch (error) {
    next(error);
  }
});

app.post("/api/admin/leads/sync", requireAdmin, async (req, res, next) => {
  try {
    const appointments = await Appointment.find().sort({ date: 1, time: 1 }).lean();
    const byPhone = new Map();
    for (const appt of appointments) {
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
      const lastDate = new Date(`${latest.date}T${latest.time || "12:00"}:00`);
      const existing = await Lead.findOne({ phoneDigits: digits });
      if (!existing) {
        await Lead.create({
          name: cleanText(latest.client, 120),
          whatsapp: formatPhoneBr(digits),
          phoneDigits: digits,
          vehicle: cleanText(latest.vehicle, 120),
          plate: cleanText(latest.plate, 12).toUpperCase(),
          interest: cleanText(latest.service, 80),
          source: "agendamento",
          stage,
          optInPromo: true,
          notes: "",
          contactCount: list.length,
          lastContactAt: Number.isNaN(lastDate.getTime()) ? new Date() : lastDate
        });
        synced++;
      } else {
        let changed = false;
        if (list.length > (existing.contactCount || 0)) {
          existing.contactCount = list.length;
          changed = true;
        }
        if (delivered >= 2 && existing.stage !== "recorrente") {
          existing.stage = "recorrente";
          changed = true;
        } else if (delivered === 1 && ["novo", "contatado", "agendado", "perdido", "inativo"].includes(existing.stage)) {
          existing.stage = "cliente";
          changed = true;
        } else if (active >= 1 && ["novo", "contatado", "perdido", "inativo"].includes(existing.stage)) {
          existing.stage = "agendado";
          changed = true;
        }
        if (!existing.vehicle && latest.vehicle) { existing.vehicle = cleanText(latest.vehicle, 120); changed = true; }
        if (!existing.plate && latest.plate) { existing.plate = cleanText(latest.plate, 12).toUpperCase(); changed = true; }
        if (changed) { await existing.save(); synced++; }
      }
    }
    res.json({ ok: true, synced });
  } catch (error) {
    next(error);
  }
});

app.put("/api/admin/dashboard/config", requireAdmin, async (req, res, next) => {
  try {
    const body = req.body || {};
    const current = await getDashboardConfig();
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
    await AppConfig.findOneAndUpdate(
      { key: "dashboard" },
      { key: "dashboard", value: nextConfig },
      { upsert: true, returnDocument: "after" }
    );
    res.json({ ok: true, config: nextConfig });
  } catch (error) {
    next(error);
  }
});

app.post("/api/public/leads", async (req, res, next) => {
  try {
    const { name, whatsapp, vehicle, plate, interest, source, optInPromo, notes } = req.body || {};
    const digits = normalizePhoneDigits(whatsapp);
    if (digits.length < 10 || digits.length > 11) {
      return res.status(400).json({ error: "Informe seu WhatsApp com DDD." });
    }
    if (!cleanText(name, 120)) {
      return res.status(400).json({ error: "Informe seu nome." });
    }
    const allowedPublicSources = ["whatsapp-vitrine", "whatsapp-agendamento", "whatsapp-sem-horario", "formulario-promo"];
    const lead = await upsertLeadRecord({
      name,
      whatsapp,
      vehicle,
      plate,
      interest,
      source: allowedPublicSources.includes(source) ? source : "formulario-promo",
      optInPromo: optInPromo === undefined ? true : Boolean(optInPromo),
      notes,
      incrementContact: true
    });
    res.status(201).json({ ok: true, id: String(lead._id) });
  } catch (error) {
    next(error);
  }
});

app.post("/api/public/events", async (req, res, next) => {
  try {
    const { eventType, source, service } = req.body || {};
    if (!EVENT_TYPES.includes(eventType)) {
      return res.status(400).json({ error: "Evento inválido." });
    }
    await LeadEvent.create({
      eventType,
      source: cleanText(source || "vitrine", 40),
      service: cleanText(service || "", 60)
    });
    res.status(201).json({ ok: true });
  } catch (error) {
    next(error);
  }
});

app.get("/api/public/availability", async (req, res, next) => {
  try {
    const days = Math.min(31, Math.max(1, Number(req.query.days) || 14));
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const end = new Date(today);
    end.setDate(end.getDate() + days - 1);
    const from = isoDate(today);
    const to = isoDate(end);
    const [periods, closures, appointments] = await Promise.all([
      Availability.find({ date: { $gte: from, $lte: to } }).sort({ date: 1, start: 1 }).lean(),
      Closure.find({ date: { $gte: from, $lte: to } }).lean(),
      Appointment.find({
        date: { $gte: from, $lte: to },
        status: { $ne: "cancelado" }
      }).lean()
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
        const occupiedAppointments = appointments.filter((appointment) =>
          appointment.date === iso &&
          toMinutes(appointment.time) >= toMinutes(period.start) &&
          toMinutes(appointment.time) < toMinutes(period.end)
        );
        return publicAvailability(period, occupiedAppointments);
      });
      result.push({ date: iso, periods: periodData });
    }
    res.json({ days: result });
  } catch (error) {
    next(error);
  }
});

app.post("/api/appointments", async (req, res, next) => {
  try {
    const {
      date, time, service, client, whatsapp, vehicle, plate, observations
    } = req.body;
    if (!isDate(date) || !isTime(time) || !service || !client || !whatsapp) {
      return res.status(400).json({ error: "Preencha data, horário, serviço, nome e WhatsApp." });
    }
    const period = await Availability.findOne({
      date,
      start: { $lte: time },
      end: { $gt: time },
      $or: [{ services: "todos" }, { services: service }]
    }).lean();
    if (!period) {
      return res.status(409).json({ error: "Este horário não está mais disponível." });
    }
    if (!periodStartTimes(period).includes(time)) {
      return res.status(409).json({ error: "Escolha um dos horários iniciais disponíveis." });
    }
    const closure = await Closure.findOne({ date }).lean();
    if (closure) {
      return res.status(409).json({ error: "A loja marcou este dia sem atendimento." });
    }
    const duration = serviceDurations[service] || 60;
    if (toMinutes(time) + duration > toMinutes(period.end)) {
      return res.status(409).json({ error: "O serviço não cabe neste período." });
    }
    const occupiedAppointments = await Appointment.find({
      date,
      status: { $ne: "cancelado" },
      time: { $gte: period.start, $lt: period.end }
    }).lean();
    const occupiedStarts = new Set(occupiedAppointments.map((appointment) =>
      nearestPeriodStart(period, appointment.time)
    ));
    if (occupiedStarts.has(time)) {
      return res.status(409).json({ error: "Todas as vagas deste período foram preenchidas." });
    }
    const appointment = await Appointment.create({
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
    try {
      await upsertLeadRecord({
        name: appointment.client,
        whatsapp: appointment.whatsapp,
        vehicle: appointment.vehicle,
        plate: appointment.plate,
        interest: appointment.service,
        source: "agendamento",
        forceStage: "agendado",
        incrementContact: true
      });
    } catch (e) {}
    res.status(201).json({ id: String(appointment._id) });
  } catch (error) {
    next(error);
  }
});

app.use(express.static(__dirname));

app.use((error, req, res, next) => {
  console.error(error);
  if (res.headersSent) return next(error);
  res.status(500).json({ error: "Erro interno do servidor." });
});

async function start() {
  await mongoose.connect(MONGODB_URI);
  await Setting.findOneAndUpdate(
    { key: "adminPin" },
    { key: "adminPin", valueHash: pinHash(ADMIN_PIN) },
    { upsert: true, returnDocument: "after" }
  );
  app.listen(PORT, () => {
    console.log(`676 Estética rodando em http://localhost:${PORT}`);
  });
}

start().catch((error) => {
  console.error("Não foi possível iniciar o servidor:", error.message);
  process.exit(1);
});
