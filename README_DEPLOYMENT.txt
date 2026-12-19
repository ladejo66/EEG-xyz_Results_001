EEG825 MULTI-COURSE RESULTS PORTAL — VERSION 2

WHAT IS INCLUDED
- A single portal with a course selector.
- Central settings in portal.config.json.
- Per-course Excel workbooks stored under data/courses/ (never under public/).
- Result columns defined per course in portal.config.json.
- Printable result slip and responsive mobile layout.
- Matriculation-number-only lookup (no PIN/password added).
- Basic response headers and best-effort per-instance request throttling.

DEPLOYMENT
1. Keep the GitHub repository PRIVATE because it contains student examination records.
2. Upload/replace the repository contents with this package. Keep the repository root as the Vercel Root Directory.
3. In Vercel use Framework Preset: Other; Build Command: blank; Output Directory: public; Install Command: npm install.
4. Deploy. Vercel should install the xlsx dependency and publish the static frontend plus API functions.
5. Test using a real matriculation number privately in your own browser. Do not post student records or valid matriculation numbers in public screenshots or chats.

ADDING ANOTHER COURSE
1. Add its Excel workbook under data/courses/, for example data/courses/eee311.xlsx.
2. Open portal.config.json and add another object inside the courses array.
3. Give it a unique lowercase id (e.g. eee311), courseCode, courseTitle, session, semester, examinationType, examiner, examinerTitle, workbook path, worksheet name, lookupColumn, and resultColumns.
4. The workbook's first row must contain headers that exactly match lookupColumn and each resultColumns[].key.
5. Commit and push the changes to GitHub. Vercel will redeploy automatically if Git integration is enabled.

CHANGING THE CURRENT COURSE
Edit the relevant course entry in portal.config.json and replace data/courses/eeg825.xlsx with the new workbook (or change the workbook path). Ensure worksheet and column headers match exactly. No frontend edits should be needed for ordinary course metadata or column changes.

EXCEL REQUIREMENTS
- One row per student, with column headers in the first row.
- Matric No should be stored consistently as text, especially if identifiers may contain leading zeroes.
- Do not merge cells in the data table.
- The configured worksheet name must match exactly.
- Each resultColumns key must exactly match an Excel header.

BRANDING
Set institutionName, departmentName, brandPrimary and brandAccent in portal.config.json. To add a logo, place an image in public/ (for example public/unilag-logo.png) and set logoPath to /unilag-logo.png. Only use a logo you are authorised to publish.

SECURITY AND PRIVACY LIMITATIONS
- Matriculation-number-only lookup is not strong authentication. Anyone who knows or guesses a valid number can request that student's result.
- The included in-memory throttle is best-effort only; serverless instances do not share counters and it is not a substitute for a persistent rate-limiting service or authentication.
- Keep the GitHub repository private. Do not put Excel workbooks in public/.
- noindex is a crawler hint, not access control.
- Do not use this portal for confidential high-stakes publication without institutional approval and a security review.

TESTS
Run: npm install
Run: node --check api/courses.js
Run: node --check "api/result/[courseId]/[matricNo].js"
Run: node --check public/script.js

This package has not been deployed to Vercel by the assistant. After pushing it to the connected GitHub repository, check the Vercel deployment logs and test the live site.
