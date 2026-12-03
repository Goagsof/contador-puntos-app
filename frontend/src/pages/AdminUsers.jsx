import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { collection, onSnapshot } from 'firebase/firestore';
import { db } from '../firebase';
import Header from '../components/Header';
import SideMenu from '../components/SideMenu';
import AdminUserEditor from '../components/AdminUserEditor';
import AdminCreateUser from '../components/AdminCreateUser';
import { Search, UserPlus } from 'lucide-react';
import Footer from '../components/Footer';

const ROLE_GROUPS = [
  { key: 'lider', label: 'Líderes' },
  { key: 'modeling', label: 'Modeling / PTS' },
  { key: 'di', label: 'DI' },
  { key: 'qc', label: 'QC' },
  { key: 'admin', label: 'Admins' },
];

export default function AdminUsers() {
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const [users, setUsers] = useState([]);
  const [leaders, setLeaders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState(null);
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    const unsub = onSnapshot(collection(db, 'users'), (snap) => {
      const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      list.sort((a, b) => (a.name || '').localeCompare(b.name || ''));
      setUsers(list);
      setLeaders(list.filter((u) => u.role === 'lider'));
      setLoading(false);
    });
    return () => unsub();
  }, []);

  const filtered = useMemo(() => {
    if (!search.trim()) return users;
    const q = search.toLowerCase();
    return users.filter(
      (u) =>
        (u.name || '').toLowerCase().includes(q) ||
        (u.email || '').toLowerCase().includes(q)
    );
  }, [users, search]);

  const groups = useMemo(() => {
    return ROLE_GROUPS.map((g) => ({
      ...g,
      users: filtered.filter((u) => u.role === g.key),
    }));
  }, [filtered]);

  return (
    <div style={styles.page}>
      <Header
        title="Usuarios"
        onMenuClick={() => setMenuOpen((v) => !v)}
        isMenuOpen={menuOpen}
      />
      <SideMenu isOpen={menuOpen} onClose={() => setMenuOpen(false)} />

      <main style={styles.main}>
        <div style={styles.toolbar}>
          <div style={styles.searchBox}>
            <Search size={16} style={styles.searchIcon} />
            <input
              type="text"
              placeholder="Buscar por nombre o email..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={styles.searchInput}
            />
          </div>
          <button onClick={() => setCreating(true)} style={styles.createBtn}>
            <UserPlus size={16} /> Crear usuario
          </button>
        </div>

        {loading ? (
          <p style={styles.loading}>Cargando usuarios...</p>
        ) : (
          groups.map((g) => (
            <section key={g.key} style={styles.group}>
              <h2 style={styles.groupTitle}>
                {g.label}{' '}
                <span style={styles.count}>({g.users.length})</span>
              </h2>
              {g.users.length === 0 ? (
                <p style={styles.empty}>Sin usuarios en este rol.</p>
              ) : (
                <div style={styles.grid}>
                  {g.users.map((u) => (
                    <button
                      key={u.id}
                      onClick={() => setEditing(u)}
                      style={{
                        ...styles.card,
                        opacity: u.disabled ? 0.5 : 1,
                      }}
                    >
                      <div style={styles.cardName}>{u.name || 'Sin nombre'}</div>
                      <div style={styles.cardEmail}>{u.email}</div>
                      <div style={styles.cardFooter}>
                        <span style={styles.roleBadge}>{u.role}</span>
                        {u.disabled && <span style={styles.disabledBadge}>Bloqueado</span>}
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </section>
          ))
        )}
      </main>
      <Footer />

      {editing && (
        <AdminUserEditor
          user={editing}
          leaders={leaders}
          onClose={() => setEditing(null)}
          onSaved={() => setEditing(null)}
        />
      )}

      {creating && (
        <AdminCreateUser
          onClose={() => setCreating(false)}
          onCreated={() => setCreating(false)}
        />
      )}
    </div>
  );
}

const styles = {
  page: { minHeight: '100vh', background: 'var(--bg)', color: 'var(--text)' },
  main: { maxWidth: '1400px', margin: '0 auto', padding: '24px 16px 48px' },
  toolbar: {
    display: 'flex',
    gap: '12px',
    marginBottom: '24px',
    flexWrap: 'wrap',
  },
  searchBox: { position: 'relative', flex: 1, minWidth: '240px' },
  searchIcon: {
    position: 'absolute',
    left: '12px',
    top: '50%',
    transform: 'translateY(-50%)',
    color: 'var(--text-muted)',
    pointerEvents: 'none',
  },
  searchInput: {
    width: '100%',
    padding: '10px 12px 10px 38px',
    border: '1px solid var(--border)',
    borderRadius: '10px',
    background: 'var(--bg-card)',
    color: 'var(--text-h)',
    fontSize: '0.9rem',
    outline: 'none',
    boxSizing: 'border-box',
  },
  createBtn: {
    padding: '10px 18px',
    background: 'var(--primary)',
    color: '#fff',
    border: 'none',
    borderRadius: '10px',
    fontSize: '0.88rem',
    fontWeight: 600,
    cursor: 'pointer',
    display: 'inline-flex',
    alignItems: 'center',
    gap: '8px',
  },
  group: { marginBottom: '28px' },
  groupTitle: {
    fontSize: '1.05rem',
    color: 'var(--text-h)',
    marginBottom: '12px',
    paddingBottom: '8px',
    borderBottom: '2px solid var(--border-soft)',
  },
  count: { color: 'var(--text-soft)', fontWeight: 400, fontSize: '0.85rem' },
  empty: { color: 'var(--text-muted)', fontStyle: 'italic', padding: '12px 0' },
  grid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))',
    gap: '12px',
  },
  card: {
    textAlign: 'left',
    padding: '14px',
    background: 'var(--bg-card)',
    border: '1px solid var(--border)',
    borderRadius: '12px',
    cursor: 'pointer',
    transition: 'all 0.15s ease',
    fontFamily: 'inherit',
    color: 'inherit',
  },
  cardName: { fontSize: '0.92rem', fontWeight: 600, color: 'var(--text-h)' },
  cardEmail: {
    fontSize: '0.75rem',
    color: 'var(--text-soft)',
    marginBottom: '8px',
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
  },
  cardFooter: { display: 'flex', gap: '6px', alignItems: 'center' },
  roleBadge: {
    fontSize: '0.68rem',
    fontWeight: 700,
    color: 'var(--primary)',
    background: 'var(--primary-soft)',
    padding: '2px 8px',
    borderRadius: '20px',
    textTransform: 'uppercase',
  },
  disabledBadge: {
    fontSize: '0.68rem',
    fontWeight: 700,
    color: 'var(--danger-text)',
    background: 'var(--danger-bg)',
    padding: '2px 8px',
    borderRadius: '20px',
  },
  loading: { textAlign: 'center', color: 'var(--text-muted)', padding: '40px' },
};