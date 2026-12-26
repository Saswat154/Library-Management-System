const PDFDocument = require('pdfkit');
const ExcelJS = require('exceljs');
const pool = require('../config/db');

function sendPdf(res, title, headers, rows, filename) {
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);

  const doc = new PDFDocument({ margin: 40, size: 'A4' });
  doc.pipe(res);

  doc.fontSize(18).text('Library Management System', { align: 'center' });
  doc.fontSize(13).text(title, { align: 'center' });
  doc.fontSize(9).fillColor('#666666').text(`Generated on: ${new Date().toLocaleString()}`, { align: 'center' });
  doc.moveDown(1.5);

  doc.fillColor('#000000').fontSize(10);
  doc.text(headers.join('  |  '), { underline: true });
  doc.moveDown(0.5);

  if (rows.length === 0) {
    doc.text('No records found for the selected criteria.');
  } else {
    rows.forEach((row, idx) => {
      doc.text(`${idx + 1}. ${row.join('  |  ')}`);
      doc.moveDown(0.3);
    });
  }

  doc.end();
}

async function sendExcel(res, sheetName, columns, rows, filename) {
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet(sheetName);
  sheet.columns = columns;
  rows.forEach((r) => sheet.addRow(r));
  sheet.getRow(1).font = { bold: true };

  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
  await workbook.xlsx.write(res);
  res.end();
}

async function booksPdf(req, res, next) {
  try {
    const [rows] = await pool.query(
      `SELECT b.id, b.title, a.author_name, c.category_name, b.available_copies, b.total_copies
       FROM books b JOIN authors a ON b.author_id = a.id JOIN categories c ON b.category_id = c.id
       ORDER BY b.title ASC`
    );
    sendPdf(
      res,
      'Complete Book Inventory Report',
      ['ID', 'Title', 'Author', 'Category', 'Available/Total'],
      rows.map((r) => [r.id, r.title, r.author_name, r.category_name, `${r.available_copies}/${r.total_copies}`]),
      'books-inventory.pdf'
    );
  } catch (err) {
    next(err);
  }
}

async function studentsPdf(req, res, next) {
  try {
    const [rows] = await pool.query(
      `SELECT s.student_code, u.name, u.email, s.department, u.status
       FROM students s JOIN users u ON s.user_id = u.id ORDER BY u.name ASC`
    );
    sendPdf(
      res,
      'Registered Students Report',
      ['Code', 'Name', 'Email', 'Department', 'Status'],
      rows.map((r) => [r.student_code, r.name, r.email, r.department || '-', r.status]),
      'students-report.pdf'
    );
  } catch (err) {
    next(err);
  }
}

async function issuesPdf(req, res, next) {
  try {
    const [rows] = await pool.query(
      `SELECT bi.id, b.title, u.name AS student_name, bi.issue_date, bi.due_date, bi.status
       FROM book_issues bi JOIN books b ON bi.book_id = b.id
       JOIN students s ON bi.student_id = s.id JOIN users u ON s.user_id = u.id
       ORDER BY bi.issue_date DESC`
    );
    sendPdf(
      res,
      'Book Issues Report',
      ['Issue ID', 'Book', 'Student', 'Issue Date', 'Due Date', 'Status'],
      rows.map((r) => [r.id, r.title, r.student_name, String(r.issue_date).slice(0, 10), String(r.due_date).slice(0, 10), r.status]),
      'issues-report.pdf'
    );
  } catch (err) {
    next(err);
  }
}

async function overduePdf(req, res, next) {
  try {
    const [rows] = await pool.query(
      `SELECT bi.id, b.title, u.name AS student_name, bi.due_date, DATEDIFF(CURDATE(), bi.due_date) AS overdue_days
       FROM book_issues bi JOIN books b ON bi.book_id = b.id
       JOIN students s ON bi.student_id = s.id JOIN users u ON s.user_id = u.id
       WHERE bi.status IN ('Issued', 'Overdue') AND bi.due_date < CURDATE()
       ORDER BY bi.due_date ASC`
    );
    sendPdf(
      res,
      'Overdue Books Report',
      ['Issue ID', 'Book', 'Student', 'Due Date', 'Overdue Days'],
      rows.map((r) => [r.id, r.title, r.student_name, String(r.due_date).slice(0, 10), `${r.overdue_days} days`]),
      'overdue-report.pdf'
    );
  } catch (err) {
    next(err);
  }
}

async function finesPdf(req, res, next) {
  try {
    const [rows] = await pool.query(
      `SELECT f.id, u.name AS student_name, b.title, f.overdue_days, f.fine_amount, f.payment_status
       FROM fines f JOIN book_issues bi ON f.issue_id = bi.id JOIN books b ON bi.book_id = b.id
       JOIN students s ON f.student_id = s.id JOIN users u ON s.user_id = u.id
       ORDER BY f.created_at DESC`
    );
    sendPdf(
      res,
      'Fine Collection Report',
      ['Fine ID', 'Student', 'Book', 'Overdue Days', 'Amount (INR)', 'Status'],
      rows.map((r) => [r.id, r.student_name, r.title, r.overdue_days, `Rs. ${r.fine_amount}`, r.payment_status]),
      'fines-report.pdf'
    );
  } catch (err) {
    next(err);
  }
}

async function booksExcel(req, res, next) {
  try {
    const [rows] = await pool.query(
      `SELECT b.id, b.isbn, b.title, a.author_name, c.category_name, b.total_copies, b.available_copies, b.shelf_location
       FROM books b JOIN authors a ON b.author_id = a.id JOIN categories c ON b.category_id = c.id`
    );
    await sendExcel(
      res,
      'Books',
      [
        { header: 'ID', key: 'id', width: 10 },
        { header: 'ISBN', key: 'isbn', width: 20 },
        { header: 'Title', key: 'title', width: 35 },
        { header: 'Author', key: 'author_name', width: 25 },
        { header: 'Category', key: 'category_name', width: 20 },
        { header: 'Total Copies', key: 'total_copies', width: 15 },
        { header: 'Available Copies', key: 'available_copies', width: 18 },
        { header: 'Shelf', key: 'shelf_location', width: 15 }
      ],
      rows,
      'books-inventory.xlsx'
    );
  } catch (err) {
    next(err);
  }
}

async function studentsExcel(req, res, next) {
  try {
    const [rows] = await pool.query(
      `SELECT s.student_code, u.name, u.email, s.phone, s.department, s.course, u.status
       FROM students s JOIN users u ON s.user_id = u.id`
    );
    await sendExcel(
      res,
      'Students',
      [
        { header: 'Student Code', key: 'student_code', width: 18 },
        { header: 'Name', key: 'name', width: 25 },
        { header: 'Email', key: 'email', width: 30 },
        { header: 'Phone', key: 'phone', width: 16 },
        { header: 'Department', key: 'department', width: 22 },
        { header: 'Course', key: 'course', width: 20 },
        { header: 'Status', key: 'status', width: 12 }
      ],
      rows,
      'students-list.xlsx'
    );
  } catch (err) {
    next(err);
  }
}

async function issuesExcel(req, res, next) {
  try {
    const [rows] = await pool.query(
      `SELECT bi.id, b.title, u.name AS student_name, s.student_code, bi.issue_date, bi.due_date, bi.status
       FROM book_issues bi JOIN books b ON bi.book_id = b.id
       JOIN students s ON bi.student_id = s.id JOIN users u ON s.user_id = u.id`
    );
    await sendExcel(
      res,
      'Issues',
      [
        { header: 'Issue ID', key: 'id', width: 12 },
        { header: 'Book Title', key: 'title', width: 35 },
        { header: 'Student Name', key: 'student_name', width: 25 },
        { header: 'Student Code', key: 'student_code', width: 18 },
        { header: 'Issue Date', key: 'issue_date', width: 15 },
        { header: 'Due Date', key: 'due_date', width: 15 },
        { header: 'Status', key: 'status', width: 14 }
      ],
      rows,
      'book-issues.xlsx'
    );
  } catch (err) {
    next(err);
  }
}

module.exports = {
  booksPdf, studentsPdf, issuesPdf, overduePdf, finesPdf,
  booksExcel, studentsExcel, issuesExcel
};
