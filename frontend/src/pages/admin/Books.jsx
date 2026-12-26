import { useEffect, useState } from 'react';
import { FiPlus, FiEdit2, FiTrash2 } from 'react-icons/fi';
import api from '../../services/api';
import { useToast } from '../../context/ToastContext';
import Modal from '../../components/Modal';

export default function Books() {
  const [books, setBooks] = useState([]);
  const [categories, setCategories] = useState([]);
  const [authors, setAuthors] = useState([]);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [availabilityFilter, setAvailabilityFilter] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [coverFile, setCoverFile] = useState(null);
  const [form, setForm] = useState({
    isbn: '', title: '', author_id: '', category_id: '', publisher: '',
    publication_year: '', description: '', language: 'English',
    total_copies: 1, available_copies: 1, shelf_location: ''
  });
  const { addToast } = useToast();

  const fetchBooks = async () => {
    const params = new URLSearchParams({
      search,
      category_id: categoryFilter,
      availability: availabilityFilter,
      page,
      limit: 10
    });
    const res = await api.get(`/books?${params.toString()}`);
    setBooks(res.data.books);
    setTotalPages(res.data.pagination.totalPages || 1);
  };

  useEffect(() => {
    api.get('/categories').then((r) => setCategories(r.data.categories));
    api.get('/authors').then((r) => setAuthors(r.data.authors));
  }, []);

  useEffect(() => {
    fetchBooks();
  }, [search, categoryFilter, availabilityFilter, page]);

  const openModal = (book = null) => {
    setEditing(book);
    setCoverFile(null);
    if (book) {
      setForm({
        isbn: book.isbn || '',
        title: book.title,
        author_id: book.author_id,
        category_id: book.category_id,
        publisher: book.publisher || '',
        publication_year: book.publication_year || '',
        description: book.description || '',
        language: book.language || 'English',
        total_copies: book.total_copies,
        available_copies: book.available_copies,
        shelf_location: book.shelf_location || ''
      });
    } else {
      setForm({
        isbn: '', title: '', author_id: authors[0]?.id || '', category_id: categories[0]?.id || '',
        publisher: '', publication_year: '', description: '', language: 'English',
        total_copies: 1, available_copies: 1, shelf_location: ''
      });
    }
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => fd.append(k, v));
      if (coverFile) fd.append('cover', coverFile);

      if (editing) {
        await api.put(`/books/${editing.id}`, fd, { headers: { 'Content-Type': 'multipart/form-data' } });
        addToast('Book updated successfully.', 'success');
      } else {
        await api.post('/books', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
        addToast('Book added successfully.', 'success');
      }
      setModalOpen(false);
      fetchBooks();
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to save book.', 'error');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this book?')) return;
    try {
      await api.delete(`/books/${id}`);
      addToast('Book deleted.', 'success');
      fetchBooks();
    } catch (err) {
      addToast(err.response?.data?.message || 'Cannot delete book.', 'error');
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Book Management</h1>
          <p>Manage library catalog, copies, shelf locations, and covers.</p>
        </div>
        <button className="btn btn-primary" onClick={() => openModal()}><FiPlus /> Add Book</button>
      </div>

      <div className="card" style={{ marginBottom: 20, display: 'flex', gap: 12, flexWrap: 'wrap' }}>
        <input
          className="form-control"
          placeholder="Search by title, ISBN, or author..."
          value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(1); }}
          style={{ maxWidth: 280 }}
        />
        <select className="form-control" value={categoryFilter} onChange={(e) => { setCategoryFilter(e.target.value); setPage(1); }} style={{ maxWidth: 200 }}>
          <option value="">All Categories</option>
          {categories.map((c) => <option key={c.id} value={c.id}>{c.category_name}</option>)}
        </select>
        <select className="form-control" value={availabilityFilter} onChange={(e) => { setAvailabilityFilter(e.target.value); setPage(1); }} style={{ maxWidth: 180 }}>
          <option value="">All Availability</option>
          <option value="available">Available</option>
          <option value="unavailable">Out of Stock</option>
        </select>
      </div>

      <div className="card table-wrapper">
        <table>
          <thead>
            <tr>
              <th>Title</th>
              <th>ISBN</th>
              <th>Author</th>
              <th>Category</th>
              <th>Copies (Avail/Total)</th>
              <th>Shelf</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {books.length === 0 ? (
              <tr><td colSpan="7">No books found.</td></tr>
            ) : books.map((b) => (
              <tr key={b.id}>
                <td style={{ fontWeight: 600 }}>{b.title}</td>
                <td>{b.isbn || '-'}</td>
                <td>{b.author_name}</td>
                <td><span className="badge badge-info">{b.category_name}</span></td>
                <td>
                  <span className={`badge ${b.available_copies > 0 ? 'badge-success' : 'badge-danger'}`}>
                    {b.available_copies} / {b.total_copies}
                  </span>
                </td>
                <td>{b.shelf_location || '-'}</td>
                <td style={{ display: 'flex', gap: 8 }}>
                  <button className="btn btn-secondary btn-sm" onClick={() => openModal(b)}><FiEdit2 /></button>
                  <button className="btn btn-danger btn-sm" onClick={() => handleDelete(b.id)}><FiTrash2 /></button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 16 }}>
          <span style={{ fontSize: 13, color: 'var(--text-secondary)' }}>Page {page} of {totalPages}</span>
          <div style={{ display: 'flex', gap: 8 }}>
            <button className="btn btn-secondary btn-sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>Prev</button>
            <button className="btn btn-secondary btn-sm" disabled={page >= totalPages} onClick={() => setPage(page + 1)}>Next</button>
          </div>
        </div>
      </div>

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Book' : 'Add New Book'}>
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Book Title *</label>
            <input className="form-control" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required />
          </div>
          <div className="form-row">
            <div className="form-group">
              <label>ISBN</label>
              <input className="form-control" value={form.isbn} onChange={(e) => setForm({ ...form, isbn: e.target.value })} />
            </div>
            <div className="form-group">
              <label>Shelf Location</label>
              <input className="form-control" value={form.shelf_location} onChange={(e) => setForm({ ...form, shelf_location: e.target.value })} />
            </div>
          </div>
          <div className="form-row">
            <div className="form-group">
              <label>Author *</label>
              <select className="form-control" value={form.author_id} onChange={(e) => setForm({ ...form, author_id: e.target.value })} required>
                <option value="">Select Author</option>
                {authors.map((a) => <option key={a.id} value={a.id}>{a.author_name}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label>Category *</label>
              <select className="form-control" value={form.category_id} onChange={(e) => setForm({ ...form, category_id: e.target.value })} required>
                <option value="">Select Category</option>
                {categories.map((c) => <option key={c.id} value={c.id}>{c.category_name}</option>)}
              </select>
            </div>
          </div>
          <div className="form-row">
            <div className="form-group">
              <label>Total Copies *</label>
              <input type="number" min="0" className="form-control" value={form.total_copies} onChange={(e) => setForm({ ...form, total_copies: e.target.value })} required />
            </div>
            <div className="form-group">
              <label>Available Copies *</label>
              <input type="number" min="0" className="form-control" value={form.available_copies} onChange={(e) => setForm({ ...form, available_copies: e.target.value })} required />
            </div>
          </div>
          <div className="form-group">
            <label>Description</label>
            <textarea className="form-control" rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </div>
          <div className="form-group">
            <label>Cover Image (optional)</label>
            <input type="file" accept="image/*" className="form-control" onChange={(e) => setCoverFile(e.target.files[0])} />
          </div>
          <button type="submit" className="btn btn-primary">{editing ? 'Update Book' : 'Add Book'}</button>
        </form>
      </Modal>
    </div>
  );
}
