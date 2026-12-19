const fs = require('fs');
const path = require('path');

module.exports = (req, res) => {
  res.setHeader('Cache-Control', 'no-store, max-age=0');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ message: 'Method not allowed' });
  }
  try {
    const config = JSON.parse(fs.readFileSync(path.join(process.cwd(), 'portal.config.json'), 'utf8'));
    const courses = (config.courses || []).map(c => ({
      id: c.id,
      courseCode: c.courseCode,
      courseTitle: c.courseTitle,
      academicSession: c.academicSession,
      semester: c.semester,
      examinationType: c.examinationType
    }));
    return res.status(200).json({
      institutionName: config.institutionName || '',
      departmentName: config.departmentName || '',
      logoPath: config.logoPath || '',
      brandPrimary: config.brandPrimary || '#0759a6',
      brandAccent: config.brandAccent || '#e7eef7',
      pageTitle: config.pageTitle || 'Examination Results Portal',
      courses
    });
  } catch (error) {
    console.error('Unable to load portal configuration:', error);
    return res.status(500).json({ message: 'Portal configuration is unavailable.' });
  }
};
