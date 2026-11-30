const mongoose = require('mongoose');
const data = require('./data/seed-data.json');
const { Patient, Doctor, Appointment, Prescription } = require('./models');

const day = (n) => {
  const d = new Date();
  d.setUTCHours(12, 0, 0, 0);
  d.setUTCDate(d.getUTCDate() + n);
  return d;
};

async function seed(force = false) {
  if (force) {
    await Promise.all([Patient, Doctor, Appointment, Prescription].map((m) => m.deleteMany({})));
  } else if ((await Patient.countDocuments()) + (await Doctor.countDocuments()) > 0) {
    return false;
  }
  const patients = await Patient.insertMany(data.patients.map((p) => ({ ...p, dob: new Date(p.dob) })));
  const doctors = await Doctor.insertMany(data.doctors);
  await Appointment.insertMany(data.appointments.map((a) => ({
    patient: patients[a.patient]._id, doctor: doctors[a.doctor]._id,
    date: day(a.day), time: a.time, reason: a.reason, status: a.status
  })));
  await Prescription.insertMany(data.prescriptions.map((p) => ({
    patient: patients[p.patient]._id, doctor: doctors[p.doctor]._id,
    medication: p.medication, dosage: p.dosage, duration: p.duration, notes: p.notes, date: day(p.day)
  })));
  console.log('Sample data inserted into clinicDB');
  return true;
}

module.exports = seed;

if (require.main === module) {
  require('dotenv').config();
  mongoose.connect(process.env.MONGODB_URI, { dbName: 'clinicDB' })
    .then(() => seed(true))
    .then(() => process.exit(0))
    .catch((e) => { console.error(e.message); process.exit(1); });
}
