// Simple Express server that stores/fetches telemedicine consultation messages in a JSON file.
// Designed for clarity and easy running in PyCharm. No DB required.

const express = require('express');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = 3000;


app.use(express.json()); // parse JSON request bodies

// Path to JSON "database"
const DB_PATH = path.join(__dirname, 'db.json');

// --------------------
// Helper functions
// --------------------

// Read DB file and parse JSON. Synchronous for simplicity and clarity.
function readDB() {
  if (!fs.existsSync(DB_PATH)) {
    // If file missing, initialize with empty structure
    const initial = { consultations: [], messages: [] };
    fs.writeFileSync(DB_PATH, JSON.stringify(initial, null, 2));
    return initial;
  }
  const raw = fs.readFileSync(DB_PATH, 'utf8');
  try {
    return JSON.parse(raw);
  } catch (err) {
    // If parsing failed, throw a clear error (caller will handle)
    throw new Error('Failed to parse db.json: ' + err.message);
  }
}

// Write DB object back to file (synchronous for simplicity)
function writeDB(dbObj) {
  fs.writeFileSync(DB_PATH, JSON.stringify(dbObj, null, 2));
}

// Simple id generator for messages (not cryptographically safe, but fine for a demo)
function makeId(prefix = 'm') {
  return prefix + Date.now().toString(36) + Math.floor(Math.random() * 1000).toString(36);
}

// Validate message payload
function validateMessagePayload(payload) {
  const required = ['author', 'role', 'content', 'timestamp'];
  for (const field of required) {
    if (!payload[field]) {
      return { ok: false, missing: field };
    }
  }
  // role should be 'patient' or 'doctor' (simple check)
  if (!['patient', 'doctor'].includes(payload.role)) {
    return { ok: false, invalidRole: payload.role };
  }
  // timestamp: check if it's a valid date string
  if (isNaN(Date.parse(payload.timestamp))) {
    return { ok: false, invalidTimestamp: payload.timestamp };
  }
  return { ok: true };
}

// --------------------
// Routes
// --------------------

// Health check
app.get('/', (req, res) => {
  res.json({ status: 'ok', message: 'Telemed messages API' });
});

// POST /consultations/:consultationId/messages
// Adds a new message to a consultation (creates consultation entry if missing)
app.post('/consultations/:consultationId/messages', (req, res) => {
  try {
    const consultationId = req.params.consultationId;
    const payload = req.body; // expected: { author, role, content, timestamp }

    // Basic validation
    const v = validateMessagePayload(payload);
    if (!v.ok) {
      return res.status(400).json({ error: 'Invalid payload', details: v });
    }

    // Read DB
    const db = readDB();

    // Ensure consultation exists; if not, create a minimal consultation record
    let consult = db.consultations.find(c => c.id === consultationId);
    if (!consult) {
      consult = {
        id: consultationId,
        patientId: payload.role === 'patient' ? payload.author : null,
        doctorId: payload.role === 'doctor' ? payload.author : null,
        title: `Consultation ${consultationId}`
      };
      db.consultations.push(consult);
    } else {
      // If consultation exists and roles are missing, we don't overwrite; this is a simple demo.
    }

    // Build message record
    const message = {
      id: makeId('m'),
      consultationId,
      author: payload.author,
      role: payload.role,         // 'patient' or 'doctor'
      content: payload.content,
      timestamp: new Date(payload.timestamp).toISOString()
    };

    // Save message
    db.messages.push(message);
    writeDB(db);

    // Return created resource with 201 status
    return res.status(201).json({ message: 'Message added', data: message });
  } catch (err) {
    console.error('Error in POST /consultations/:id/messages', err);
    return res.status(500).json({ error: 'Internal server error', details: err.message });
  }
});

// GET /consultations/:consultationId/messages
// Returns messages for a consultation in chronological order.
// Optional query: ?role=doctor OR ?role=patient to filter by author role.
app.get('/consultations/:consultationId/messages', (req, res) => {
  try {
    const consultationId = req.params.consultationId;
    const roleFilter = req.query.role; // optional

    const db = readDB();

    // Check consultation exists; if not, return 404
    const consult = db.consultations.find(c => c.id === consultationId);
    if (!consult) {
      return res.status(404).json({ error: 'Consultation not found', consultationId });
    }

    // Filter messages belonging to consultation
    let msgs = db.messages.filter(m => m.consultationId === consultationId);

    // Role filter if provided
    if (roleFilter) {
      if (!['patient', 'doctor'].includes(roleFilter)) {
        return res.status(400).json({ error: 'Invalid role filter; use doctor or patient' });
      }
      msgs = msgs.filter(m => m.role === roleFilter);
    }

    // Sort chronologically ascending (oldest first)
    msgs.sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));

    // Return JSON
    return res.json({ consultation: consult, count: msgs.length, messages: msgs });
  } catch (err) {
    console.error('Error in GET /consultations/:id/messages', err);
    return res.status(500).json({ error: 'Internal server error', details: err.message });
  }
});

// Simple endpoint to list consultations (helpful for quick testing)
app.get('/consultations', (req, res) => {
  try {
    const db = readDB();
    return res.json({ consultations: db.consultations });
  } catch (err) {
    console.error('Error in GET /consultations', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// Start server
app.listen(PORT, () => {
  console.log(`Telemed messages API running on http://localhost:${PORT}`);
});
