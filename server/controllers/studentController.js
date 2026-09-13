import { parseCSV, parseExcel } from '../utils/studentParser.js';

export const uploadStudents = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'No file uploaded' });
    }

    const ext = req.file.originalname.split('.').pop().toLowerCase();
    let students;

    if (ext === 'csv') {
      students = await parseCSV(req.file.buffer);
    } else if (ext === 'xlsx' || ext === 'xls') {
      students = parseExcel(req.file.buffer);
    } else {
      return res.status(400).json({ message: 'Unsupported file type. Use .csv, .xlsx, or .xls' });
    }

    const valid = students.filter((s) => s.status === 'Valid');
    const invalid = students.filter((s) => s.status === 'Invalid');

    res.json({
      students,
      summary: { total: students.length, valid: valid.length, invalid: invalid.length },
    });
  } catch (error) {
    res.status(400).json({ message: error.message || 'Failed to parse file' });
  }
};
