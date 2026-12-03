import { useState } from 'react';
import {
  doc,
  updateDoc,
  deleteDoc,
  collection,
  query,
  where,
  getDocs,
} from 'firebase/firestore';
import { sendPasswordResetEmail } from 'firebase/auth';
import { auth, db } from '../firebase';
import { X, Save, KeyRound, Trash2 } from 'lucide-react';

const ROLES = [
  { value: 'modeling', label: 'Modeling / PTS' },
  { value: 'di', label: 'DI' },
  { value: 'qc', label: 'QC' },
  { value: 'lider', label: 'Líder' },
  { value: 'admin', label: 'Admin' },
];

export default function AdminUserEditor({ user, leaders, onClose, onSaved }) {
  const [form, setForm] = useState({
    name: user.name || '',
    role: user.role || 'modeling',
    leader: user.leader || '',
    disabled: user.disabled === true,
  });
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState(null);

  const isLider = form.role === 'lider';
  const isAdmin = form.role === 'admin';

  const handleSave = async () => {
    setSaving(true);
    setMsg(null);
    try {
      const update = {
        name: form.name.trim(),
        role: form.role,
        leader: isLider || isAdmin ? null : form.leader || null,
        disabled: form.disabled,
      };
      await updateDoc(doc(db, 'users', user.id), update);
      setMsg({ type: 'ok', text: 'Usuario actualizado.' });
      setTimeout(() => onSaved?.(), 800);
    } catch (err) {
      setMsg({ type: 'error', text: 'Error: ' + err.message });
    } finally {
      setSaving(false);
    }
  };

  const handleResetPassword = async () => {
    const ok = confirm(
      `¿Enviar email de reset de contraseña a ${user.email}?\n\n` +
        `El usuario recibirá un correo con un link para crear una nueva contraseña. ` +
        `Tú NO puedes ver ni cambiar su contraseña directamente (eso es por seguridad de Firebase Auth).`
    );
    if (!ok) return;
    try {
      await sendPasswordResetEmail(auth, user.email);
      alert(`Email enviado a ${user.email}. Revisa la bandeja de entrada (y spam).`);
    } catch (err) {
      alert('Error al enviar email: ' + err.message);
    }
  };

  const handleDelete = async () => {
    const typed = prompt(
      `¿Eliminar a ${user.name} (${user.email})?\n\n` +
        `Esto borra su perfil de Firestore, sus casos y su tiempo muerto. ` +
        `El usuario de Firebase Auth se debe eliminar manualmente en la consola.\n\n` +
        `Escribe ELIMINAR para confirmar:`
    );
    if (typed !== 'ELIMINAR') {
      if (typed !== null) alert('Cancelado (no escribiste ELIMINAR).');
      return;
    }
    try {
      const casesQ = query(collection(db, 'cases'), where('userId', '==', user.id));
      const casesSnap = await getDocs(casesQ);
      for (const c of casesSnap.docs) {
        await deleteDoc(doc(db, 'cases', c.id));
      }
      const dtQ = collection(db, 'downtime', user.id, 'days');
      const dtSnap = await getDocs(dtQ);
      for (const d of dtSnap.docs) {
        await deleteDoc(doc(db, 'downtime', user.id, 'days', d.id));
      }
      await deleteDoc(doc(db, 'users', user.id));
      alert(
        'Usuario y sus datos eliminados. Recuerda borrar el usuario de Firebase Auth en la consola.'
      );
      onSaved?.();
    } catch (err) {
      alert('Error al eliminar: ' + err.message);
    }
  };

  return (
    <div style={styles.overlay} onClick={onClose}>
      <div style={styles.modal} onClick={(e) => e.stopPropagation()}>
        <div style={styles.header}>
          <h3 style={styles.title}>Editar usuario</h3>
          <button onClick={onClose} style={styles.closeBtn}>
            <X size={18} />
          </button>
        </div>

        <div style={styles.body}>
          <p style={styles.email}>{user.email}</p>

          <label style={styles.field}>
            <span style={styles.label}>Nombre</span>
            <input
              type="text"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              style={styles.input}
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

          {!isLider && !isAdmin && (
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

          <label style={styles.checkField}>
            <input
              type="checkbox"
              checked={form.disabled}
              onChange={(e) => setForm({ ...form, disabled: e.target.checked })}
            />
            <span>Bloquear acceso (cuenta deshabilitada)</span>
          </label>

          {msg && (
            <p
              style={{
                ...styles.msg,
                color: msg.type === 'ok' ? 'var(--success)' : 'var(--danger-text)',
                background: msg.type === 'ok' ? 'var(--success-bg)' : 'var(--danger-bg)',
                borderColor:
                  msg.type === 'ok' ? 'var(--success-border)' : 'var(--danger-border)',
              }}
            >
              {msg.text}
            </p>
          )}

          {/* Acciones secundarias (reset / eliminar) */}
          <div style={styles.secondaryActions}>
            <button
              onClick={handleResetPassword}
              style={styles.secondaryBtn}
              title="Envía un email al usuario para que él mismo cree una nueva contraseña"
            >
              <KeyRound size={14} /> Enviar reset por email
            </button>
            <button onClick={handleDelete} style={styles.dangerBtn}>
              <Trash2 size={14} /> Eliminar usuario
            </button>
          </div>
        </div>

        {/* Footer con Cancelar + Guardar alineados */}
        <div style={styles.footer}>
          <button onClick={onClose} style={styles.cancelBtn}>
            Cancelar
          </button>
          <button onClick={handleSave} disabled={saving} style={styles.primaryBtn}>
            <Save size={14} /> {saving ? 'Guardando...' : 'Guardar cambios'}
          </button>
        </div>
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
    display: 'flex',
    flexDirection: 'column',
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
  body: {
    padding: '20px',
    display: 'flex',
    flexDirection: 'column',
    gap: '14px',
  },
  email: { margin: 0, fontSize: '0.82rem', color: 'var(--text-soft)', wordBreak: 'break-all' },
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
  checkField: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    fontSize: '0.85rem',
    color: 'var(--text)',
    cursor: 'pointer',
  },
  msg: {
    padding: '8px 12px',
    borderRadius: '8px',
    border: '1px solid',
    fontSize: '0.82rem',
    textAlign: 'center',
    margin: 0,
  },
  secondaryActions: {
    display: 'flex',
    gap: '8px',
    flexWrap: 'wrap',
    paddingTop: '10px',
    borderTop: '1px solid var(--border-soft)',
    marginTop: '6px',
  },
  secondaryBtn: {
    padding: '8px 14px',
    background: 'var(--bg-soft)',
    color: 'var(--text)',
    border: '1px solid var(--border)',
    borderRadius: '8px',
    fontSize: '0.82rem',
    fontWeight: 600,
    cursor: 'pointer',
    display: 'inline-flex',
    alignItems: 'center',
    gap: '6px',
  },
  dangerBtn: {
    padding: '8px 14px',
    background: 'var(--danger-bg)',
    color: 'var(--danger-text)',
    border: '1px solid var(--danger-border)',
    borderRadius: '8px',
    fontSize: '0.82rem',
    fontWeight: 600,
    cursor: 'pointer',
    display: 'inline-flex',
    alignItems: 'center',
    gap: '6px',
  },
  footer: {
    display: 'flex',
    gap: '8px',
    justifyContent: 'flex-end',
    padding: '16px 20px',
    borderTop: '1px solid var(--border-soft)',
  },
  cancelBtn: {
    padding: '8px 16px',
    background: 'var(--bg-soft)',
    color: 'var(--text)',
    border: '1px solid var(--border)',
    borderRadius: '8px',
    fontSize: '0.82rem',
    fontWeight: 600,
    cursor: 'pointer',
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
};