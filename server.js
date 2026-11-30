require('dotenv').config();
const path = require('path');
const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const seed = require('./seed');

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

app.get('/health', (req, res) => res.json({ ok: true, db: mongoose.connection.readyState === 1 }));
app.use('/api', require('./routes'));
app.get('*', (req, res) => res.sendFile(path.join(__dirname, 'public', 'index.html')));

const PORT = process.env.PORT || 3000;
const uri = process.env.MONGODB_URI;

if (!uri) {
  console.error('MONGODB_URI is not set. Add it to .env (local) or Render > Environment.');
  process.exit(1);
}

mongoose.connect(uri, { dbName: 'clinicDB', serverSelectionTimeoutMS: 15000 })
  .then(async () => {
    console.log('MongoDB connected');
    await seed();
    app.listen(PORT, '0.0.0.0', () => console.log(`CareLink Clinic running on port ${PORT}`));
  })
  .catch((err) => {
    console.error('MongoDB connection failed:', err.message);
    process.exit(1);
  });
