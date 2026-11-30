const API = '/api';
const $ = (s) => document.querySelector(s);
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmtDate = (d) => (d ? new Date(d).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'UTC' }) : '');
const dayKey = (d) => new Date(d).toISOString().slice(0, 10);
const money = (n) => 'UGX ' + Number(n || 0).toLocaleString();

const STATUS = ['Scheduled', 'Completed', 'Cancelled'];
const R = {
  patients: {
    label: 'Patients', one: 'patient', sub: 'Everyone registered at the clinic',
    cols: ['name', 'gender', 'dob', 'phone', 'bloodGroup', 'allergies'],
    fields: [
      { k: 'name', l: 'Full name', t: 'text', req: 1 },
      { k: 'gender', l: 'Gender', t: 'select', o: ['Female', 'Male'], req: 1 },
      { k: 'dob', l: 'Date of birth', t: 'date', req: 1 },
      { k: 'phone', l: 'Phone', t: 'tel', req: 1 },
      { k: 'email', l: 'Email', t: 'email' },
      { k: 'bloodGroup', l: 'Blood group', t: 'select', o: ['', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'] },
      { k: 'address', l: 'Address', t: 'text', full: 1 },
      { k: 'allergies', l: 'Allergies', t: 'text', full: 1 }]
  },
  doctors: {
    label: 'Doctors', one: 'doctor', sub: 'Clinicians and their availability',
    cols: ['name', 'specialization', 'phone', 'fee', 'status'],
    fields: [
      { k: 'name', l: 'Full name', t: 'text', req: 1 },
      { k: 'specialization', l: 'Specialization', t: 'text', req: 1 },
      { k: 'phone', l: 'Phone', t: 'tel', req: 1 },
      { k: 'email', l: 'Email', t: 'email' },
      { k: 'fee', l: 'Consultation fee (UGX)', t: 'number' },
      { k: 'status', l: 'Status', t: 'select', o: ['Available', 'On leave'] }]
  },
  appointments: {
    label: 'Appointments', one: 'appointment', sub: 'Bookings by date and time',
    cols: ['date', 'time', 'patient', 'doctor', 'reason', 'status'],
    fields: [
      { k: 'patient', l: 'Patient', t: 'ref', ref: 'patients', req: 1 },
      { k: 'doctor', l: 'Doctor', t: 'ref', ref: 'doctors', req: 1 },
      { k: 'date', l: 'Date', t: 'date', req: 1 },
      { k: 'time', l: 'Time', t: 'time', req: 1 },
      { k: 'status', l: 'Status', t: 'select', o: STATUS },
      { k: 'reason', l: 'Reason for visit', t: 'text', full: 1 }]
  },
  prescriptions: {
    label: 'Prescriptions', one: 'prescription', sub: 'Medication issued to patients',
    cols: ['date', 'patient', 'doctor', 'medication', 'dosage', 'duration'],
    fields: [
      { k: 'patient', l: 'Patient', t: 'ref', ref: 'patients', req: 1 },
      { k: 'doctor', l: 'Doctor', t: 'ref', ref: 'doctors', req: 1 },
      { k: 'medication', l: 'Medication', t: 'text', req: 1 },
      { k: 'dosage', l: 'Dosage', t: 'text', req: 1 },
      { k: 'duration', l: 'Duration', t: 'text' },
      { k: 'date', l: 'Date issued', t: 'date' },
      { k: 'notes', l: 'Notes', t: 'textarea', full: 1 }]
  }
};
const meta = (res, k) => R[res].fields.find((f) => f.k === k);
const LABELS = { dob: 'Date of birth', bloodGroup: 'Blood group', fee: 'Fee' };
const colLabel = (res, k) => LABELS[k] || meta(res, k)?.l || k;

let data = {}, view = 'dashboard', query = '', editing = null;

function text(res, k, row) {
  const f = meta(res, k), v = row[k];
  if (f?.t === 'ref') return v?.name || 'Removed record';
  if (f?.t === 'date') return fmtDate(v);
  if (k === 'fee') return money(v);
  return v ?? '';
}
function cell(res, k, row) {
  const t = text(res, k, row);
  if (k === 'status') return `<span class="pill ${esc(String(t).replace(/\s/g, ''))}">${esc(t)}</span>`;
  return esc(t);
}

async function api(path, opt) {
  const r = await fetch(API + path, opt && { headers: { 'Content-Type': 'application/json' }, ...opt });
  const j = await r.json();
  if (!r.ok) throw new Error(j.error || 'Request failed');
  return j;
}
async function loadAll() {
  const keys = Object.keys(R);
  const lists = await Promise.all(keys.map((k) => api('/' + k)));
  keys.forEach((k, i) => (data[k] = lists[i]));
}

function toast(msg) {
  const t = $('#toast'); t.textContent = msg; t.classList.add('show');
  clearTimeout(toast.id); toast.id = setTimeout(() => t.classList.remove('show'), 2400);
}

function render() {
  document.querySelectorAll('#nav button').forEach((b) => b.classList.toggle('on', b.dataset.view === view));
  const isDash = view === 'dashboard';
  $('#addBtn').hidden = isDash;
  if (isDash) {
    $('#title').textContent = 'Clinic overview';
    $('#sub').textContent = new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
    return ($('#view').innerHTML = dashboard());
  }
  const c = R[view];
  $('#title').textContent = c.label;
  $('#sub').textContent = c.sub;
  $('#addBtn').textContent = 'Add ' + c.one;
  $('#view').innerHTML = `<div class="tools"><input id="q" type="search" placeholder="Search ${c.label.toLowerCase()}" value="${esc(query)}" aria-label="Search"><span class="muted" id="count"></span></div>
    <div class="wrap"><table><thead><tr>${c.cols.map((k) => `<th>${esc(colLabel(view, k))}</th>`).join('')}<th></th></tr></thead><tbody id="rows"></tbody></table></div>`;
  rows();
}

function rows() {
  const c = R[view], q = query.trim().toLowerCase();
  const list = data[view].filter((r) => !q || c.cols.some((k) => String(text(view, k, r)).toLowerCase().includes(q)));
  $('#count').textContent = `${list.length} of ${data[view].length}`;
  $('#rows').innerHTML = list.length
    ? list.map((r) => `<tr>${c.cols.map((k) => `<td>${cell(view, k, r)}</td>`).join('')}<td class="act"><button data-edit="${r._id}">Edit</button><button class="del" data-del="${r._id}">Delete</button></td></tr>`).join('')
    : `<tr><td class="empty" colspan="${c.cols.length + 1}">No ${c.label.toLowerCase()} found. Use the Add button to create one.</td></tr>`;
}

function dashboard() {
  const { patients, doctors, appointments, prescriptions } = data;
  const today = new Date().toLocaleDateString('en-CA');
  const todays = appointments.filter((a) => dayKey(a.date) === today).sort((a, b) => a.time.localeCompare(b.time));
  const upcoming = appointments.filter((a) => a.status === 'Scheduled').length;
  const free = doctors.filter((d) => d.status === 'Available').length;
  const stat = (n, l) => `<div><b>${n}</b><span>${l}</span></div>`;
  const total = appointments.length || 1;
  const bars = STATUS.map((s) => {
    const n = appointments.filter((a) => a.status === s).length;
    return `<div class="bar ${s}"><div><span>${s}</span><b>${n}</b></div><i><u style="width:${(n / total) * 100}%"></u></i></div>`;
  }).join('');
  const slots = todays.length ? todays.map((a) => `<div class="slot"><time>${esc(a.time)}</time><div><b>${esc(a.patient?.name || 'Removed patient')}</b><br><small>${esc(a.doctor?.name || '')} - ${esc(a.reason || '')}</small></div><span class="pill ${a.status}">${a.status}</span></div>`).join('')
    : '<p class="muted">No appointments today. Book one from the Appointments page.</p>';
  return `<div class="band">${stat(patients.length, 'Patients')}${stat(free + ' of ' + doctors.length, 'Doctors available')}${stat(upcoming, 'Upcoming appointments')}${stat(prescriptions.length, 'Prescriptions issued')}</div>
  <div class="cols"><div class="panel"><h3>Today's schedule</h3>${slots}</div><div class="panel"><h3>Appointments by status</h3>${bars}</div></div>`;
}

function openForm(row) {
  editing = row || null;
  const c = R[view];
  $('#mTitle').textContent = (row ? 'Edit ' : 'Add ') + c.one;
  $('#err').hidden = true;
  $('#fields').innerHTML = c.fields.map((f) => {
    let v = row ? row[f.k] : '';
    if (f.t === 'ref') v = row ? row[f.k]?._id : '';
    if (f.t === 'date') v = v ? dayKey(v) : (f.k === 'date' && !row ? new Date().toLocaleDateString('en-CA') : '');
    const a = `name="${f.k}" id="f_${f.k}" ${f.req ? 'required' : ''}`;
    let input;
    if (f.t === 'select') input = `<select ${a}>${f.o.map((o) => `<option value="${esc(o)}" ${o === v ? 'selected' : ''}>${esc(o || 'Not set')}</option>`).join('')}</select>`;
    else if (f.t === 'ref') input = `<select ${a}><option value="">Choose ${f.ref.slice(0, -1)}</option>${data[f.ref].map((o) => `<option value="${o._id}" ${o._id === v ? 'selected' : ''}>${esc(o.name)}</option>`).join('')}</select>`;
    else if (f.t === 'textarea') input = `<textarea ${a} rows="3">${esc(v)}</textarea>`;
    else input = `<input type="${f.t}" ${a} value="${esc(v)}" ${f.t === 'number' ? 'min="0"' : ''}>`;
    return `<label class="${f.full ? 'full' : ''}">${esc(f.l)}${input}</label>`;
  }).join('');
  $('#modal').showModal();
}

$('#nav').addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return;
  view = b.dataset.view; query = ''; render();
});
$('#addBtn').addEventListener('click', () => openForm());
$('#cancel').addEventListener('click', () => $('#modal').close());
$('#view').addEventListener('input', (e) => { if (e.target.id === 'q') { query = e.target.value; rows(); } });
$('#view').addEventListener('click', async (e) => {
  const ed = e.target.closest('[data-edit]'), del = e.target.closest('[data-del]');
  if (ed) openForm(data[view].find((r) => r._id === ed.dataset.edit));
  if (del && confirm('Delete this record? This cannot be undone.')) {
    try {
      await api(`/${view}/${del.dataset.del}`, { method: 'DELETE' });
      await loadAll(); render(); toast('Record deleted');
    } catch (err) { toast(err.message); }
  }
});
$('#form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const body = Object.fromEntries(new FormData(e.target));
  if ('fee' in body) body.fee = Number(body.fee || 0);
  $('#save').disabled = true;
  try {
    await api(editing ? `/${view}/${editing._id}` : '/' + view, { method: editing ? 'PUT' : 'POST', body: JSON.stringify(body) });
    $('#modal').close();
    await loadAll(); render();
    toast(editing ? 'Changes saved' : 'Record added');
  } catch (err) {
    $('#err').textContent = err.message; $('#err').hidden = false;
  } finally { $('#save').disabled = false; }
});

loadAll().then(render).catch((e) => {
  $('#view').innerHTML = `<div class="panel"><h3>Cannot reach the database</h3><p class="muted">${esc(e.message)}. Check that MONGODB_URI is set and the server is running.</p></div>`;
});
