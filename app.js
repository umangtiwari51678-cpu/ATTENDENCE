/* School ERP Attendance (HTML/CSS/JS)
   - Stores data in localStorage
   - No backend required
*/

const LS_KEYS = {
  students: 'erp_attendance_students_v1',
  attendance: 'erp_attendance_records_v1',
  lastClass: 'erp_attendance_last_class_v1'
};

const els = {
  classSelect: document.getElementById('classSelect'),
  dateInput: document.getElementById('dateInput'),
  studentName: document.getElementById('studentName'),
  studentRoll: document.getElementById('studentRoll'),
  btnAddStudent: document.getElementById('btnAddStudent'),
  studentList: document.getElementById('studentList'),

  btnLoadAttendance: document.getElementById('btnLoadAttendance'),
  attendanceStatus: document.getElementById('attendanceStatus'),

  btnMarkAllPresent: document.getElementById('btnMarkAllPresent'),
  btnMarkAllAbsent: document.getElementById('btnMarkAllAbsent'),
  btnSaveAttendance: document.getElementById('btnSaveAttendance'),

  attendanceTable: document.getElementById('attendanceTable'),

  reportType: document.getElementById('reportType'),
  reportFilter: document.getElementById('reportFilter'),
  btnGenerateReport: document.getElementById('btnGenerateReport'),
  reportOutput: document.getElementById('reportOutput'),

  btnExport: document.getElementById('btnExport'),
  btnImport: document.getElementById('btnImport'),
  btnReset: document.getElementById('btnReset'),
  fileInput: document.getElementById('fileInput')
};

const DEFAULT_CLASSES = ['Class 1', 'Class 2', 'Class 3', 'Class 4', 'Class 5', 'Class 6'];

function safeParse(json, fallback) {
  try {
    const v = JSON.parse(json);
    return v ?? fallback;
  } catch {
    return fallback;
  }
}

function todayISO() {
  const d = new Date();
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

function getStudents() {
  return safeParse(localStorage.getItem(LS_KEYS.students), []);
}

function setStudents(students) {
  localStorage.setItem(LS_KEYS.students, JSON.stringify(students));
}

function getAttendanceRecords() {
  // structure: { [className]: { [dateISO]: { [studentId]: 'present'|'absent' } } }
  return safeParse(localStorage.getItem(LS_KEYS.attendance), {});
}

function setAttendanceRecords(records) {
  localStorage.setItem(LS_KEYS.attendance, JSON.stringify(records));
}

function uid() {
  return 'st_' + Math.random().toString(16).slice(2) + '_' + Date.now().toString(16);
}

function normalizeStr(s) {
  return String(s ?? '').trim();
}

function makeStudentRow(student, status) {
  const present = status === 'present';
  const absent = status === 'absent';

  const badge = document.createElement('div');
  badge.className = 'pill';
  badge.innerHTML = present
    ? `<span class="badge present">Present</span>`
    : `<span class="badge absent">Absent</span>`;

  const nameCell = document.createElement('div');
  nameCell.textContent = `${student.rollNo}. ${student.name}`;

  const statusCell = document.createElement('div');
  statusCell.appendChild(badge);

  const radioCell = document.createElement('div');
  radioCell.className = 'radio-group';
  radioCell.setAttribute('role', 'group');
  radioCell.setAttribute('aria-label', `Attendance for ${student.name}`);

  const r1 = document.createElement('label');
  const id1 = `r_present_${student.id}`;
  r1.innerHTML = `<input type="radio" name="att_${student.id}" id="${id1}" value="present" /> Present`;
  r1.querySelector('input').checked = present;

  const r2 = document.createElement('label');
  const id2 = `r_absent_${student.id}`;
  r2.innerHTML = `<input type="radio" name="att_${student.id}" id="${id2}" value="absent" /> Absent`;
  r2.querySelector('input').checked = absent;

  radioCell.appendChild(r1);
  radioCell.appendChild(r2);

  const row = document.createElement('div');
  row.className = 'table-row table-student';
  row.appendChild(nameCell);
  row.appendChild(statusCell);
  row.appendChild(radioCell);

  // Update badge live when radio changes
  radioCell.addEventListener('change', (e) => {
    const selected = e.target?.value;
    if (!selected) return;
    const newBadge = document.createElement('div');
    newBadge.className = 'pill';
    newBadge.innerHTML = selected === 'present'
      ? `<span class="badge present">Present</span>`
      : `<span class="badge absent">Absent</span>`;
    statusCell.innerHTML = '';
    statusCell.appendChild(newBadge.firstChild);
  });

  return row;
}

function setAttendanceStatus(msg, type = 'info') {
  els.attendanceStatus.textContent = msg;
  els.attendanceStatus.style.color = type === 'error' ? 'var(--danger)' : 'var(--muted)';
}

function renderStudents() {
  const className = els.classSelect.value;
  const students = getStudents().filter(s => s.className === className);

  const header = document.createElement('div');
  header.className = 'table-head table-student';
  header.innerHTML = `
    <div>Student</div>
    <div>Roll</div>
    <div>Actions</div>
  `;

  els.studentList.innerHTML = '';
  els.studentList.appendChild(header);

  if (students.length === 0) {
    const empty = document.createElement('div');
    empty.className = 'table-row table-student';
    empty.innerHTML = `<div colspan="3" style="grid-column:1/-1; color: var(--muted);">No students added for this class.</div>`;
    els.studentList.appendChild(empty);
    return;
  }

  students.sort((a, b) => Number(a.rollNo) - Number(b.rollNo));

  for (const student of students) {
    const row = document.createElement('div');
    row.className = 'table-row table-student';

    const nameCell = document.createElement('div');
    nameCell.textContent = student.name;

    const rollCell = document.createElement('div');
    rollCell.textContent = String(student.rollNo);

    const actionCell = document.createElement('div');
    actionCell.style.display = 'flex';
    actionCell.style.gap = '10px';
    actionCell.style.justifyContent = 'flex-start';

    const del = document.createElement('button');
    del.className = 'btn btn-ghost';
    del.style.padding = '8px 10px';
    del.textContent = 'Remove';
    del.type = 'button';
    del.addEventListener('click', () => {
      if (!confirm(`Remove ${student.name} from ${className}?`)) return;
      const all = getStudents();
      const updated = all.filter(s => s.id !== student.id);
      setStudents(updated);

      const records = getAttendanceRecords();
      if (records[className]) {
        const dates = records[className];
        for (const dateISO of Object.keys(dates)) {
          delete dates[dateISO][student.id];
        }
      }
      setAttendanceRecords(records);

      renderStudents();
      renderAttendanceTable();
      renderReport();
      setAttendanceStatus('Student removed.', 'info');
    });

    actionCell.appendChild(del);

    row.appendChild(nameCell);
    row.appendChild(rollCell);
    row.appendChild(actionCell);

    els.studentList.appendChild(row);
  }
}

function ensureClassAndDate(records, className, dateISO) {
  if (!records[className]) records[className] = {};
  if (!records[className][dateISO]) records[className][dateISO] = {};
}

function renderAttendanceTable() {
  const className = els.classSelect.value;
  const dateISO = els.dateInput.value;
  const students = getStudents().filter(s => s.className === className);
  const records = getAttendanceRecords();

  els.attendanceTable.innerHTML = '';

  const header = document.createElement('div');
  header.className = 'table-head';
  header.innerHTML = `
    <div>Student</div>
    <div>Status</div>
    <div>Mark</div>
  `;
  els.attendanceTable.appendChild(header);

  if (!dateISO) {
    const empty = document.createElement('div');
    empty.className = 'table-row table-student';
    empty.style.gridTemplateColumns = '1.4fr .7fr 1fr';
    empty.innerHTML = `<div style="grid-column:1/-1; color: var(--muted);">Select a date to view attendance.</div>`;
    els.attendanceTable.appendChild(empty);
    return;
  }

  if (students.length === 0) {
    const empty = document.createElement('div');
    empty.className = 'table-row table-student';
    empty.style.gridTemplateColumns = '1.4fr .7fr 1fr';
    empty.innerHTML = `<div style="grid-column:1/-1; color: var(--muted);">Add students first for this class.</div>`;
    els.attendanceTable.appendChild(empty);
    return;
  }

  students.sort((a, b) => Number(a.rollNo) - Number(b.rollNo));
  ensureClassAndDate(records, className, dateISO);
  setAttendanceRecords(records);

  const dateMap = records[className][dateISO];

  let markedCount = 0;

  for (const student of students) {
    const status = dateMap[student.id];
    if (status === 'present' || status === 'absent') markedCount++;

    // Default: absent (but will be overwritten by user)
    const row = makeStudentRow(student, status || 'absent');
    els.attendanceTable.appendChild(row);
  }

  if (markedCount === students.length && students.length > 0) {
    setAttendanceStatus(`Attendance loaded for ${dateISO}.`, 'info');
  } else if (markedCount > 0) {
    setAttendanceStatus(`Partially saved attendance for ${dateISO}. Update missing marks and save.`, 'info');
  } else {
    setAttendanceStatus(`No saved attendance yet for ${dateISO}. Mark and save.`, 'info');
  }
}

function getCurrentMarks() {
  const className = els.classSelect.value;
  const students = getStudents().filter(s => s.className === className);
  const dateISO = els.dateInput.value;
  const marks = {};

  for (const student of students) {
    const checked = document.querySelector(`input[name="att_${CSS.escape(student.id)}"]:checked`);
    marks[student.id] = checked ? checked.value : 'absent';
  }

  return { className, dateISO, marks };
}

function saveAttendance() {
  const className = els.classSelect.value;
  const dateISO = els.dateInput.value;

  if (!dateISO) {
    setAttendanceStatus('Please select a date.', 'error');
    return;
  }

  const students = getStudents().filter(s => s.className === className);
  if (students.length === 0) {
    setAttendanceStatus('Add students before saving attendance.', 'error');
    return;
  }

  const records = getAttendanceRecords();
  ensureClassAndDate(records, className, dateISO);
  const { marks } = getCurrentMarks();

  records[className][dateISO] = { ...records[className][dateISO], ...marks };
  setAttendanceRecords(records);

  setAttendanceStatus('Attendance saved successfully.', 'info');
  renderReport();
  populateReportFilter();
}

function markAll(value) {
  const className = els.classSelect.value;
  const students = getStudents().filter(s => s.className === className);
  if (students.length === 0) return;

  for (const student of students) {
    const input = document.querySelector(`input[name="att_${CSS.escape(student.id)}"][value="${value}"]`);
    if (input) input.checked = true;
    const changeEvent = new Event('change', { bubbles: true });
    input?.dispatchEvent(changeEvent);
  }
}

function populateClassSelect() {
  const saved = getStudents();
  const classesFromStudents = Array.from(new Set(saved.map(s => s.className)));
  const allClasses = Array.from(new Set([...DEFAULT_CLASSES, ...classesFromStudents]));

  els.classSelect.innerHTML = '';
  for (const c of allClasses) {
    const opt = document.createElement('option');
    opt.value = c;
    opt.textContent = c;
    els.classSelect.appendChild(opt);
  }

  const last = localStorage.getItem(LS_KEYS.lastClass);
  if (last && allClasses.includes(last)) els.classSelect.value = last;

  renderStudents();
}

function addStudent() {
  const className = els.classSelect.value;
  const name = normalizeStr(els.studentName.value);
  const rollNo = Number(els.studentRoll.value);

  if (!name) {
    setAttendanceStatus('Enter student name.', 'error');
    return;
  }
  if (!Number.isFinite(rollNo) || rollNo <= 0) {
    setAttendanceStatus('Enter a valid roll number.', 'error');
    return;
  }

  const students = getStudents();
  const exists = students.some(s => s.className === className && String(s.rollNo) === String(rollNo));
  if (exists) {
    setAttendanceStatus(`Roll No ${rollNo} already exists in ${className}.`, 'error');
    return;
  }

  const newStudent = { id: uid(), name, rollNo, className };
  setStudents([...students, newStudent]);

  els.studentName.value = '';
  els.studentRoll.value = '';

  setAttendanceStatus('Student added.', 'info');
  renderStudents();
  renderAttendanceTable();
  renderReport();
}

function renderReport() {
  const reportType = els.reportType.value;
  const className = els.classSelect.value;
  const records = getAttendanceRecords();

  const allStudents = getStudents().filter(s => s.className === className);

  if (allStudents.length === 0) {
    els.reportOutput.innerHTML = `<div style="color: var(--muted);">Add students in this class to generate reports.</div>`;
    return;
  }

  const dates = records[className] ? Object.keys(records[className]).sort() : [];

  if (reportType === 'studentSummary') {
    const rows = allStudents
      .slice()
      .sort((a, b) => Number(a.rollNo) - Number(b.rollNo))
      .map(s => {
        let present = 0;
        let absent = 0;
        for (const dateISO of dates) {
          const mark = records[className]?.[dateISO]?.[s.id];
          if (mark === 'present') present++;
          if (mark === 'absent') absent++;
        }
        const total = present + absent;
        const rate = total ? Math.round((present / total) * 100) : 0;

        return { s, present, absent, total, rate };
      });

    els.reportOutput.innerHTML = `
      <div class="kv">
        <div><span class="muted">Class:</span> <b>${escapeHtml(className)}</b></div>
        <div><span class="muted">Dates recorded:</span> <b>${dates.length}</b></div>
      </div>
      <div class="divider"></div>
      <div class="table" role="table" aria-label="Student summary report" style="margin-top:10px;">
        <div class="table-head" style="grid-template-columns: 1.6fr .8fr .6fr;">
          <div>Student</div><div>Present/Absent</div><div>Attendance %</div>
        </div>
        ${rows.map(r => `
          <div class="table-row" style="grid-template-columns: 1.6fr .8fr .6fr; display:grid; gap:10px;">
            <div>${escapeHtml(String(r.s.rollNo))}. ${escapeHtml(r.s.name)}</div>
            <div>${r.present} / ${r.absent}</div>
            <div><span class="badge" style="border-color: rgba(110,168,254,.45); background: rgba(110,168,254,.12)">${r.rate}%</span></div>
          </div>
        `).join('')}
      </div>
    `;
    return;
  }

  // dateSummary
  // For each date: total present/absent
  const dateRows = dates.map(dateISO => {
    const present = allStudents.filter(s => records[className]?.[dateISO]?.[s.id] === 'present').length;
    const absent = allStudents.filter(s => records[className]?.[dateISO]?.[s.id] === 'absent').length;
    return { dateISO, present, absent };
  }).reverse();

  els.reportOutput.innerHTML = `
    <div class="kv">
      <div><span class="muted">Class:</span> <b>${escapeHtml(className)}</b></div>
      <div><span class="muted">Dates recorded:</span> <b>${dates.length}</b></div>
    </div>
    <div class="divider"></div>
    <div class="table" role="table" aria-label="Date summary report" style="margin-top:10px;">
      <div class="table-head" style="grid-template-columns: 1fr 1fr .8fr;">
        <div>Date</div><div>Present/Absent</div><div>Present %</div>
      </div>
      ${dateRows.map(r => {
        const total = r.present + r.absent;
        const rate = total ? Math.round((r.present / total) * 100) : 0;
        return `
          <div class="table-row" style="grid-template-columns: 1fr 1fr .8fr; display:grid; gap:10px;">
            <div>${escapeHtml(r.dateISO)}</div>
            <div>${r.present} / ${r.absent}</div>
            <div><span class="badge" style="border-color: rgba(45,212,191,.55); background: rgba(45,212,191,.14)">${rate}%</span></div>
          </div>
        `;
      }).join('')}
    </div>
  `;
}

function populateReportFilter() {
  // optional future filter; currently only 'all'
  els.reportFilter.innerHTML = `<option value="all">All</option>`;
}

function escapeHtml(s) {
  return String(s)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '<')
    .replaceAll('>', '>')
    .replaceAll('"', '"')
    .replaceAll("'", '&#039;');
}

function exportData() {
  const payload = {
    version: 1,
    exportedAt: new Date().toISOString(),
    students: getStudents(),
    attendance: getAttendanceRecords()
  };

  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);

  const a = document.createElement('a');
  a.href = url;
  a.download = `school-erp-attendance-export_${Date.now()}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();

  URL.revokeObjectURL(url);
  setAttendanceStatus('Export downloaded.', 'info');
}

function importDataFile(file) {
  if (!file) return;

  const reader = new FileReader();
  reader.onload = () => {
    try {
      const text = String(reader.result || '');
      const parsed = JSON.parse(text);

      if (!parsed || typeof parsed !== 'object') throw new Error('Invalid JSON');
      if (!Array.isArray(parsed.students) || typeof parsed.attendance !== 'object') {
        throw new Error('Unexpected format');
      }

      if (!confirm('Import will overwrite existing saved data in this browser. Continue?')) return;

      setStudents(parsed.students);
      setAttendanceRecords(parsed.attendance);

      setAttendanceStatus('Import completed.', 'info');
      populateClassSelect();
      renderAttendanceTable();
      renderReport();
    } catch (e) {
      setAttendanceStatus('Import failed: invalid JSON file.', 'error');
    }
  };
  reader.readAsText(file);
}

function resetAll() {
  if (!confirm('Reset will clear all saved attendance + students for this browser. Continue?')) return;
  localStorage.removeItem(LS_KEYS.students);
  localStorage.removeItem(LS_KEYS.attendance);
  localStorage.removeItem(LS_KEYS.lastClass);

  setAttendanceStatus('All data cleared.', 'info');
  populateClassSelect();
  renderAttendanceTable();
  renderReport();
}

function wireEvents() {
  els.classSelect.addEventListener('change', () => {
    const className = els.classSelect.value;
    localStorage.setItem(LS_KEYS.lastClass, className);
    renderStudents();
    renderAttendanceTable();
    renderReport();
    populateReportFilter();
  });

  els.dateInput.addEventListener('change', () => {
    renderAttendanceTable();
  });

  els.btnAddStudent.addEventListener('click', addStudent);

  els.btnLoadAttendance.addEventListener('click', () => {
    renderAttendanceTable();
  });

  els.btnMarkAllPresent.addEventListener('click', () => markAll('present'));
  els.btnMarkAllAbsent.addEventListener('click', () => markAll('absent'));
  els.btnSaveAttendance.addEventListener('click', saveAttendance);

  els.btnGenerateReport.addEventListener('click', () => {
    renderReport();
    setAttendanceStatus('Report generated.', 'info');
  });

  // Export/Import/Reset
  els.btnExport.addEventListener('click', exportData);

  els.btnImport.addEventListener('click', () => {
    els.fileInput.click();
  });

  els.fileInput.addEventListener('change', () => {
    importDataFile(els.fileInput.files?.[0]);
    els.fileInput.value = '';
  });

  els.btnReset.addEventListener('click', resetAll);

  // Improve usability: Enter to add student
  els.studentName.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') addStudent();
  });
  els.studentRoll.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') addStudent();
  });
}

function init() {
  els.dateInput.value = els.dateInput.value || todayISO();

  wireEvents();
  populateReportFilter();
  populateClassSelect();

  renderAttendanceTable();
  renderReport();
  setAttendanceStatus('Ready. Add students, then mark attendance.', 'info');
}

init();

