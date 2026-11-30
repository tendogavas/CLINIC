const mongoose = require('mongoose');
const { Schema } = mongoose;
const opts = { timestamps: true };

const Patient = mongoose.model('Patient', new Schema({
  name: { type: String, required: true, trim: true },
  gender: { type: String, enum: ['Female', 'Male'], required: true },
  dob: { type: Date, required: true },
  phone: { type: String, required: true, trim: true },
  email: { type: String, trim: true, lowercase: true },
  bloodGroup: { type: String, enum: ['', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'], default: '' },
  address: { type: String, trim: true },
  allergies: { type: String, trim: true, default: 'None' }
}, opts));

const Doctor = mongoose.model('Doctor', new Schema({
  name: { type: String, required: true, trim: true },
  specialization: { type: String, required: true, trim: true },
  phone: { type: String, required: true, trim: true },
  email: { type: String, trim: true, lowercase: true },
  fee: { type: Number, min: 0, default: 0 },
  status: { type: String, enum: ['Available', 'On leave'], default: 'Available' }
}, opts));

const Appointment = mongoose.model('Appointment', new Schema({
  patient: { type: Schema.Types.ObjectId, ref: 'Patient', required: true },
  doctor: { type: Schema.Types.ObjectId, ref: 'Doctor', required: true },
  date: { type: Date, required: true },
  time: { type: String, required: true },
  reason: { type: String, trim: true },
  status: { type: String, enum: ['Scheduled', 'Completed', 'Cancelled'], default: 'Scheduled' }
}, opts));

const Prescription = mongoose.model('Prescription', new Schema({
  patient: { type: Schema.Types.ObjectId, ref: 'Patient', required: true },
  doctor: { type: Schema.Types.ObjectId, ref: 'Doctor', required: true },
  medication: { type: String, required: true, trim: true },
  dosage: { type: String, required: true, trim: true },
  duration: { type: String, trim: true },
  notes: { type: String, trim: true },
  date: { type: Date, default: Date.now }
}, opts));

module.exports = { Patient, Doctor, Appointment, Prescription };
