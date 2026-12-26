import { useEffect, useState } from 'react';
import { FiPlus, FiEdit2, FiTrash2 } from 'react-icons/fi';
import api from '../../services/api';
import { useToast } from '../../context/ToastContext';
import Modal from '../../components/Modal';

export default function Authors() {
  const [authors, setAuthors] = useState([]);
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ author_name: '', biography: '' });
  const { addToast } = useToast();

  const fetchAuthors = async () => {
    const res = await api.get(`/authors?search=${encodeURIComponent(search)}`);
    setAuthors(res.data.authors);
  };

  useEffect(() => {
    fetchAuthors();
  }, [search]);

  const openModal = (author = null) => {
    setEditing(author);
    setForm(author ? { author_name: author.author_name, biography: author.biography || '' } : { author_name: '', biography: '' });
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editing) {
        await api.put(`/authors/${editing.id}`, form);
        addToast('Author updated.', 'success');
      } else {
        await api.post('/authors', form);
        addToast('Author added.', 'success');
      }
      setModalOpen(false);
      fetchAuthors();
    } catch (err) {
      addToast(err.response?.data?.message || 'Operation failed.', 'error');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this author?')) return;
    try {
      await api.delete(`/authors/${id}`);
      addToast('Author deleted.', 'success');
      fetchAuthors();
    } catch (err) {
      addToast(err.response?.data?.message || 'Cannot delete author.', 'error');
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Authors</h1>
          <p>Manage book authors and biographies.</p>
        </div>
        <button className="btn btn-primary" onClick={() => openModal()}><FiPlus /> Add Author</button>
      </div>

      <div className="card" style={{ marginBottom: 20 }}>
        <input
          className="form-control"
          placeholder="Search authors..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          style={{ maxWidth: 320 }}
        />
      </div>

      <div className="card table-wrapper">
        <table>
          <thead>
            <tr><th>ID</th><th>Author Name</th><th>Biography</th><th>Books</th><th>Actions</th></tr>
          </thead>
          <tbody>
            {authors.map((a) => (
              <tr key={a.id}>
                <td>#{a.id}</td>
                <td style={{ fontWeight: 600 }}>{a.author_name}</td>
                <td>{a.biography || '-'}</td>
                <td><span className="badge badge-info">{a.book_count}</span></td>
                <td style={{ display: 'flex', gap: 8 }}>
                  <button className="btn btn-secondary btn-sm" onClick={() => openModal(a)}><FiEdit2 /></button>
                  <button className="btn btn-danger btn-sm" onClick={() => handleDelete(a.id)}><FiTrash2 /></button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Author' : 'Add Author'}>
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Author Name *</label>
            <input className="form-control" value={form.author_name} onChange={(e) => setForm({ ...form, author_name: e.target.value })} required />
          </div>
          <div className="form-group">
            <label>Biography</label>
            <textarea className="form-control" rows={3} value={form.biography} onChange={(e) => setForm({ ...form, biography: e.target.value })} />
          </div>
          <button type="submit" className="btn btn-primary">{editing ? 'Update' : 'Create'}</button>
        </form>
      </Modal>
    </div>
  );
}
