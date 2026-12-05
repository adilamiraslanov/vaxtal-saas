export const TIME_SLOTS = [
  '09:00', '09:30', '10:00', '10:30', '11:00', '11:30',
  '12:00', '12:30', '13:00', '13:30', '14:00', '14:30',
  '15:00', '15:30', '16:00', '16:30', '17:00'
];

export const STATUS_STYLE = {
  confirmed: { key: 'statusConfirmed', cls: 'bg-emerald-100 text-emerald-700' },
  pending: { key: 'statusPending', cls: 'bg-amber-100 text-amber-700' },
  completed: { key: 'statusCompleted', cls: 'bg-sky-100 text-sky-700' },
  cancelled: { key: 'statusCancelled', cls: 'bg-red-100 text-red-600' }
};

export const PLACEHOLDERS = ['{ad}', '{tarix}', '{saat}', '{xidmet}', '{qiymet}', '{usta}', '{klinika}', '{unvan}', '{qiymetler}'];

// Yerli tarix (UTC deyil) – gecə saatlarında səhv gün göstərməsin
export function toIso(d) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
export function todayIso() {
  return toIso(new Date());
}
export function toMin(hhmm) {
  const [h, m] = String(hhmm).split(':').map(Number);
  return h * 60 + (m || 0);
}
export function phoneKey(phone) {
  return String(phone || '').replace(/\D/g, '');
}

// Yüklənmə rəngi: sarıdan (az) qırmızıya (çox)
export function densityStyle(ratio) {
  if (ratio <= 0) return null;
  const r = Math.min(ratio, 1);
  const hue = Math.round(55 - 55 * r);
  const light = Math.round(84 - 30 * r);
  return { backgroundColor: `hsl(${hue}, 95%, ${light}%)`, color: r > 0.6 ? '#fff' : '#1e293b' };
}

// Bir saatın vəziyyəti: 'free' | 'taken' | 'past'
// busy: [{ appt_time, service_id, specialist_id, id?, status? }]
export function slotState({ date, time, specId, durationMin, busy, durationOf, excludeId }) {
  const start = toMin(time);
  const end = start + durationMin;
  if (date < todayIso()) return 'past';
  if (date === todayIso()) {
    const n = new Date();
    if (start <= n.getHours() * 60 + n.getMinutes()) return 'past';
  }
  const clash = busy.some((a) => {
    if (excludeId && a.id === excludeId) return false;
    if (a.status === 'cancelled' || a.specialist_id !== specId) return false;
    const aStart = toMin(a.appt_time);
    return start < aStart + durationOf(a.service_id) && aStart < end;
  });
  return clash ? 'taken' : 'free';
}

// Supabase xəta kodlarını mesaja çevir
export function rpcErrorKey(error) {
  const m = String(error?.message || '');
  if (m.includes('slot_taken')) return 'slotJustTaken';
  if (m.includes('clinic_not_found')) return 'clinicNotFound';
  return 'errGeneric';
}

export function bookingUrl(clinicId) {
  if (typeof window === 'undefined') return '';
  return `${window.location.origin}/?c=${encodeURIComponent(clinicId)}&book=1`;
}
