const form = document.getElementById('regForm');
const msg = document.getElementById('msg');
const eventsDiv = document.getElementById('events');
const eventSelect = document.getElementById('eventId');
const tbody = document.getElementById('tbody');
const empty = document.getElementById('empty');
const search = document.getElementById('search');
let registrations = [];

async function loadEvents() {
  const events = await (await fetch('/api/events')).json();
  eventsDiv.innerHTML = events.map(e => {
    const left = e.seats - e.registered;
    return `<div class="event">
      <h3>${e.name}</h3>
      <p>📅 ${e.date}</p><p>📍 ${e.venue}</p>
      <span class="badge ${left <= 0 ? 'full' : ''}">${left <= 0 ? 'Full' : left + ' seats left'}</span>
    </div>`;
  }).join('');
  eventSelect.innerHTML = '<option value="">Select event</option>' +
    events.map(e => `<option value="${e.id}" ${e.seats - e.registered <= 0 ? 'disabled' : ''}>${e.name}</option>`).join('');
}

async function loadRegistrations() {
  registrations = await (await fetch('/api/registrations')).json();
  render();
}

function render() {
  const q = search.value.toLowerCase();
  const list = registrations.filter(r =>
    [r.name, r.email, r.eventName].join(' ').toLowerCase().includes(q));
  tbody.innerHTML = list.map((r, i) => `
    <tr>
      <td>${i + 1}</td><td>${esc(r.name)}</td><td>${esc(r.email)}</td><td>${esc(r.regNo)}</td>
      <td>${esc(r.dept)}</td><td>${esc(r.year)}</td><td>${esc(r.eventName)}</td>
      <td><button class="del" onclick="cancelReg(${r.id})">Cancel</button></td>
    </tr>`).join('');
  empty.style.display = list.length ? 'none' : 'block';
}

function esc(s) {
  const d = document.createElement('div');
  d.textContent = s;
  return d.innerHTML;
}

function show(text, ok) {
  msg.textContent = text;
  msg.className = 'msg ' + (ok ? 'ok' : 'err');
}

form.addEventListener('submit', async e => {
  e.preventDefault();
  const data = {
    name: document.getElementById('name').value,
    email: document.getElementById('email').value,
    regNo: document.getElementById('regNo').value,
    dept: document.getElementById('dept').value,
    year: document.getElementById('year').value,
    eventId: eventSelect.value
  };
  try {
    const res = await fetch('/api/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    const out = await res.json();
    if (!res.ok) return show(out.error, false);
    show(out.message, true);
    form.reset();
    loadEvents();
    loadRegistrations();
  } catch {
    show('Server not reachable. Is Node running?', false);
  }
});

async function cancelReg(id) {
  if (!confirm('Cancel this registration?')) return;
  await fetch('/api/registrations/' + id, { method: 'DELETE' });
  loadEvents();
  loadRegistrations();
}

search.addEventListener('input', render);
loadEvents();
loadRegistrations();
