import { useState, useEffect } from 'react';
import { createUserWithEmailAndPassword } from 'firebase/auth';
import {
  collection,
  query,
  where,
  getDocs,
  doc,
  setDoc,
  serverTimestamp,
} from 'firebase/firestore';
import { auth, db } from '../firebase';
import { X, UserPlus } from 'lucide-react';

const ROLES = [
  { value: 'modeling', label: 'Modeling / PTS' },
  { value: 'di', label: 'DI' },
  { value: 'qc', label: 'QC' },
  { value: 'lider', label: 'Líder' },
];

export default function AdminCreateUser({ onClose, onCreated }) {
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    role: 'modeling',
    leader: '',
  });
  const [leaders, setLeaders] = useState([]);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState(null);

  // Cargar líderes
  useEffect(() => {
    const q = query(collection(db, 'users'), where('role', '==', 'lider'));
    getDocs(q).then((snap) => {
      const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      list.sort((a, b) => (a.name || '').localeCompare(b.name || ''));
      setLeaders(list);
    });
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    setMsg(null);
    if (form.password.length < 6) {
      setMsg({ type: 'error', text: 'La contraseña debe tener al menos 6 caracteres.' });
      return;
    }
    setSaving(true);
    try {
      const cred = await createUserWithEmailAndPassword(auth, form.email, form.password);
      const uid = cred.user.uid;

      await setDoc(doc(db, 'users', uid), {
        name: form.name.trim(),
        email: form.email.toLowerCase().trim(),
        role: form.role,
        leader: form.role === 'lider' ? null : form.leader || null,
        mustChangePassword: true,
        disabled: false,
        createdAt: serverTimestamp(),
        preferences: { theme: 'light', color: 'blue' },
      });

      alert(`Usuario ${form.email} creado. Debe cambiar contraseña al entrar.`);
      onCreated?.();
    } catch (err) {
      let m = 'Error: ' + err.message;
      if (err.code === 'auth/email-already-in-use') m = 'Ese email ya existe.';
      setMsg({ type: 'error', text: m });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div style={styles.overlay} onClick={onClose}>
      <div style={styles.modal} onClick={(e) => e.stopPropagation()}>
        <div style={styles.header}>
          <h3 style={styles.title}>Crear usuario</h3>
          <button onClick={onClose} style={styles.closeBtn}>
            <X size={18} />
          </button>
        </div>
        <form onSubmit={handleCreate}>
          <div style={styles.body}>
            <label style={styles.field}>
              <span style={styles.label}>Nombre completo</span>
              <input
                type="text"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                style={styles.input}
                required
              />
            </label>
            <label style={styles.field}>
              <span style={styles.label}>Email</span>
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                style={styles.input}
                required
              />
            </label>
            <label style={styles.field}>
              <span style={styles.label}>Contraseña temporal</span>
              <input
                type="text"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                style={styles.input}
                required
                minLength={6}
                placeholder="Mín. 6 caracteres"
              />
            </label>
            <label style={styles.field}>
              <span style={styles.label}>Rol</span>
              <select
                value={form.role}
                onChange={(e) => setForm({ ...form, role: e.target.value })}
                style={styles.input}
              >
                {ROLES.map((r) => (
                  <option key={r.value} value={r.value}>
                    {r.label}
                  </option>
                ))}
              </select>
            </label>
            {form.role !== 'lider' && (
              <label style={styles.field}>
                <span style={styles.label}>Líder</span>
                <select
                  value={form.leader}
                  onChange={(e) => setForm({ ...form, leader: e.target.value })}
                  style={styles.input}
                >
                  <option value="">Sin líder</option>
                  {leaders.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.name}
                    </option>
                  ))}
                </select>
              </label>
            )}
            {msg && (
              <p
                style={{
                  ...styles.msg,
                  color: 'var(--danger-text)',
                  background: 'var(--danger-bg)',
                  borderColor: 'var(--danger-border)',
                }}
              >
                {msg.text}
              </p>
            )}
          </div>
          <div style={styles.footer}>
            <button type="button" onClick={onClose} style={styles.secondaryBtn}>
              Cancelar
            </button>
            <button type="submit" disabled={saving} style={styles.primaryBtn}>
              <UserPlus size={14} /> {saving ? 'Creando...' : 'Crear usuario'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

const styles = {
  overlay: {
    position: 'fixed',
    inset: 0,
    background: 'rgba(0,20,40,0.5)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1000,
    padding: '20px',
  },
  modal: {
    background: 'var(--bg-card)',
    border: '1px solid var(--border)',
    borderRadius: '16px',
    boxShadow: 'var(--shadow)',
    width: '100%',
    maxWidth: '520px',
    maxHeight: '90vh',
    overflowY: 'auto',
  },
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '18px 20px',
    borderBottom: '1px solid var(--border-soft)',
  },
  title: { margin: 0, fontSize: '1.05rem', color: 'var(--text-h)' },
  closeBtn: {
    background: 'transparent',
    border: 'none',
    cursor: 'pointer',
    color: 'var(--text-soft)',
    padding: '4px',
  },
  body: { padding: '20px', display: 'flex', flexDirection: 'column', gap: '14px' },
  field: { display: 'flex', flexDirection: 'column', gap: '6px' },
  label: { fontSize: '0.82rem', color: 'var(--text-soft)', fontWeight: 500 },
  input: {
    padding: '10px 12px',
    border: '1px solid var(--border)',
    borderRadius: '8px',
    background: 'var(--bg-soft)',
    color: 'var(--text-h)',
    fontSize: '0.9rem',
    outline: 'none',
  },
  msg: {
    padding: '8px 12px',
    borderRadius: '8px',
    border: '1px solid',
    fontSize: '0.82rem',
    textAlign: 'center',
    margin: 0,
  },
  footer: {
    display: 'flex',
    gap: '8px',
    justifyContent: 'flex-end',
    padding: '16px 20px',
    borderTop: '1px solid var(--border-soft)',
  },
  primaryBtn: {
    padding: '8px 16px',
    background: 'var(--primary)',
    color: '#fff',
    border: 'none',
    borderRadius: '8px',
    fontSize: '0.82rem',
    fontWeight: 600,
    cursor: 'pointer',
    display: 'inline-flex',
    alignItems: 'center',
    gap: '6px',
  },
  secondaryBtn: {
    padding: '8px 16px',
    background: 'var(--bg-soft)',
    color: 'var(--text)',
    border: '1px solid var(--border)',
    borderRadius: '8px',
    fontSize: '0.82rem',
    fontWeight: 600,
    cursor: 'pointer',
  },
};