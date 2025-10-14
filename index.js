import express from 'express';
import mongoose from 'mongoose';

const app = express();
app.use(express.json());
app.use(express.static('public')); // sirve /public (index.html y app-dolar.js)

// --- URI HARDCODEADO (reemplaza si cambia) ---
const uri = 'mongodb+srv://agustinlinares2009_db_user:MARBc9wFwTzuLOWt@cluster0.ueyztsr.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0';

if (!uri || uri.includes('<db_password>')) {
  console.error('❌ Reemplazá <db_password> en el URI antes de iniciar.');
  process.exit(1);
}

// --- Conexión a MongoDB ---
try {
  await mongoose.connect(uri);
  console.log('✅ Conectado a MongoDB Atlas');
} catch (err) {
  console.error('❌ Error conectando a MongoDB:', err.message);
  process.exit(1);
}

// --- Modelo Dólar (colección: "dolar") ---
const dolarSchema = new mongoose.Schema(
  {
    valor: { type: Number, required: true, min: 0 },
    updatedAt: { type: Date, default: Date.now }
  },
  { collection: 'dolar' }
);
const Dolar = mongoose.models.Dolar || mongoose.model('Dolar', dolarSchema);

// --- Endpoints DÓLAR ---
// Salud
app.get('/health', (_req, res) => {
  res.json({ ok: true, db: mongoose.connection.readyState === 1 ? 'up' : 'down' });
});

// Obtener valor actual
app.get('/api/dolar', async (_req, res) => {
  try {
    const doc = await Dolar.findOne({});
    if (!doc) return res.json({ valor: 0, updatedAt: null });
    res.json({ valor: doc.valor, updatedAt: doc.updatedAt });
  } catch (err) {
    console.error('GET /api/dolar error:', err);
    res.status(500).json({ error: 'No se pudo obtener el dólar' });
  }
});

// Guardar/actualizar valor
app.post('/api/dolar', async (req, res) => {
  try {
    let { valor } = req.body || {};
    if (typeof valor === 'string') valor = valor.trim().replace(',', '.'); // soporta "1010,50"
    const n = Number.parseFloat(valor);
    if (!Number.isFinite(n) || n <= 0) {
      return res.status(400).json({ error: 'valor debe ser un número > 0' });
    }

    await Dolar.updateOne({}, { $set: { valor: n, updatedAt: new Date() } }, { upsert: true });
    const doc = await Dolar.findOne({});
    res.status(201).json({ valor: doc.valor, updatedAt: doc.updatedAt });
  } catch (err) {
    console.error('POST /api/dolar error:', err);
    res.status(500).json({ error: 'No se pudo guardar el dólar' });
  }
});

// Público simple
app.get('/dolar', async (_req, res) => {
  try {
    const doc = await Dolar.findOne({});
    if (!doc) return res.json({ valor: 0, updatedAt: null });
    res.json({ valor: doc.valor, updatedAt: doc.updatedAt });
  } catch (err) {
    console.error('GET /dolar error:', err);
    res.status(500).json({ error: 'No se pudo obtener el dólar' });
  }
});

// --- Arranque ---
const port = process.env.PORT ? Number(process.env.PORT) : 5000;
app.listen(port, () => {
  console.log(`🚀 App en http://localhost:${port}`);
  console.log(`🧪 Front-end en http://localhost:${port}/`);
});
