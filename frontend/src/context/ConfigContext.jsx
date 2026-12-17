import { createContext, useContext, useEffect, useState, useRef } from 'react';
import {
  doc,
  onSnapshot,
  setDoc,
  serverTimestamp,
  collection,
  getDocs,
  deleteDoc,
} from 'firebase/firestore';
import { db } from '../firebase';
import { useAuth } from './AuthContext';

const ConfigContext = createContext();

const DEFAULT_CONFIG = {
  periodStart: '2026-11-23',
  periodEnd: '2026-12-05',
  goal: 80,
  qualityThreshold: 83,
  maintenance: false,
  maintenanceMessage: '',
};

function nextPeriod(startStr) {
  const start = new Date(startStr + 'T00:00:00');
  const nextStart = new Date(start);
  nextStart.setDate(nextStart.getDate() + 14);
  while (nextStart.getDay() !== 1) {
    nextStart.setDate(nextStart.getDate() + 1);
  }
  const nextEnd = new Date(nextStart);
  nextEnd.setDate(nextEnd.getDate() + 11);
  const fmt = (d) => {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  };
  return { periodStart: fmt(nextStart), periodEnd: fmt(nextEnd) };
}

export function ConfigProvider({ children }) {
  const { profile } = useAuth();
  const [config, setConfig] = useState(DEFAULT_CONFIG);
  const [loading, setLoading] = useState(true);
  const hasAdvanced = useRef(false);

  useEffect(() => {
    const docRef = doc(db, 'config', 'general');
    const unsub = onSnapshot(
      docRef,
      (snap) => {
        if (snap.exists()) {
          setConfig({ ...DEFAULT_CONFIG, ...snap.data() });
        } else {
          setConfig(DEFAULT_CONFIG);
        }
        setLoading(false);
      },
      (err) => {
        console.error('Error cargando config:', err);
        setLoading(false);
      }
    );
    return () => unsub();
  }, []);

  // Avance automático de período (solo admin)
  useEffect(() => {
    if (loading) return;
    if (hasAdvanced.current) return;
    if (!profile) return;
    if (profile.role !== 'admin') return;

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const end = new Date(config.periodEnd + 'T23:59:59');

    if (today > end) {
      hasAdvanced.current = true;
      (async () => {
        try {
          const { periodStart: newStart, periodEnd: newEnd } = nextPeriod(
            config.periodStart
          );

          // Borrar casos del período anterior
          const casesSnap = await getDocs(collection(db, 'cases'));
          const oldCases = casesSnap.docs.filter((d) => {
            const ts = d.data().timestamp?.toDate?.();
            if (!ts) return false;
            const key = ts.toISOString().slice(0, 10);
            return key >= config.periodStart && key <= config.periodEnd;
          });
          for (const c of oldCases) {
            await deleteDoc(doc(db, 'cases', c.id));
          }

          // Borrar downtime del período anterior
          const usersSnap = await getDocs(collection(db, 'users'));
          for (const u of usersSnap.docs) {
            const daysSnap = await getDocs(
              collection(db, 'downtime', u.id, 'days')
            );
            for (const d of daysSnap.docs) {
              const key = d.data().date || d.id;
              if (key >= config.periodStart && key <= config.periodEnd) {
                await deleteDoc(doc(db, 'downtime', u.id, 'days', d.id));
              }
            }
          }

          await setDoc(
            doc(db, 'config', 'general'),
            {
              periodStart: newStart,
              periodEnd: newEnd,
              updatedAt: serverTimestamp(),
            },
            { merge: true }
          );

          console.log(
            `Período avanzado: ${newStart} → ${newEnd}. Datos del período anterior borrados.`
          );
        } catch (err) {
          console.error('Error al avanzar período:', err);
          hasAdvanced.current = false;
        }
      })();
    }
  }, [config.periodStart, config.periodEnd, loading, profile]);

  const updateConfig = async (partial) => {
    await setDoc(
      doc(db, 'config', 'general'),
      { ...partial, updatedAt: serverTimestamp() },
      { merge: true }
    );
  };

  // Avanzar período manualmente (para el botón del admin)
  const advancePeriodManually = async () => {
    const { periodStart: newStart, periodEnd: newEnd } = nextPeriod(
      config.periodStart
    );

    // Borrar casos del período anterior
    const casesSnap = await getDocs(collection(db, 'cases'));
    const oldCases = casesSnap.docs.filter((d) => {
      const ts = d.data().timestamp?.toDate?.();
      if (!ts) return false;
      const key = ts.toISOString().slice(0, 10);
      return key >= config.periodStart && key <= config.periodEnd;
    });
    for (const c of oldCases) {
      await deleteDoc(doc(db, 'cases', c.id));
    }

    // Borrar downtime del período anterior
    const usersSnap = await getDocs(collection(db, 'users'));
    for (const u of usersSnap.docs) {
      const daysSnap = await getDocs(
        collection(db, 'downtime', u.id, 'days')
      );
      for (const d of daysSnap.docs) {
        const key = d.data().date || d.id;
        if (key >= config.periodStart && key <= config.periodEnd) {
          await deleteDoc(doc(db, 'downtime', u.id, 'days', d.id));
        }
      }
    }

    await setDoc(
      doc(db, 'config', 'general'),
      {
        periodStart: newStart,
        periodEnd: newEnd,
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );

    return { newStart, newEnd };
  };

  return (
    <ConfigContext.Provider
      value={{ config, loading, updateConfig, advancePeriodManually }}
    >
      {children}
    </ConfigContext.Provider>
  );
}

export function useConfig() {
  return useContext(ConfigContext);
}