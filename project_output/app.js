/* ═══════════════════════════════════════════════════════
   Student Record Manager — app.js
════════════════════════════════════════════════════════ */

const BASE_URL = 'http://localhost:5000/api/students';

// ─── Auth ─────────────────────────────────────────────────
function getSession() {
  try { return JSON.parse(localStorage.getItem('srm_session')); } catch { return null; }
}
function doLogout() {
  localStorage.removeItem('srm_session');
  location.href = 'login.html';
}
window.doLogout = doLogout;

// ─── State ───────────────────────────────────────────────
let students  = [];
let editingId = null;
let searchTerm = '';

// ─── DOM Refs ─────────────────────────────────────────────
const tableBody    = document.getElementById('tableBody');
const searchInput  = document.getElementById('searchInput');
const totalEl      = document.getElementById('statTotal');
const activeEl     = document.getElementById('statActive');
const avgGpaEl     = document.getElementById('statAvgGpa');
const coursesEl    = document.getElementById('statCourses');
const modalOverlay = document.getElementById('modalOverlay');
const studentForm  = document.getElementById('studentForm');
const modalTitle   = document.getElementById('modalTitle');
const addBtn       = document.getElementById('addBtn');
const cancelBtn    = document.getElementById('cancelBtn');
const toastCont    = document.getElementById('toastContainer');
const statusDot    = document.getElementById('statusDot');
const statusText   = document.getElementById('statusText');

// ─── Init ─────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', async () => {
  // Fill user profile in sidebar
  const sess = getSession();
  if (sess) {
    const initials = sess.name
      ? sess.name.split(' ').map(w => w[0]).slice(0,2).join('').toUpperCase()
      : (sess.email||'?')[0].toUpperCase();
    const ava  = document.getElementById('userAva');
    const name = document.getElementById('userName');
    const role = document.getElementById('userRole');
    if (ava)  ava.textContent  = initials;
    if (name) name.textContent = sess.name  || sess.email;
    if (role) role.textContent = sess.role  || 'User';
  }

  await loadStudents();

  addBtn.addEventListener('click', openAddModal);
  cancelBtn.addEventListener('click', closeModal);
  modalOverlay.addEventListener('click', e => { if (e.target === modalOverlay) closeModal(); });
  searchInput.addEventListener('input', e => { searchTerm = e.target.value.toLowerCase(); renderTable(); });
  studentForm.addEventListener('submit', handleSubmit);
});

// ─── API ─────────────────────────────────────────────────
async function apiFetch(url, opts = {}) {
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json', ...opts.headers },
    ...opts
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ message: `HTTP ${res.status}` }));
    throw new Error(err.message || `HTTP ${res.status}`);
  }
  const text = await res.text();
  return text ? JSON.parse(text) : null;
}

async function loadStudents() {
  showLoader();
  try {
    students = await apiFetch(BASE_URL);
    setStatus(true);
    await loadStats();
    renderTable();
  } catch (e) {
    setStatus(false);
    tableBody.innerHTML = `
      <tr><td colspan="8">
        <div class="empty-state">
          <div class="icon">⚠️</div>
          <p>Could not reach the API.<br><small>${e.message}</small></p>
        </div>
      </td></tr>`;
    toast('Cannot reach API — is the backend running?', 'error');
  }
}

async function loadStats() {
  try {
    const s = await apiFetch(`${BASE_URL}/stats`);
    totalEl.textContent   = s.total;
    activeEl.textContent  = s.active;
    avgGpaEl.textContent  = s.averageGpa.toFixed(2);
    coursesEl.textContent = s.courses.length;
  } catch {}
}

// ─── Table ────────────────────────────────────────────────
function renderTable() {
  const list = students.filter(s => {
    const hay = `${s.firstName} ${s.lastName} ${s.email} ${s.course}`.toLowerCase();
    return hay.includes(searchTerm);
  });

  if (!list.length) {
    tableBody.innerHTML = `
      <tr><td colspan="8">
        <div class="empty-state">
          <div class="icon">🎓</div>
          <p>${searchTerm ? 'No students match your search.' : 'No students yet — add the first one!'}</p>
        </div>
      </td></tr>`;
    return;
  }

  tableBody.innerHTML = list.map(s => {
    const pct  = (s.gpa / 4.0 * 100).toFixed(0);
    const date = new Date(s.enrollmentDate).toLocaleDateString('en-US', { year:'numeric', month:'short', day:'numeric' });
    return `
      <tr>
        <td><strong>${esc(s.lastName)}</strong>, ${esc(s.firstName)}</td>
        <td>${esc(s.email)}</td>
        <td>${esc(s.course)}</td>
        <td>Sem ${s.semester}</td>
        <td>
          <div class="gpa-bar">
            <span>${s.gpa.toFixed(2)}</span>
            <div class="gpa-track"><div class="gpa-fill" style="width:${pct}%"></div></div>
          </div>
        </td>
        <td>${date}</td>
        <td><span class="badge ${s.isActive ? 'active' : 'inactive'}">${s.isActive ? 'Active' : 'Inactive'}</span></td>
        <td>
          <div class="actions">
            <button class="btn-icon edit"   onclick="openEditModal(${s.id})" title="Edit">✏️</button>
            <button class="btn-icon delete" onclick="confirmDelete(${s.id},'${esc(s.firstName)} ${esc(s.lastName)}')" title="Delete">🗑️</button>
          </div>
        </td>
      </tr>`;
  }).join('');
}

function showLoader() {
  tableBody.innerHTML = `<tr><td colspan="8"><div class="loader"><div class="spinner"></div>Loading students…</div></td></tr>`;
}

// ─── Modal ────────────────────────────────────────────────
function openAddModal() {
  editingId = null;
  studentForm.reset();
  modalTitle.textContent = 'Add New Student';
  document.getElementById('isActive').value = 'true';
  openModal();
}
function openEditModal(id) {
  const s = students.find(x => x.id === id);
  if (!s) return;
  editingId = id;
  modalTitle.textContent = 'Edit Student';
  document.getElementById('fId').value        = s.id;
  document.getElementById('fFirstName').value = s.firstName;
  document.getElementById('fLastName').value  = s.lastName;
  document.getElementById('fEmail').value     = s.email;
  document.getElementById('fCourse').value    = s.course;
  document.getElementById('fSemester').value  = s.semester;
  document.getElementById('fGpa').value       = s.gpa;
  document.getElementById('isActive').value   = String(s.isActive);
  openModal();
}
function openModal()  { modalOverlay.style.display = 'flex'; }
function closeModal() { modalOverlay.style.display = 'none'; studentForm.reset(); editingId = null; }

// ─── Submit ───────────────────────────────────────────────
async function handleSubmit(e) {
  e.preventDefault();
  const payload = {
    id:             editingId || 0,
    firstName:      document.getElementById('fFirstName').value.trim(),
    lastName:       document.getElementById('fLastName').value.trim(),
    email:          document.getElementById('fEmail').value.trim(),
    course:         document.getElementById('fCourse').value.trim(),
    semester:       parseInt(document.getElementById('fSemester').value),
GPA:            parseFloat(document.getElementById('fGpa').value),
    isActive:       document.getElementById('isActive').value === 'true',
    enrollmentDate: new Date().toISOString()
  };

  const btn = studentForm.querySelector('[type="submit"]');
  btn.disabled = true; btn.textContent = 'Saving…';

  try {
    if (editingId) {
      await apiFetch(`${BASE_URL}/${editingId}`, { method:'PUT', body:JSON.stringify(payload) });
      toast(`${payload.firstName} ${payload.lastName} updated.`, 'success');
    } else {
      await apiFetch(BASE_URL, { method:'POST', body:JSON.stringify(payload) });
      toast(`${payload.firstName} ${payload.lastName} added.`, 'success');
    }
    closeModal();
    await loadStudents();
  } catch (err) {
    toast(err.message, 'error');
  } finally {
    btn.disabled = false; btn.textContent = 'Save Student';
  }
}

// ─── Delete ───────────────────────────────────────────────
function confirmDelete(id, name) {
  if (!confirm(`Delete "${name}"? This cannot be undone.`)) return;
  deleteStudent(id, name);
}
async function deleteStudent(id, name) {
  try {
    await apiFetch(`${BASE_URL}/${id}`, { method:'DELETE' });
    toast(`${name} removed.`, 'success');
    await loadStudents();
  } catch (err) { toast(err.message, 'error'); }
}

// ─── Toast ────────────────────────────────────────────────
function toast(msg, type='info') {
  const icons = { success:'✅', error:'❌', info:'ℹ️' };
  const el = document.createElement('div');
  el.className = `toast ${type}`;
  el.innerHTML = `<span>${icons[type]}</span><span>${esc(msg)}</span>`;
  toastCont.appendChild(el);
  setTimeout(() => el.remove(), 3500);
}

// ─── Helpers ─────────────────────────────────────────────
function setStatus(online) {
  statusDot.className    = 'dot' + (online ? ' online' : '');
  statusText.textContent = online ? 'API Online' : 'API Offline';
}
function esc(str) {
  return String(str ?? '')
    .replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')
    .replace(/"/g,'&quot;').replace(/'/g,'&#39;');
}

window.openEditModal  = openEditModal;
window.confirmDelete  = confirmDelete;
