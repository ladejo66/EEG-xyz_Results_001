document.addEventListener('DOMContentLoaded', () => {
  const courseSelect = document.getElementById('courseSelect');
  const matricInput = document.getElementById('matricInput');
  const submitButton = document.getElementById('submitButton');
  const output = document.getElementById('output');
  const status = document.getElementById('statusMessage');
  let portal = null;
  let currentResult = null;

  const esc = value => String(value ?? '').replace(/[&<>"']/g, ch => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[ch]);

  function setBranding(config) {
    document.title = config.pageTitle || 'Examination Results Portal';
    document.getElementById('pageHeading').textContent = config.pageTitle || 'Examination Results Portal';
    document.getElementById('institutionName').textContent = config.institutionName || '';
    document.getElementById('departmentName').textContent = config.departmentName || '';
    document.documentElement.style.setProperty('--brand-primary', config.brandPrimary || '#0759a6');
    document.documentElement.style.setProperty('--brand-accent', config.brandAccent || '#e7eef7');
    const logo = document.getElementById('institutionLogo');
    if (config.logoPath) { logo.src = config.logoPath; logo.hidden = false; }
  }

  async function loadCourses() {
    submitButton.disabled = true;
    status.textContent = 'Loading available courses…';
    try {
      const response = await fetch('/api/courses', { headers: { Accept: 'application/json' }, cache: 'no-store' });
      if (!response.ok) throw new Error('Unable to load the course list.');
      portal = await response.json();
      setBranding(portal);
      courseSelect.innerHTML = '<option value="">Choose a course</option>' +
        (portal.courses || []).map(c => `<option value="${esc(c.id)}">${esc(c.courseCode)} — ${esc(c.courseTitle)} (${esc(c.academicSession || '')})</option>`).join('');
      if ((portal.courses || []).length === 1) courseSelect.value = portal.courses[0].id;
      status.textContent = (portal.courses || []).length ? '' : 'No courses have been configured yet.';
    } catch (error) {
      status.textContent = error.message || 'The portal could not be initialised.';
    } finally {
      submitButton.disabled = false;
    }
  }

  function renderResult(payload) {
    currentResult = payload;
    const course = payload.course;
    const columns = course.resultColumns || [];
    const values = payload.result || {};
    output.innerHTML = `
      <article class="result-card" id="printableResult">
        <div class="result-heading">
          <h2>${esc(course.courseCode)} — ${esc(course.courseTitle)}</h2>
          <p>${esc(course.academicSession || '')} · ${esc(course.semester || '')}</p>
          <p>${esc(course.examinationType || '')}</p>
        </div>
        <div class="table-wrap"><table class="result-table">
          <thead><tr>${columns.map(c => `<th scope="col">${esc(c.label)}</th>`).join('')}</tr></thead>
          <tbody><tr>${columns.map(c => `<td>${esc(values[c.key])}</td>`).join('')}</tr></tbody>
        </table></div>
        <div class="examiner-block"><strong>${esc(course.examiner || '')}</strong><span>${esc(course.examinerTitle || '')}</span></div>
      </article>
      <div class="result-actions"><button type="button" class="print-button" id="printButton">Print Result</button></div>`;
    document.getElementById('printButton').addEventListener('click', () => window.print());
  }

  async function getResult() {
    const courseId = courseSelect.value;
    const matricNo = matricInput.value.trim();
    output.replaceChildren();
    currentResult = null;
    if (!courseId) { status.textContent = 'Please select a course.'; courseSelect.focus(); return; }
    if (!matricNo) { status.textContent = 'Please enter your matriculation number.'; matricInput.focus(); return; }

    submitButton.disabled = true;
    status.textContent = 'Retrieving result…';
    try {
      const url = `/api/result/${encodeURIComponent(courseId)}/${encodeURIComponent(matricNo)}`;
      const response = await fetch(url, { method: 'GET', headers: { Accept: 'application/json' }, cache: 'no-store' });
      const payload = await response.json().catch(() => ({}));
      if (response.ok) { status.textContent = ''; renderResult(payload); }
      else status.textContent = payload.message || (response.status === 404 ? 'Result not found.' : 'Unable to retrieve the result.');
    } catch (error) {
      status.textContent = 'A connection error occurred. Please try again later.';
    } finally {
      submitButton.disabled = false;
    }
  }

  submitButton.addEventListener('click', getResult);
  matricInput.addEventListener('keydown', event => { if (event.key === 'Enter') getResult(); });
  courseSelect.addEventListener('change', () => { output.replaceChildren(); status.textContent = ''; });
  loadCourses();
});
