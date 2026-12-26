import { useEffect, useState } from 'react';
import { FiBookOpen } from 'react-icons/fi';
import api from '../../services/api';
import { useToast } from '../../context/ToastContext';
import Modal from '../../components/Modal';

export default function BrowseBooks() {
  const [books, setBooks] = useState([]);
  const [categories, setCategories] = useState([]);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [availabilityFilter, setAvailabilityFilter] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [selectedBook, setSelectedBook] = useState(null);
  const { addToast } = useToast();

  const fetchBooks = async () => {
    const params = new URLSearchParams({
      search,
      category_id: categoryFilter,
      availability: availabilityFilter,
      page,
      limit: 12
    });
    const res = await api.get(`/books?${params.toString()}`);
    setBooks(res.data.books);
    setTotalPages(res.data.pagination.totalPages || 1);
  };

  useEffect(() => {
    api.get('/categories').then((r) => setCategories(r.data.categories));
  }, []);

  useEffect(() => {
    fetchBooks();
  }, [search, categoryFilter, availabilityFilter, page]);

  const handleRequestBook = async (bookId) => {
    try {
      await api.post('/requests', { book_id: bookId });
      addToast('Book request submitted! Awaiting admin approval.', 'success');
      setSelectedBook(null);
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to submit request.', 'error');
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Browse Books</h1>
          <p>Explore the digital library catalog and request books.</p>
        </div>
      </div>

      <div className="card" style={{ marginBottom: 20, display: 'flex', gap: 12, flexWrap: 'wrap' }}>
        <input
          className="form-control"
          placeholder="Search by title, author, or ISBN..."
          value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(1); }}
          style={{ maxWidth: 280 }}
        />
        <select className="form-control" value={categoryFilter} onChange={(e) => { setCategoryFilter(e.target.value); setPage(1); }} style={{ maxWidth: 200 }}>
          <option value="">All Categories</option>
          {categories.map((c) => <option key={c.id} value={c.id}>{c.category_name}</option>)}
        </select>
        <select className="form-control" value={availabilityFilter} onChange={(e) => { setAvailabilityFilter(e.target.value); setPage(1); }} style={{ maxWidth: 180 }}>
          <option value="">All Books</option>
          <option value="available">Available Only</option>
        </select>
      </div>

      <div className="books-grid">
        {books.map((b) => (
          <div key={b.id} className="card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                <span className="badge badge-info">{b.category_name}</span>
                <span className={`badge ${b.available_copies > 0 ? 'badge-success' : 'badge-danger'}`}>
                  {b.available_copies > 0 ? `${b.available_copies} Available` : 'Out of Stock'}
                </span>
              </div>
              <h3 style={{ fontSize: 16, marginBottom: 6 }}>{b.title}</h3>
              <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginBottom: 12 }}>by {b.author_name}</p>
            </div>
            <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
              <button className="btn btn-secondary btn-sm" style={{ flex: 1 }} onClick={() => setSelectedBook(b)}>
                View Details
              </button>
              <button
                className="btn btn-primary btn-sm"
                style={{ flex: 1 }}
                disabled={b.available_copies <= 0}
                onClick={() => handleRequestBook(b.id)}
              >
                <FiBookOpen /> Request
              </button>
            </div>
          </div>
        ))}
      </div>

      <div style={{ display: 'flex', justifyContent: 'center', gap: 10, marginTop: 24 }}>
        <button className="btn btn-secondary btn-sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>Prev</button>
        <span style={{ alignSelf: 'center', fontSize: 13 }}>Page {page} of {totalPages}</span>
        <button className="btn btn-secondary btn-sm" disabled={page >= totalPages} onClick={() => setPage(page + 1)}>Next</button>
      </div>

      <Modal isOpen={!!selectedBook} onClose={() => setSelectedBook(null)} title={selectedBook?.title || 'Book Details'}>
        {selectedBook && (
          <div>
            <p style={{ marginBottom: 8 }}><strong>Author:</strong> {selectedBook.author_name}</p>
            <p style={{ marginBottom: 8 }}><strong>Category:</strong> {selectedBook.category_name}</p>
            <p style={{ marginBottom: 8 }}><strong>ISBN:</strong> {selectedBook.isbn || 'N/A'}</p>
            <p style={{ marginBottom: 8 }}><strong>Shelf Location:</strong> {selectedBook.shelf_location || 'N/A'}</p>
            <p style={{ marginBottom: 8 }}><strong>Availability:</strong> {selectedBook.available_copies} / {selectedBook.total_copies}</p>
            <p style={{ marginBottom: 16, color: 'var(--text-secondary)' }}>{selectedBook.description || 'No description available.'}</p>
            <button
              className="btn btn-primary"
              disabled={selectedBook.available_copies <= 0}
              onClick={() => handleRequestBook(selectedBook.id)}
            >
              Request This Book
            </button>
          </div>
        )}
      </Modal>
    </div>
  );
}
