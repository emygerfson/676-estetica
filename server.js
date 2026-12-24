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
  observations: { type: String, default: "" }
}, { timestamps: true });

const settingSchema = new mongoose.Schema({
  key: { type: String, required: true, unique: true },
  valueHash: { type: String, required: true }
}, { timestamps: true });

const Availability = mongoose.model("Availability", availabilitySchema);
const Closure = mongoose.model("Closure", closureSchema);
const Appointment = mongoose.model("Appointment", appointmentSchema);
const Setting = mongoose.model("Setting", settingSchema);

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
    res.json({ ok: true });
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
