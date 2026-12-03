import { useState } from 'react';
import { X } from 'lucide-react';

const APP_VERSION = '1.0.0';
const AUTHOR = 'Gabriel Hernández Miranda';
const YEAR = new Date().getFullYear();

export default function Footer() {
  const [modal, setModal] = useState(null); // 'privacy' | 'contact' | null

  return (
    <>
      <footer style={styles.footer}>
        <div style={styles.container}>
          <span style={styles.copy}>
            © {YEAR} {AUTHOR}
          </span>
          <span style={styles.divider}>·</span>
          <span style={styles.version}>v{APP_VERSION}</span>
          <span style={styles.divider}>·</span>
          <button onClick={() => setModal('privacy')} style={styles.link}>
            Política de privacidad
          </button>
          <span style={styles.divider}>·</span>
          <button onClick={() => setModal('contact')} style={styles.link}>
            Contacto
          </button>
        </div>
      </footer>

      {modal && (
        <div style={styles.overlay} onClick={() => setModal(null)}>
          <div style={styles.modal} onClick={(e) => e.stopPropagation()}>
            <div style={styles.modalHeader}>
              <h3 style={styles.modalTitle}>
                {modal === 'privacy' ? 'Política de privacidad' : 'Contacto'}
              </h3>
              <button onClick={() => setModal(null)} style={styles.closeBtn}>
                <X size={18} />
              </button>
            </div>
            <div style={styles.modalBody}>
              {modal === 'privacy' ? (
                <>
                  <p style={styles.text}>
                    Esta aplicación es de uso interno. Los datos registrados (casos,
                    tiempo muerto, perfiles de usuario) se almacenan en Firebase
                    (Google Cloud) y solo son accesibles por los usuarios autorizados
                    de la empresa.
                  </p>
                  <p style={styles.text}>
                    No se comparten datos con terceros. Para solicitar la eliminación
                    de tus datos, contacta al administrador del sistema.
                  </p>
                </>
              ) : (
                <>
                  <p style={styles.text}>
                    Para soporte técnico o consultas sobre la aplicación, contacta a:
                  </p>
                  <p style={styles.contact}>
                    <strong>{AUTHOR}</strong>
                    <br />
                    Desarrollador de la aplicación
                  </p>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}

const styles = {
  footer: {
    marginTop: 'auto',
    borderTop: '1px solid var(--border)',
    background: 'var(--bg-card)',
    padding: '16px 20px',
  },
  container: {
    maxWidth: '1400px',
    margin: '0 auto',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexWrap: 'wrap',
    gap: '8px',
    fontSize: '0.78rem',
    color: 'var(--text-soft)',
  },
  copy: { fontWeight: 500 },
  version: { color: 'var(--text-muted)' },
  divider: { color: 'var(--text-muted)' },
  link: {
    background: 'transparent',
    border: 'none',
    color: 'var(--primary)',
    cursor: 'pointer',
    fontSize: '0.78rem',
    fontWeight: 500,
    padding: 0,
    textDecoration: 'underline',
    textUnderlineOffset: '2px',
  },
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
    maxHeight: '80vh',
    overflowY: 'auto',
  },
  modalHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '16px 20px',
    borderBottom: '1px solid var(--border-soft)',
  },
  modalTitle: { margin: 0, fontSize: '1rem', color: 'var(--text-h)' },
  closeBtn: {
    background: 'transparent',
    border: 'none',
    cursor: 'pointer',
    color: 'var(--text-soft)',
    padding: '4px',
  },
  modalBody: {
    padding: '20px',
    display: 'flex',
    flexDirection: 'column',
    gap: '12px',
  },
  text: {
    margin: 0,
    fontSize: '0.88rem',
    color: 'var(--text)',
    lineHeight: 1.6,
  },
  contact: {
    margin: 0,
    fontSize: '0.9rem',
    color: 'var(--text-h)',
    lineHeight: 1.6,
  },
};