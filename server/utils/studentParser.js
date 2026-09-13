import csv from 'csv-parser';
import XLSX from 'xlsx';
import { Readable } from 'stream';

const NAME_COLUMNS = ['name', 'student name', 'full name', 'studentname', 'fullname'];
const EMAIL_COLUMNS = ['email', 'email id', 'mail id', 'emailid', 'mailid', 'e-mail'];

const normalizeHeader = (h) => String(h || '').trim().toLowerCase();

const findColumn = (headers, candidates) => {
  for (const h of headers) {
    const norm = normalizeHeader(h);
    if (candidates.includes(norm)) return h;
  }
  for (const h of headers) {
    const norm = normalizeHeader(h);
    for (const c of candidates) {
      if (norm.includes(c.replace(/\s/g, '')) || norm.includes(c)) return h;
    }
  }
  return null;
};

const isValidEmail = (email) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email || '').trim());

export const validateStudents = (records) => {
  const seenEmails = new Set();
  return records.map((record, index) => {
    const errors = [];
    const name = String(record.name || '').trim();
    const email = String(record.email || '').trim().toLowerCase();

    if (!name) errors.push('Missing name');
    if (!email) errors.push('Missing email');
    else if (!isValidEmail(email)) errors.push('Invalid email format');
    else if (seenEmails.has(email)) errors.push('Duplicate email');
    else seenEmails.add(email);

    return {
      id: index + 1,
      name,
      email,
      status: errors.length === 0 ? 'Valid' : 'Invalid',
      errors,
    };
  });
};

const mapRows = (rows, headers) => {
  const nameCol = findColumn(headers, NAME_COLUMNS);
  const emailCol = findColumn(headers, EMAIL_COLUMNS);

  if (!nameCol) throw new Error('Could not find a name column. Expected: name, student name, or full name');
  if (!emailCol) throw new Error('Could not find an email column. Expected: email, email id, or mail id');

  return rows.map((row) => ({
    name: row[nameCol],
    email: row[emailCol],
  }));
};

export const parseCSV = (buffer) =>
  new Promise((resolve, reject) => {
    const rows = [];
    const stream = Readable.from(buffer);
    stream
      .pipe(csv())
      .on('data', (row) => rows.push(row))
      .on('end', () => {
        try {
          if (rows.length === 0) throw new Error('CSV file is empty');
          const headers = Object.keys(rows[0]);
          const mapped = mapRows(rows, headers);
          resolve(validateStudents(mapped));
        } catch (err) {
          reject(err);
        }
      })
      .on('error', reject);
  });

export const parseExcel = (buffer) => {
  const workbook = XLSX.read(buffer, { type: 'buffer' });
  const sheetName = workbook.SheetNames[0];
  if (!sheetName) throw new Error('Excel file has no sheets');

  const sheet = workbook.Sheets[sheetName];
  const rows = XLSX.utils.sheet_to_json(sheet);
  if (rows.length === 0) throw new Error('Excel file is empty');

  const headers = Object.keys(rows[0]);
  const mapped = mapRows(rows, headers);
  return validateStudents(mapped);
};
