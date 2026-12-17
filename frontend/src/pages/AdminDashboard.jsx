import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useConfig } from '../context/ConfigContext';
import { useAuth } from '../context/AuthContext';
import Header from '../components/Header';
import SideMenu from '../components/SideMenu';
import { Save, AlertTriangle, Power, Trash2, FastForward } from 'lucide-react';
import { getDocs, collection, deleteDoc, doc } from 'firebase/firestore';
import { db } from '../firebase';

export default function AdminDashboard() {
  const { config, updateConfig, advancePeriodManually } = useConfig();
  const { logout } = useAuth();
  const navigate = useNavigate();

  const [menuOpen, setMenuOpen] = useState(false);
  const [form, setForm] = useState({
    periodStart: config.periodStart,
    periodEnd: config.periodEnd,
    goal: config.goal,
    qualityThreshold: config.qualityThreshold,
    maintenanceMessage: config.maintenanceMessage,
  });
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState(null);
  const [advancing, setAdvancing] = useState(false);

  const handleSaveConfig = async () => {
    setSaving(true);
    setMsg(null);
    try {
      await updateConfig(form);
      setMsg({ type: 'ok', text: 'Configuración guardada correctamente.' });
    } catch (err) {
      setMsg({ type: 'error', text: 'Error al guardar: ' + err.message });
    } finally {
      setSaving(false);
    }
  };

  const handleToggleMaintenance = async () => {
    const next = !config.maintenance;
    if (next && !confirm('¿Activar modo mantenimiento? Los usuarios no-admin no podrán entrar.')) return;
    await updateConfig({ maintenance: next });
  };

  const handleAdvancePeriod = async () => {
    const ok = confirm(
      '⚠️ ¿Avanzar al siguiente período?\n\n' +
      'Esto BORRARÁ todos los casos y el downtime del período actual.\n\n' +
      '¿Continuar?'
    );
    if (!ok) return;

    setAdvancing(true);
    try {
      const { newStart, newEnd } = await advancePeriodManually();
      setForm({ ...form, periodStart: newStart, periodEnd: newEnd });
      setMsg({
        type: 'ok',
        text: `Período avanzado: ${newStart} → ${newEnd}. Datos del período anterior borrados.`,
      });
    } catch (err) {
      setMsg({ type: 'error', text: 'Error al avanzar: ' + err.message });
    } finally {
      setAdvancing(false);
    }
  };

  const handleDangerReset = async () => {
    const code = prompt(
      '⚠️ ESTO BORRARÁ TODO:\n\n' +
      '• Todos los casos (cases)\n' +
      '• Todo el tiempo muerto (downtime)\n' +
      '• Todos los usuarios EXCEPTO el admin\n\n' +
      'Los usuarios de Firebase Auth se deben borrar manualmente en la consola.\n\n' +
      'Escribe "BORRAR TODO" para confirmar:'
    );
    if (code !== 'BORRAR TODO') {
      if (code !== null) alert('Cancelado (no escribiste "BORRAR TODO").');
      return;
    }

    const confirmed = confirm(
      '¿Estás completamente seguro? Esta acción NO se puede deshacer.'
    );
    if (!confirmed) return;

    try {
      const casesSnap = await getDocs(collection(db, 'cases'));
      let casesCount = 0;
      for (const c of casesSnap.docs) {
        await deleteDoc(doc(db, 'cases', c.id));
        casesCount++;
      }

      const usersSnap = await getDocs(collection(db, 'users'));
      let dtCount = 0;
      let usersCount = 0;
      let adminSkipped = false;

      for (const u of usersSnap.docs) {
        const userData = u.data();

        const dtSnap = await getDocs(collection(db, 'downtime', u.id, 'days'));
        for (const d of dtSnap.docs) {
          await deleteDoc(doc(db, 'downtime', u.id, 'days', d.id));
          dtCount++;
        }

        if (userData.role === 'admin') {
          adminSkipped = true;
        } else {
          await deleteDoc(doc(db, 'users', u.id));
          usersCount++;
        }
      }

      alert(
        `✅ Borrado completado:\n\n` +
        `• ${casesCount} casos eliminados\n` +
        `• ${dtCount} registros de downtime eliminados\n` +
        `• ${usersCount} usuarios eliminados\n\n` +
        (adminSkipped ? '• El usuario admin se mantuvo.\n\n' : '') +
        `⚠️ RECUERDA: borrar los usuarios de Firebase Auth manualmente en la consola (Authentication → Users).`
      );
    } catch (err) {
      alert('Error al borrar: ' + err.message);
    }
  };

  return (
    <div style={styles.page}>
      <Header
        title="Panel de Administrador"
        onMenuClick={() => setMenuOpen((v) => !v)}
        isMenuOpen={menuOpen}
      />
      <SideMenu isOpen={menuOpen} onClose={() => setMenuOpen(false)} />

      <main style={styles.main}>
        {/* Configuración del período */}
        <section className="card" style={styles.card}>
          <h2 style={styles.sectionTitle}>Configuración del período</h2>
          <div style={styles.grid2}>
            <label style={styles.field}>
              <span style={styles.fieldLabel}>Inicio del período</span>
              <input
                type="date"
                value={form.periodStart}
                onChange={(e) => setForm({ ...form, periodStart: e.target.value })}
                style={styles.input}
              />
            </label>
            <label style={styles.field}>
              <span style={styles.fieldLabel}>Fin del período</span>
              <input
                type="date"
                value={form.periodEnd}
                onChange={(e) => setForm({ ...form, periodEnd: e.target.value })}
                style={styles.input}
              />
            </label>
            <label style={styles.field}>
              <span style={styles.fieldLabel}>Meta de puntos</span>
              <input
                type="number"
                min="0"
                value={form.goal}
                onChange={(e) => setForm({ ...form, goal: Number(e.target.value) })}
                style={styles.input}
              />
            </label>
            <label style={styles.field}>
              <span style={styles.fieldLabel}>Calidad mínima (%)</span>
              <input
                type="number"
                min="0"
                max="100"
                value={form.qualityThreshold}
                onChange={(e) =>
                  setForm({ ...form, qualityThreshold: Number(e.target.value) })
                }
                style={styles.input}
              />
            </label>
          </div>
          <div style={styles.btnRow}>
            <button
              onClick={handleSaveConfig}
              disabled={saving}
              style={styles.primaryBtn}
            >
              <Save size={16} /> {saving ? 'Guardando...' : 'Guardar cambios'}
            </button>
            <button
              onClick={handleAdvancePeriod}
              disabled={advancing}
              style={styles.advanceBtn}
            >
              <FastForward size={16} /> {advancing ? 'Avanzando...' : 'Avanzar período'}
            </button>
          </div>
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
        </section>

        {/* Kill switch */}
        <section className="card" style={styles.card}>
          <h2 style={styles.sectionTitle}>Modo mantenimiento</h2>
          <p style={styles.hint}>
            Cuando está activo, los usuarios no-admin verán una pantalla de mantenimiento
            y no podrán entrar.
          </p>
          <label style={styles.field}>
            <span style={styles.fieldLabel}>Mensaje a mostrar</span>
            <input
              type="text"
              value={form.maintenanceMessage}
              onChange={(e) =>
                setForm({ ...form, maintenanceMessage: e.target.value })
              }
              placeholder="Ej. App en mantenimiento, volvemos a las 3pm"
              style={styles.input}
            />
          </label>
          <button
            onClick={handleToggleMaintenance}
            style={{
              ...styles.dangerBtn,
              background: config.maintenance ? 'var(--success)' : 'var(--danger-text)',
              borderColor: config.maintenance ? 'var(--success)' : 'var(--danger-text)',
            }}
          >
            <Power size={16} />{' '}
            {config.maintenance ? 'Desactivar mantenimiento' : 'Activar mantenimiento'}
          </button>
          <p style={styles.statusText}>
            Estado actual:{' '}
            <strong style={{ color: config.maintenance ? 'var(--danger-text)' : 'var(--success)' }}>
              {config.maintenance ? 'EN MANTENIMIENTO' : 'ACTIVO'}
            </strong>
          </p>
        </section>

        {/* Zona de peligro */}
        <section className="card" style={{ ...styles.card, borderColor: 'var(--danger-border)' }}>
          <h2 style={{ ...styles.sectionTitle, color: 'var(--danger-text)' }}>
            <AlertTriangle size={18} /> Zona de peligro
          </h2>
          <p style={styles.hint}>
            Estas acciones son irreversibles. Úsalas solo si sabes lo que haces.
          </p>
          <button onClick={handleDangerReset} style={styles.dangerBtn}>
            <Trash2 size={16} /> Borrar todos los datos
          </button>
        </section>
      </main>
    </div>
  );
}

const styles = {
  page: { minHeight: '100vh', background: 'var(--bg)', color: 'var(--text)' },
  main: {
    maxWidth: '1200px',
    margin: '0 auto',
    padding: '24px 16px 48px',
    display: 'flex',
    flexDirection: 'column',
    gap: '20px',
  },
  card: {
    border: '1px solid var(--border)',
    borderRadius: '16px',
    padding: '20px',
    boxShadow: 'var(--shadow)',
  },
  sectionTitle: {
    margin: '0 0 14px 0',
    fontSize: '1rem',
    fontWeight: 600,
    color: 'var(--text-h)',
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
  },
  grid2: {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr',
    gap: '14px',
    marginBottom: '16px',
  },
  field: { display: 'flex', flexDirection: 'column', gap: '6px' },
  fieldLabel: { fontSize: '0.82rem', color: 'var(--text-soft)', fontWeight: 500 },
  input: {
    padding: '10px 12px',
    border: '1px solid var(--border)',
    borderRadius: '8px',
    background: 'var(--bg-soft)',
    color: 'var(--text-h)',
    fontSize: '0.9rem',
    outline: 'none',
  },
  btnRow: {
    display: 'flex',
    gap: '10px',
    flexWrap: 'wrap',
  },
  primaryBtn: {
    padding: '10px 20px',
    background: 'var(--primary)',
    color: '#fff',
    border: 'none',
    borderRadius: '8px',
    fontSize: '0.88rem',
    fontWeight: 600,
    cursor: 'pointer',
    display: 'inline-flex',
    alignItems: 'center',
    gap: '8px',
  },
  advanceBtn: {
    padding: '10px 20px',
    background: 'var(--bg-soft)',
    color: 'var(--text)',
    border: '1px solid var(--border)',
    borderRadius: '8px',
    fontSize: '0.88rem',
    fontWeight: 600,
    cursor: 'pointer',
    display: 'inline-flex',
    alignItems: 'center',
    gap: '8px',
  },
  dangerBtn: {
    padding: '10px 20px',
    background: 'var(--danger-bg)',
    color: 'var(--danger-text)',
    border: '1px solid var(--danger-border)',
    borderRadius: '8px',
    fontSize: '0.88rem',
    fontWeight: 600,
    cursor: 'pointer',
    display: 'inline-flex',
    alignItems: 'center',
    gap: '8px',
    marginTop: '8px',
  },
  msg: {
    marginTop: '12px',
    padding: '8px 12px',
    borderRadius: '8px',
    border: '1px solid',
    fontSize: '0.82rem',
    textAlign: 'center',
  },
  hint: {
    fontSize: '0.82rem',
    color: 'var(--text-soft)',
    margin: '0 0 12px 0',
  },
  statusText: {
    marginTop: '12px',
    fontSize: '0.82rem',
    color: 'var(--text-soft)',
  },
};