import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { Lock } from 'lucide-react';

export default function Disabled() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <div style={styles.container}>
      <div style={styles.card}>
        <div style={styles.iconBox}>
          <Lock size={42} color="var(--danger-text)" />
        </div>
        <h1 style={styles.title}>Cuenta deshabilitada</h1>
        <p style={styles.subtitle}>
          Tu cuenta ha sido bloqueada por un administrador. Si crees que esto es un
          error, contacta al área de sistemas.
        </p>
        {user && (
          <button onClick={handleLogout} style={styles.btn}>
            Cerrar sesión
          </button>
        )}
      </div>
    </div>
  );
}

const styles = {
  container: {
    minHeight: '100vh',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    background: 'var(--bg)',
    padding: '20px',
  },
  card: {
    background: 'var(--bg-card)',
    border: '1px solid var(--border)',
    borderRadius: '16px',
    padding: '40px',
    boxShadow: 'var(--shadow)',
    maxWidth: '440px',
    width: '100%',
    textAlign: 'center',
  },
  iconBox: {
    width: '80px',
    height: '80px',
    margin: '0 auto 20px auto',
    borderRadius: '50%',
    background: 'var(--danger-bg)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    margin: '0 0 10px 0',
    color: 'var(--text-h)',
    fontSize: '1.4rem',
  },
  subtitle: {
    color: 'var(--text-soft)',
    fontSize: '0.9rem',
    marginBottom: '24px',
    lineHeight: 1.5,
  },
  btn: {
    padding: '10px 24px',
    background: 'var(--primary)',
    color: '#fff',
    border: 'none',
    borderRadius: '8px',
    fontSize: '0.9rem',
    fontWeight: 600,
    cursor: 'pointer',
  },
};