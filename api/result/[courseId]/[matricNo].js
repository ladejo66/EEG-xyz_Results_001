const fs = require('fs');
const path = require('path');
const xlsx = require('xlsx');

const workbookCache = new Map();
// Best-effort per-instance throttling. Serverless instances do not share this memory.
const requestWindows = new Map();
const WINDOW_MS = 60 * 1000;
const MAX_REQUESTS_PER_WINDOW = 30;

function rateLimited(req) {
  const forwarded = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim();
  const ip = forwarded || req.socket?.remoteAddress || 'unknown';
  const now = Date.now();
  const current = requestWindows.get(ip);
  if (!current || now - current.start >= WINDOW_MS) {
    requestWindows.set(ip, { start: now, count: 1 });
    return false;
  }
  current.count += 1;
  return current.count > MAX_REQUESTS_PER_WINDOW;
}

function getConfig() {
  return JSON.parse(fs.readFileSync(path.join(process.cwd(), 'portal.config.json'), 'utf8'));
}

function loadRows(course) {
  const workbookPath = path.resolve(process.cwd(), course.workbook);
  const dataRoot = path.resolve(process.cwd(), 'data') + path.sep;
  if (!workbookPath.startsWith(dataRoot)) throw new Error('Workbook path must remain inside data/.');
  const stat = fs.statSync(workbookPath);
  const cached = workbookCache.get(course.id);
  if (cached && cached.mtimeMs === stat.mtimeMs && cached.size === stat.size) return cached.rows;
  const workbook = xlsx.readFile(workbookPath);
  const sheetName = course.worksheet || workbook.SheetNames[0];
  const sheet = workbook.Sheets[sheetName];
  if (!sheet) throw new Error(`Worksheet not found for course ${course.id}.`);
  const rows = xlsx.utils.sheet_to_json(sheet, { defval: '' });
  workbookCache.set(course.id, { mtimeMs: stat.mtimeMs, size: stat.size, rows });
  return rows;
}

module.exports = (req, res) => {
  res.setHeader('Cache-Control', 'no-store, max-age=0');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'no-referrer');
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ message: 'Method not allowed' });
  }
  if (rateLimited(req)) return res.status(429).json({ message: 'Too many requests. Please wait a minute and try again.' });

  const courseId = String(req.query.courseId || '').trim().toLowerCase();
  const matricNo = String(req.query.matricNo || '').trim();
  if (!/^[a-z0-9-]{2,40}$/.test(courseId) || !matricNo || matricNo.length > 64) {
    return res.status(400).json({ message: 'Please select a course and enter a valid matriculation number.' });
  }

  try {
    const config = getConfig();
    const course = (config.courses || []).find(c => c.id === courseId);
    if (!course) return res.status(404).json({ message: 'Course not found.' });
    if (!Array.isArray(course.resultColumns) || !course.resultColumns.length) throw new Error(`No result columns configured for ${courseId}.`);

    const rows = loadRows(course);
    const student = rows.find(row => String(row[course.lookupColumn || 'Matric No'] ?? '').trim() === matricNo);
    if (!student) return res.status(404).json({ message: 'Matriculation number not found for the selected course.' });

    const result = {};
    for (const column of course.resultColumns) result[column.key] = student[column.key] ?? '';
    return res.status(200).json({
      course: {
        courseCode: course.courseCode,
        courseTitle: course.courseTitle,
        academicSession: course.academicSession,
        semester: course.semester,
        examinationType: course.examinationType,
        examiner: course.examiner,
        examinerTitle: course.examinerTitle,
        resultColumns: course.resultColumns
      },
      result
    });
  } catch (error) {
    console.error('Unable to retrieve examination result:', error);
    return res.status(500).json({ message: 'Unable to retrieve results at this time.' });
  }
};
