'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { makeT } from '../lib/i18n';
import { TIME_SLOTS, slotState, todayIso, toIso, rpcErrorKey } from '../lib/utils';
import SlotGrid from './SlotGrid';

// Müştərinin gördüyü yeganə səhifə: giriş tələb etmir, başqalarının ad/telefonunu görmür.
export default function BookingPage({ clinicId, lang, setLang }) {
  const t = makeT(lang);
  const [clinic, setClinic] = useState(null);
  const [specialists, setSpecialists] = useState([]);
  const [services, setServices] = useState([]);
  const [busy, setBusy] = useState([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  const [date, setDate] = useState(todayIso());
  const [serviceId, setServiceId] = useState('');
  const [specId, setSpecId] = useState('');
  const [time, setTime] = useState('');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [done, setDone] = useState(null);

  useEffect(() => {
    (async () => {
      setLoading(true);
      const [cRes, spRes, svRes] = await Promise.all([
        supabase.from('clinics').select('id, sector, brand_name, location_az, location_ru, active').eq('id', clinicId).maybeSingle(),
        supabase.from('specialists').select('id, name, role_az, role_ru').eq('clinic_id', clinicId),
        supabase.from('services').select('id, name_az, name_ru, duration_min, price_azn').eq('clinic_id', clinicId)
      ]);
      if (!cRes.data) {
        setNotFound(true);
      } else {
        setClinic(cRes.data);
        const sp = spRes.data || [];
        const sv = [...(svRes.data || [])].sort((a, b) => String(a.name_az).localeCompare(String(b.name_az)));
        setSpecialists(sp);
        setServices(sv);
        setSpecId(sp[0]?.id || '');
        setServiceId(sv[0]?.id || '');
      }
      setLoading(false);
    })();
  }, [clinicId]);

  async function loadBusy(d) {
    const { data } = await supabase.rpc('busy_slots', { p_clinic: clinicId, p_date: d });
    setBusy(data || []);
  }

  useEffect(() => {
    if (clinic) loadBusy(date);
  }, [clinic, date]);

  const durationOf = (id) => Number(services.find((s) => s.id === id)?.duration_min) || 30;
  const slots = useMemo(
    () => TIME_SLOTS.map((s) => ({
      time: s,
      state: slotState({ date, time: s, specId, durationMin: durationOf(serviceId), busy, durationOf })
    })),
    [busy, services, date, specId, serviceId]
  );
  const firstFree = slots.find((s) => s.state === 'free')?.time || '';

  useEffect(() => {
    const cur = slots.find((s) => s.time === time);
    if (!cur || cur.state !== 'free') setTime(firstFree);
  }, [slots]);

  // Bu gün boş vaxt qalmayıbsa – avtomatik sabaha keç
  useEffect(() => {
    if (!loading && clinic && date === todayIso() && !firstFree && specialists.length && services.length) {
      const d = new Date();
      d.setDate(d.getDate() + 1);
      setDate(toIso(d));
    }
  }, [loading, clinic, firstFree, date]);

  async function submit(e) {
    e.preventDefault();
    if (!time || !name.trim() || !phone.trim()) return;
    setSaving(true);
    setError('');
    const { error: err } = await supabase.rpc('book_appointment', {
      p_clinic: clinicId, p_specialist: specId, p_service: serviceId,
      p_date: date, p_time: time, p_name: name.trim(), p_phone: phone.trim()
    });
    setSaving(false);
    if (err) {
      setError(t(rpcErrorKey(err)));
      await loadBusy(date);
      return;
    }
    setDone({ date, time, service: services.find((s) => s.id === serviceId), spec: specialists.find((s) => s.id === specId) });
    setName('');
    setPhone('');
    await loadBusy(date);
  }

  const isDental = clinic?.sector !== 'beauty';
  const accentBg = isDental ? 'bg-teal-600' : 'bg-rose-600';
  const svcName = (s) => (s ? (lang === 'az' ? s.name_az : s.name_ru) : '');

  return (
    <div className="min-h-screen flex flex-col items-center py-0 sm:py-6 px-0 sm:px-4">
      <div className="w-full max-w-[440px] bg-white min-h-[600px] sm:rounded-3xl shadow-xl border border-slate-200 flex flex-col overflow-hidden">
        <header className="px-4 py-3.5 border-b border-slate-100 flex items-start justify-between gap-2">
          <div>
            <h1 className="font-bold text-slate-900 text-lg">{clinic?.brand_name || ''}</h1>
            <p className="text-xs text-slate-500">{lang === 'az' ? clinic?.location_az : (clinic?.location_ru || clinic?.location_az)}</p>
          </div>
          <button onClick={() => setLang(lang === 'az' ? 'ru' : 'az')} className="px-2 py-1 rounded-lg bg-slate-100 text-slate-700 text-xs font-bold">
            {lang === 'az' ? 'RU' : 'AZ'}
          </button>
        </header>

        <main className="flex-1 bg-slate-50/60">
          {loading ? (
            <div className="p-8 text-center text-xs text-slate-400">{t('loading')}</div>
          ) : notFound ? (
            <div className="p-8 text-center text-sm text-slate-500">{t('clinicNotFound')}</div>
          ) : done ? (
            <div className="p-6 text-center space-y-3 mt-6">
              <CheckCircle2 className="w-12 h-12 text-emerald-600 mx-auto" />
              <p className="text-sm font-bold text-slate-900">{t('bookSuccess')}</p>
              <p className="text-xs text-slate-600">
                {done.date} · {done.time}<br />{svcName(done.service)} · {done.spec?.name}
              </p>
              <button onClick={() => setDone(null)} className={`w-full py-3 rounded-xl text-white font-semibold text-xs ${accentBg}`}>
                {t('bookAgain')}
              </button>
            </div>
          ) : (
            <form onSubmit={submit} className="p-4 space-y-3">
              <h2 className="font-bold text-sm text-slate-900">{t('bookTitle')}</h2>
              {error && <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">{error}</div>}
              <select value={serviceId} onChange={(e) => setServiceId(e.target.value)} className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs bg-white">
                {services.map((s) => <option key={s.id} value={s.id}>{svcName(s)} — {s.price_azn} ₼</option>)}
              </select>
              <select value={specId} onChange={(e) => setSpecId(e.target.value)} className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs bg-white">
                {specialists.map((sp) => <option key={sp.id} value={sp.id}>{sp.name}{sp.role_az ? ` – ${lang === 'az' ? sp.role_az : (sp.role_ru || sp.role_az)}` : ''}</option>)}
              </select>
              <input type="date" value={date} min={todayIso()} onChange={(e) => setDate(e.target.value)} className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs bg-white" />
              <SlotGrid slots={slots} value={time} onChange={setTime} accentBg={accentBg} emptyText={t('noFreeSlots')} />
              <input type="text" required maxLength={120} value={name} onChange={(e) => setName(e.target.value)} placeholder={t('clientName')} className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs bg-white" />
              <input type="tel" required maxLength={40} value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+994 50 000 00 00" className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs bg-white" />
              <button type="submit" disabled={!time || saving || !specId || !serviceId} className={`w-full py-3 rounded-xl text-white font-bold text-xs disabled:opacity-40 ${accentBg}`}>{t('bookBtn')}</button>
            </form>
          )}
        </main>
      </div>
    </div>
  );
}
