const router = require('express').Router();
const { Patient, Doctor, Appointment, Prescription } = require('../models');

function crud(name, Model, populate = '', onDelete) {
  const find = (q) => (populate ? q.populate(populate) : q);
  const wrap = (fn) => async (req, res) => {
    try { await fn(req, res); }
    catch (e) {
      const bad = e.name === 'ValidationError' || e.name === 'CastError';
      res.status(bad ? 400 : 500).json({ error: e.message });
    }
  };
  router.get(`/${name}`, wrap(async (req, res) => {
    res.json(await find(Model.find().sort({ createdAt: -1 })));
  }));
  router.post(`/${name}`, wrap(async (req, res) => {
    const doc = await Model.create(req.body);
    res.status(201).json(await find(Model.findById(doc._id)));
  }));
  router.put(`/${name}/:id`, wrap(async (req, res) => {
    const doc = await find(Model.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true }));
    if (!doc) return res.status(404).json({ error: 'Record not found' });
    res.json(doc);
  }));
  router.delete(`/${name}/:id`, wrap(async (req, res) => {
    const doc = await Model.findByIdAndDelete(req.params.id);
    if (!doc) return res.status(404).json({ error: 'Record not found' });
    if (onDelete) await onDelete(doc._id);
    res.json({ deleted: true });
  }));
}

const cascade = (field) => async (id) => {
  await Appointment.deleteMany({ [field]: id });
  await Prescription.deleteMany({ [field]: id });
};

crud('patients', Patient, '', cascade('patient'));
crud('doctors', Doctor, '', cascade('doctor'));
crud('appointments', Appointment, 'patient doctor');
crud('prescriptions', Prescription, 'patient doctor');

module.exports = router;
