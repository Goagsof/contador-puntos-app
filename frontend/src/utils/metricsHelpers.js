// ============================================================
// PERÍODO DINÁMICO
// El período se calcula automáticamente basado en la fecha actual.
// Cada período dura 2 semanas (lunes a sábado = 12 días).
// El período "actual" es el que contiene la fecha de hoy.
// ============================================================

export const PERIOD_GOAL_FALLBACK = 80;

// Calcula el período actual (2 semanas: lunes a sábado) basado en hoy
export function getCurrentPeriod() {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  // Día de la semana: 0=dom, 1=lun, ..., 6=sáb
  const dayOfWeek = today.getDay();

  // Encontrar el lunes de esta semana (o el lunes anterior si hoy es domingo)
  const monday = new Date(today);
  if (dayOfWeek === 0) {
    // Domingo → el lunes de esta semana fue hace 6 días
    monday.setDate(monday.getDate() - 6);
  } else {
    // Lunes a sábado → el lunes de esta semana es hoy - (dayOfWeek - 1)
    monday.setDate(monday.getDate() - (dayOfWeek - 1));
  }

  // El período empieza el lunes y dura 2 semanas (12 días: lunes a sábado)
  const periodStart = new Date(monday);
  const periodEnd = new Date(monday);
  periodEnd.setDate(periodEnd.getDate() + 11); // 12 días (lunes a sábado)

  const fmt = (d) => {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  };

  return {
    periodStart: fmt(periodStart),
    periodEnd: fmt(periodEnd),
  };
}

// Se mantienen para no romper imports existentes, pero la app debe usar getCurrentPeriod() o useConfig().
export const PERIOD_START = getCurrentPeriod().periodStart;
export const PERIOD_END = getCurrentPeriod().periodEnd;
export const PERIOD_GOAL = PERIOD_GOAL_FALLBACK;
export const COLORS = {
  unbonded: '#ADD9BD',
  therapeutic: '#D98E04',
  diagnostics: '#F2D544',
  retainer: '#6B87BF',
  cts: '#9CA3AF',          // gris para todos los CT's
  downtime: '#8B5CF6',     // violeta
  extra: '#EF4444',        // rojo
  production: '#22C55E',   // verde
  productionBad: '#EF4444',// rojo
};

// Clasifica un caso en una categoría visual
export function classifyCase(c) {
  const d = (c.description || '').toLowerCase();

  if (d.startsWith("ct's") || d.startsWith('cts')) return 'cts';
  if (d.includes('diag')) return 'diagnostics';
  if (d.includes('unbonded')) return 'unbonded';
  if (d.includes('therapeutic')) return 'therapeutic';
  if (d.includes('retainer')) return 'retainer';
  return 'other';
}

// ¿Es extra? (sábado siempre, o después de 15:40 en turno A)
export function isExtra(date) {
  const day = date.getDay(); // 0=dom, 6=sáb
  if (day === 6) return true;
  if (day === 0) return false;
  const hours = date.getHours() + date.getMinutes() / 60;
  return hours > 15.666; // después de 15:40
}

// Devuelve el rango de días del período (incluye sábados y domingos)
export function getPeriodDays(startDate, endDate) {
  const days = [];
  const start = new Date(startDate + 'T00:00:00');
  const end = new Date(endDate + 'T23:59:59');
  for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
    days.push(new Date(d));
  }
  return days;
}

// Formatea fecha a YYYY-MM-DD
export function dateKey(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

// Etiqueta corta para el eje X ("Lun 23")
const DAY_NAMES = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
export function dayLabel(d) {
  return `${DAY_NAMES[d.getDay()]} ${d.getDate()}`;
}

// Agrupa los casos por día YYYY-MM-DD
export function groupCasesByDay(cases) {
  const map = {};
  cases.forEach((c) => {
    const ts = c.timestamp?.toDate?.();
    if (!ts) return;
    const key = dateKey(ts);
    if (!map[key]) map[key] = [];
    map[key].push(c);
  });
  return map;
}

// Calcula el total de puntos de un caso (excluye rework nuevo, que resta)
export function casePoints(c) {
  if (c.isRework && c.reworkType === 'nuevo') return 0;
  return c.points || 0;
}