require("dotenv").config();

const mongoose = require("mongoose");

function sqlString(value) {
  return "'" + String(value == null ? "" : value).replace(/'/g, "''") + "'";
}

function sqlNumber(value) {
  return Number.isFinite(Number(value)) ? String(Number(value)) : "0";
}

function sqlTimestamp(value) {
  return sqlString(value ? new Date(value).toISOString() : new Date().toISOString());
}

function insertSql(table, columns, values) {
  return "INSERT OR REPLACE INTO " + table + " (" + columns.join(", ") + ") VALUES (" +
    values.join(", ") + ");";
}

async function main() {
  if (!process.env.MONGODB_URI) throw new Error("MONGODB_URI não configurado.");
  await mongoose.connect(process.env.MONGODB_URI);
  const db = mongoose.connection.db;
  const collections = {
    availabilities: "availabilities",
    closures: "closures",
    appointments: "appointments",
    settings: "settings"
  };

  console.log("BEGIN TRANSACTION;");
  for (const period of await db.collection(collections.availabilities).find().toArray()) {
    console.log(insertSql("availabilities",
      ["id", "date", "start", "end", "slots", "services", "created_at", "updated_at"],
      [
        sqlString(period._id), sqlString(period.date), sqlString(period.start),
        sqlString(period.end), sqlNumber(period.slots),
        sqlString(JSON.stringify(period.services || [])),
        sqlTimestamp(period.createdAt), sqlTimestamp(period.updatedAt)
      ]));
  }
  for (const closure of await db.collection(collections.closures).find().toArray()) {
    console.log(insertSql("closures",
      ["date", "reason", "created_at", "updated_at"],
      [
        sqlString(closure.date), sqlString(closure.reason),
        sqlTimestamp(closure.createdAt), sqlTimestamp(closure.updatedAt)
      ]));
  }
  for (const appointment of await db.collection(collections.appointments).find().toArray()) {
    console.log(insertSql("appointments",
      ["id", "date", "time", "client", "whatsapp", "vehicle", "plate", "service",
        "status", "observations", "created_at", "updated_at"],
      [
        sqlString(appointment._id), sqlString(appointment.date), sqlString(appointment.time),
        sqlString(appointment.client), sqlString(appointment.whatsapp),
        sqlString(appointment.vehicle), sqlString(appointment.plate),
        sqlString(appointment.service), sqlString(appointment.status),
        sqlString(appointment.observations),
        sqlTimestamp(appointment.createdAt), sqlTimestamp(appointment.updatedAt)
      ]));
  }
  for (const setting of await db.collection(collections.settings).find().toArray()) {
    console.log(insertSql("settings",
      ["key", "value_hash", "created_at", "updated_at"],
      [
        sqlString(setting.key), sqlString(setting.valueHash),
        sqlTimestamp(setting.createdAt), sqlTimestamp(setting.updatedAt)
      ]));
  }
  console.log("COMMIT;");
  await mongoose.disconnect();
}

main().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
