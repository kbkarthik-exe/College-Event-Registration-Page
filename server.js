// College Event Registration - Node.js server (no external packages needed)
const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = 3000;
const DATA_FILE = path.join(__dirname, 'registrations.json');
const PUBLIC_DIR = path.join(__dirname, 'public');

const events = [
  { id: 1, name: 'Hackathon 2026',     date: '2026-12-10', venue: 'Computer Lab 1', seats: 30 },
  { id: 2, name: 'Tech Quiz',          date: '2026-12-12', venue: 'Seminar Hall',   seats: 50 },
  { id: 3, name: 'Cultural Fest',      date: '2026-12-15', venue: 'Main Auditorium', seats: 100 },
  { id: 4, name: 'Sports Day',         date: '2026-12-18', venue: 'College Ground', seats: 80 }
];

const mime = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript' };

function load() {
  try { return JSON.parse(fs.readFileSync(DATA_FILE, 'utf8')); } catch { return []; }
}
function save(data) { fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2)); }

function send(res, code, obj) {
  res.writeHead(code, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(obj));
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', c => { body += c; if (body.length > 1e5) req.destroy(); });
    req.on('end', () => { try { resolve(JSON.parse(body || '{}')); } catch (e) { reject(e); } });
  });
}

const server = http.createServer(async (req, res) => {
  const url = req.url.split('?')[0];

  // ---- API ----
  if (url === '/api/events' && req.method === 'GET') {
    const regs = load();
    return send(res, 200, events.map(e => ({
      ...e, registered: regs.filter(r => r.eventId === e.id).length
    })));
  }

  if (url === '/api/registrations' && req.method === 'GET') {
    const regs = load().map(r => ({ ...r, eventName: (events.find(e => e.id === r.eventId) || {}).name }));
    return send(res, 200, regs);
  }

  if (url === '/api/register' && req.method === 'POST') {
    let b;
    try { b = await readBody(req); } catch { return send(res, 400, { error: 'Invalid data' }); }
    const name = (b.name || '').trim();
    const email = (b.email || '').trim().toLowerCase();
    const regNo = (b.regNo || '').trim();
    const dept = (b.dept || '').trim();
    const year = (b.year || '').trim();
    const eventId = Number(b.eventId);

    if (!name || !email || !regNo || !dept || !year || !eventId)
      return send(res, 400, { error: 'All fields are required.' });
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
      return send(res, 400, { error: 'Enter a valid email address.' });

    const event = events.find(e => e.id === eventId);
    if (!event) return send(res, 400, { error: 'Event not found.' });

    const regs = load();
    if (regs.some(r => r.eventId === eventId && r.email === email))
      return send(res, 409, { error: 'This email is already registered for this event.' });
    if (regs.filter(r => r.eventId === eventId).length >= event.seats)
      return send(res, 409, { error: 'Sorry, this event is full.' });

    const reg = { id: Date.now(), name, email, regNo, dept, year, eventId, registeredAt: new Date().toISOString() };
    regs.push(reg);
    save(regs);
    return send(res, 201, { message: 'Registration successful!', registration: reg });
  }

  if (url.startsWith('/api/registrations/') && req.method === 'DELETE') {
    const id = Number(url.split('/').pop());
    const regs = load();
    const left = regs.filter(r => r.id !== id);
    if (left.length === regs.length) return send(res, 404, { error: 'Not found' });
    save(left);
    return send(res, 200, { message: 'Registration cancelled.' });
  }

  // ---- Static files ----
  const file = path.join(PUBLIC_DIR, url === '/' ? 'index.html' : url);
  if (!file.startsWith(PUBLIC_DIR)) { res.writeHead(403); return res.end('Forbidden'); }
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404); return res.end('Not found'); }
    res.writeHead(200, { 'Content-Type': mime[path.extname(file)] || 'text/plain' });
    res.end(data);
  });
});

server.listen(PORT, () => console.log(`Server running at http://localhost:${PORT}`));
