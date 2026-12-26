import { FiDownload } from 'react-icons/fi';
import api from '../../services/api';
import { useToast } from '../../context/ToastContext';

export default function Reports() {
  const { addToast } = useToast();

  const downloadFile = async (endpoint, filename) => {
    try {
      const res = await api.get(endpoint, { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', filename);
      document.body.appendChild(link);
      link.click();
      link.remove();
      addToast(`Downloaded ${filename}`, 'success');
    } catch {
      addToast('Failed to download report.', 'error');
    }
  };

  const pdfReports = [
    { label: 'Complete Book Inventory (PDF)', endpoint: '/reports/books/pdf', file: 'books-inventory.pdf' },
    { label: 'Student List Report (PDF)', endpoint: '/reports/students/pdf', file: 'students-report.pdf' },
    { label: 'Issued Books Report (PDF)', endpoint: '/reports/issues/pdf', file: 'issues-report.pdf' },
    { label: 'Overdue Books Report (PDF)', endpoint: '/reports/overdue/pdf', file: 'overdue-report.pdf' },
    { label: 'Fine Collection Report (PDF)', endpoint: '/reports/fines/pdf', file: 'fines-report.pdf' }
  ];

  const excelReports = [
    { label: 'Book Inventory (Excel)', endpoint: '/reports/books/excel', file: 'books-inventory.xlsx' },
    { label: 'Student Details (Excel)', endpoint: '/reports/students/excel', file: 'students-list.xlsx' },
    { label: 'Issue Records (Excel)', endpoint: '/reports/issues/excel', file: 'book-issues.xlsx' }
  ];

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Reports & Exports</h1>
          <p>Download library inventory, circulation, and fine reports in PDF or Excel format.</p>
        </div>
      </div>

      <div className="charts-grid">
        <div className="card">
          <h3 style={{ marginBottom: 16 }}>PDF Reports</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {pdfReports.map((r) => (
              <button key={r.file} className="btn btn-secondary" style={{ justifyContent: 'space-between' }} onClick={() => downloadFile(r.endpoint, r.file)}>
                <span>{r.label}</span>
                <FiDownload />
              </button>
            ))}
          </div>
        </div>

        <div className="card">
          <h3 style={{ marginBottom: 16 }}>Excel Exports</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {excelReports.map((r) => (
              <button key={r.file} className="btn btn-secondary" style={{ justifyContent: 'space-between' }} onClick={() => downloadFile(r.endpoint, r.file)}>
                <span>{r.label}</span>
                <FiDownload />
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
