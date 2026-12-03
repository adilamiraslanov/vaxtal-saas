'use client';

import React, { useEffect, useState } from 'react';
import {
  CalendarDays, MessageCircle, Instagram, BarChart3,
  Plus, ChevronLeft, ChevronRight, CheckCircle2, XCircle, Send, User
} from 'lucide-react';
import { supabase, isSupabaseConfigured } from '../lib/supabase';

const TIME_SLOTS = [
  '09:00', '09:30', '10:00', '10:30', '11:00', '11:30',
  '12:00', '12:30', '13:00', '13:30', '14:00', '14:30',
  '15:00', '15:30', '16:00', '16:30', '17:00'
];

const I18N = {
  az: {
    panel: 'Panel',
    clientLink: 'Müştəri Linki',
    navCalendar: 'Təqvim',
    navWhatsapp: 'WhatsApp',
    navInstagram: 'Instagram',
    navAnalytics: 'Qiymət & Analitika',
    months: ['Yanvar', 'Fevral', 'Mart', 'Aprel', 'May', 'İyun', 'İyul', 'Avqust', 'Sentyabr', 'Oktyabr', 'Noyabr', 'Dekabr'],
    weekdays: ['Be', 'Ça', 'Ç', 'Ca', 'C', 'Ş', 'B'],
    allSpecialists: 'Hamısı',
    statusConfirmed: 'Təsdiqləndi',
    statusPending: 'Gözləyir',
    statusCompleted: 'Tamamlandı',
    statusCancelled: 'Ləğv edildi',
    newAppointment: 'Yeni Randevu',
    clientName: 'Müştəri / Pasient adı',
    phone: 'Telefon (WhatsApp)',
    service: 'Xidmət',
    specialist: 'Mütəxəssis',
    date: 'Tarix',
    time: 'Saat',
    save: 'Yadda Saxla',
    emptyAppts: 'Bu tarixdə randevu yoxdur.',
    waTitle: 'WhatsApp Avtomatlaşdırma',
    waAutoCancel: 'Təsdiqlənməyən randevunu avtomatik ləğv et',
    waSend: 'WhatsApp Göndər',
    waConfirm: 'Müştəri "Bəli" yazsın',
    waCancelBtn: 'Avto-Ləğv Et',
    igTitle: 'Instagram Chatbot Qaydaları',
    igComment: 'Post/Reels şərhlərinə avto-DM',
    igDmBook: 'DM-dən birbaşa randevu botu',
    priceList: 'Xidmət və Qiymət Siyahısı',
    bookTitle: 'Onlayn Randevu Al',
    bookBtn: 'Randevunu Təsdiqlə',
    bookSuccess: 'Randevunuz Supabase bazasına yazıldı!',
    envWarning: 'Supabase bağlantı açarları (.env) hələ əlavə edilməyib. KURULUM_REHBERI.txt faylına baxın.'
  },
  ru: {
    panel: 'Панель',
    clientLink: 'Ссылка клиента',
    navCalendar: 'Календарь',
    navWhatsapp: 'WhatsApp',
    navInstagram: 'Instagram',
    navAnalytics: 'Прайс и Отчет',
    months: ['Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь', 'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь'],
    weekdays: ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'],
    allSpecialists: 'Все',
    statusConfirmed: 'Подтверждено',
    statusPending: 'Ожидает',
    statusCompleted: 'Завершено',
    statusCancelled: 'Отменено',
    newAppointment: 'Новая запись',
    clientName: 'Имя клиента',
    phone: 'Телефон (WhatsApp)',
    service: 'Услуга',
    specialist: 'Специалист',
    date: 'Дата',
    time: 'Время',
    save: 'Сохранить',
    emptyAppts: 'На эту дату записей нет.',
    waTitle: 'Автоматизация WhatsApp',
    waAutoCancel: 'Авто-отмена неподтвержденных записей',
    waSend: 'Отправить WhatsApp',
    waConfirm: 'Клиент ответит «Да»',
    waCancelBtn: 'Авто-отмена',
    igTitle: 'Правила Instagram Чат-бота',
    igComment: 'Авто-DM на комментарии к Post/Reels',
    igDmBook: 'Прямая запись через DM',
    priceList: 'Прайс-лист услуг',
    bookTitle: 'Онлайн-запись',
    bookBtn: 'Подтвердить запись',
    bookSuccess: 'Запись сохранена в базу Supabase!',
    envWarning: 'Ключи Supabase (.env) ещё не добавлены. Смотрите KURULUM_REHBERI.txt.'
  }
};

function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

export default function HomePage() {
  const [lang, setLang] = useState('az');
  const [clinicId, setClinicId] = useState('dental_1');
  const [role, setRole] = useState('admin');
  const [tab, setTab] = useState('calendar');

  const now = new Date();
  const [viewYear, setViewYear] = useState(now.getFullYear());
  const [viewMonth, setViewMonth] = useState(now.getMonth());
  const [selectedDate, setSelectedDate] = useState(todayIso());
  const [specFilter, setSpecFilter] = useState('all');

  const [clinics, setClinics] = useState([]);
  const [specialists, setSpecialists] = useState([]);
  const [services, setServices] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showNewModal, setShowNewModal] = useState(false);

  const [formName, setFormName] = useState('');
  const [formPhone, setFormPhone] = useState('');
  const [formService, setFormService] = useState('');
  const [formSpec, setFormSpec] = useState('');
  const [formDate, setFormDate] = useState(todayIso());
  const [formTime, setFormTime] = useState('10:00');
  const [bookSuccess, setBookSuccess] = useState(false);

  const t = (k) => (I18N[lang] && I18N[lang][k]) || k;

  async function loadAll() {
    if (!isSupabaseConfigured) {
      setLoading(false);
      return;
    }
    setLoading(true);
    const [cRes, spRes, svRes, apRes] = await Promise.all([
      supabase.from('clinics').select('*'),
      supabase.from('specialists').select('*').eq('clinic_id', clinicId),
      supabase.from('services').select('*').eq('clinic_id', clinicId),
      supabase.from('appointments').select('*').eq('clinic_id', clinicId).order('appt_time', { ascending: true })
    ]);
    if (cRes.data) setClinics(cRes.data);
    if (spRes.data) {
      setSpecialists(spRes.data);
      if (spRes.data[0]) setFormSpec(spRes.data[0].id);
    }
    if (svRes.data) {
      setServices(svRes.data);
      if (svRes.data[0]) setFormService(svRes.data[0].id);
    }
    if (apRes.data) setAppointments(apRes.data);
    setLoading(false);
  }

  useEffect(() => {
    loadAll();
  }, [clinicId]);

  const activeClinic = clinics.find((c) => c.id === clinicId);
  const isDental = clinicId === 'dental_1';
  const accentBg = isDental ? 'bg-teal-600' : 'bg-rose-600';
  const accentText = isDental ? 'text-teal-600' : 'text-rose-600';

  async function handleCreateAppt(e) {
    e.preventDefault();
    if (!formName.trim() || !formPhone.trim() || !supabase) return;
    await supabase.from('appointments').insert({
      clinic_id: clinicId,
      specialist_id: formSpec || specialists[0]?.id,
      service_id: formService || services[0]?.id,
      appt_date: role === 'client' ? selectedDate : formDate,
      appt_time: formTime,
      client_name: formName.trim(),
      client_phone: formPhone.trim(),
      status: activeClinic?.wa_instant_confirm ? 'confirmed' : 'pending',
      wa_state: activeClinic?.wa_instant_confirm ? 'sent' : 'none'
    });
    setFormName('');
    setFormPhone('');
    setShowNewModal(false);
    if (role === 'client') setBookSuccess(true);
    await loadAll();
  }

  async function updateAppt(id, patch) {
    if (!supabase) return;
    await supabase.from('appointments').update(patch).eq('id', id);
    await loadAll();
  }

  async function toggleClinicFlag(field) {
    if (!supabase || !activeClinic) return;
    await supabase.from('clinics').update({ [field]: !activeClinic[field] }).eq('id', clinicId);
    await loadAll();
  }

  const firstDay = new Date(viewYear, viewMonth, 1).getDay();
  const offset = (firstDay + 6) % 7;
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
  const dayAppts = appointments
    .filter((a) => a.appt_date === selectedDate)
    .filter((a) => specFilter === 'all' || a.specialist_id === specFilter);

  return (
    <div className="min-h-screen flex flex-col items-center py-0 sm:py-6 px-0 sm:px-4">
      {/* Top Bar */}
      <div className="w-full max-w-[440px] bg-slate-900 text-white px-3.5 py-2.5 sm:rounded-t-3xl flex items-center justify-between gap-2 text-xs">
        <div className="inline-flex bg-slate-800 rounded-lg p-0.5">
          <button onClick={() => { setClinicId('dental_1'); setSpecFilter('all'); }} className={`px-2 py-1 rounded-md ${isDental ? 'bg-teal-600' : 'text-slate-300'}`}>🦷 Diş</button>
          <button onClick={() => { setClinicId('beauty_1'); setSpecFilter('all'); }} className={`px-2 py-1 rounded-md ${!isDental ? 'bg-rose-600' : 'text-slate-300'}`}>✨ Gözəllik</button>
        </div>
        <div className="inline-flex bg-slate-800 rounded-lg p-0.5">
          <button onClick={() => { setRole('admin'); setBookSuccess(false); }} className={`px-2 py-1 rounded-md ${role === 'admin' ? 'bg-white text-slate-900' : 'text-slate-300'}`}>{t('panel')}</button>
          <button onClick={() => { setRole('client'); setBookSuccess(false); }} className={`px-2 py-1 rounded-md ${role === 'client' ? 'bg-white text-slate-900' : 'text-slate-300'}`}>{t('clientLink')}</button>
        </div>
        <button onClick={() => setLang(lang === 'az' ? 'ru' : 'az')} className="px-2 py-1 rounded-lg bg-slate-800 text-amber-300 font-bold">
          {lang.toUpperCase()}
        </button>
      </div>

      {/* Mobile Shell */}
      <div className="w-full max-w-[440px] bg-white min-h-[740px] sm:rounded-b-3xl shadow-xl border border-slate-200 flex flex-col relative overflow-hidden">
        <header className="px-4 py-3.5 border-b border-slate-100">
          <h1 className="font-bold text-slate-900 text-lg">{activeClinic?.brand_name || 'VaxtAl.az'}</h1>
          <p className="text-xs text-slate-500">
            {lang === 'az' ? activeClinic?.location_az : activeClinic?.location_ru} · {selectedDate}
          </p>
        </header>

        {!isSupabaseConfigured && (
          <div className="m-4 p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
            {t('envWarning')}
          </div>
        )}

        <main className="flex-1 overflow-y-auto pb-24 bg-slate-50/60">
          {loading ? (
            <div className="p-8 text-center text-xs text-slate-400">Yüklənir...</div>
          ) : role === 'client' ? (
            bookSuccess ? (
              <div className="p-6 text-center space-y-3 mt-6">
                <CheckCircle2 className="w-12 h-12 text-emerald-600 mx-auto" />
                <p className="text-sm font-bold text-slate-900">{t('bookSuccess')}</p>
                <button onClick={() => { setRole('admin'); setBookSuccess(false); }} className={`w-full py-3 rounded-xl text-white font-semibold text-xs ${accentBg}`}>
                  {t('panel')}
                </button>
              </div>
            ) : (
              <form onSubmit={handleCreateAppt} className="p-4 space-y-3">
                <h2 className="font-bold text-sm text-slate-900">{t('bookTitle')}</h2>
                <select value={formService} onChange={(e) => setFormService(e.target.value)} className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs bg-white">
                  {services.map((s) => (
                    <option key={s.id} value={s.id}>
                      {lang === 'az' ? s.name_az : s.name_ru} — {s.price_azn} ₼
                    </option>
                  ))}
                </select>
                <select value={formSpec} onChange={(e) => setFormSpec(e.target.value)} className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs bg-white">
                  {specialists.map((sp) => (
                    <option key={sp.id} value={sp.id}>{sp.name}</option>
                  ))}
                </select>
                <input type="date" value={selectedDate} min={todayIso()} onChange={(e) => setSelectedDate(e.target.value)} className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs bg-white" />
                <div className="grid grid-cols-4 gap-1.5">
                  {TIME_SLOTS.map((slot) => (
                    <button key={slot} type="button" onClick={() => setFormTime(slot)} className={`py-2 rounded-xl text-xs font-semibold border ${formTime === slot ? `${accentBg} text-white border-transparent` : 'bg-white text-slate-700 border-slate-200'}`}>
                      {slot}
                    </button>
                  ))}
                </div>
                <input type="text" required value={formName} onChange={(e) => setFormName(e.target.value)} placeholder={t('clientName')} className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs bg-white" />
                <input type="tel" required value={formPhone} onChange={(e) => setFormPhone(e.target.value)} placeholder="+994 50 000 00 00" className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs bg-white" />
                <button type="submit" className={`w-full py-3 rounded-xl text-white font-bold text-xs ${accentBg}`}>{t('bookBtn')}</button>
              </form>
            )
          ) : tab === 'calendar' ? (
            <div>
              {/* Monthly Grid */}
              <div className="bg-white p-3.5 border-b border-slate-100">
                <div className="flex items-center justify-between mb-2">
                  <button onClick={() => { if (viewMonth === 0) { setViewMonth(11); setViewYear(viewYear - 1); } else setViewMonth(viewMonth - 1); }} className="p-1.5 rounded-lg bg-slate-100"><ChevronLeft className="w-4 h-4" /></button>
                  <span className="text-xs font-bold">{t('months')[viewMonth]} {viewYear}</span>
                  <button onClick={() => { if (viewMonth === 11) { setViewMonth(0); setViewYear(viewYear + 1); } else setViewMonth(viewMonth + 1); }} className="p-1.5 rounded-lg bg-slate-100"><ChevronRight className="w-4 h-4" /></button>
                </div>
                <div className="grid grid-cols-7 gap-1 text-center text-[10px] text-slate-400 mb-1">
                  {t('weekdays').map((w) => <div key={w}>{w}</div>)}
                </div>
                <div className="grid grid-cols-7 gap-1">
                  {Array.from({ length: offset }).map((_, i) => <div key={`e-${i}`} className="h-8" />)}
                  {Array.from({ length: daysInMonth }).map((_, idx) => {
                    const day = idx + 1;
                    const iso = `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
                    const hasAppt = appointments.some((a) => a.appt_date === iso && a.status !== 'cancelled');
                    const isSel = iso === selectedDate;
                    return (
                      <button key={iso} onClick={() => setSelectedDate(iso)} className={`h-8 rounded-lg text-xs flex flex-col items-center justify-center ${isSel ? `${accentBg} text-white font-bold` : 'text-slate-700 hover:bg-slate-100'}`}>
                        <span>{day}</span>
                        {hasAppt && <span className={`w-1 h-1 rounded-full ${isSel ? 'bg-white' : 'bg-emerald-500'}`} />}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Appointments List */}
              <div className="p-3.5 space-y-2.5">
                {dayAppts.length === 0 ? (
                  <div className="text-center text-xs text-slate-400 py-6">{t('emptyAppts')}</div>
                ) : dayAppts.map((a) => {
                  const sv = services.find((s) => s.id === a.service_id);
                  const sp = specialists.find((x) => x.id === a.specialist_id);
                  return (
                    <div key={a.id} className="bg-white rounded-2xl p-3.5 border border-slate-200 shadow-sm">
                      <div className="flex justify-between items-start">
                        <div>
                          <span className={`text-xs font-bold ${accentText}`}>{a.appt_time}</span>
                          <div className="text-sm font-semibold text-slate-900">{a.client_name}</div>
                          <div className="text-xs text-slate-500">{lang === 'az' ? sv?.name_az : sv?.name_ru} · {sv?.price_azn} ₼</div>
                        </div>
                        <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">{a.status}</span>
                      </div>
                      <div className="mt-2 pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
                        <span className="flex items-center gap-1"><User className="w-3 h-3" /> {sp?.name}</span>
                        <div className="flex gap-1.5">
                          <button onClick={() => updateAppt(a.id, { status: 'confirmed' })} className="text-emerald-600 font-semibold">✓</button>
                          <button onClick={() => updateAppt(a.id, { status: 'cancelled' })} className="text-red-500 font-semibold">✕</button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : tab === 'whatsapp' ? (
            <div className="p-4 space-y-3">
              <div className="bg-white rounded-2xl p-4 border border-slate-200">
                <h2 className="font-bold text-sm mb-2">{t('waTitle')}</h2>
                <button onClick={() => toggleClinicFlag('wa_auto_cancel')} className="w-full flex items-center justify-between py-2 text-xs">
                  <span>{t('waAutoCancel')}</span>
                  <span className={`px-2 py-0.5 rounded-full font-bold ${activeClinic?.wa_auto_cancel ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-200 text-slate-600'}`}>
                    {activeClinic?.wa_auto_cancel ? 'ON' : 'OFF'}
                  </span>
                </button>
              </div>
              {appointments.filter((a) => a.status !== 'cancelled').map((a) => (
                <div key={a.id} className="bg-white rounded-2xl p-3.5 border border-slate-200 space-y-2">
                  <div className="flex justify-between text-xs font-semibold">
                    <span>{a.client_name} ({a.appt_date} {a.appt_time})</span>
                    <span>{a.wa_state}</span>
                  </div>
                  <div className="flex gap-2">
                    <button onClick={() => updateAppt(a.id, { wa_state: 'sent' })} className="flex-1 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold flex items-center justify-center gap-1"><Send className="w-3 h-3" /> {t('waSend')}</button>
                    <button onClick={() => updateAppt(a.id, { wa_state: 'replied', status: 'confirmed' })} className="flex-1 py-1.5 rounded-lg bg-slate-100 text-slate-700 text-xs font-semibold">{t('waConfirm')}</button>
                    <button onClick={() => updateAppt(a.id, { status: 'cancelled' })} className="py-1.5 px-2.5 rounded-lg bg-red-50 text-red-600 text-xs font-semibold"><XCircle className="w-3.5 h-3.5" /></button>
                  </div>
                </div>
              ))}
            </div>
          ) : tab === 'instagram' ? (
            <div className="p-4 space-y-3">
              <div className="bg-white rounded-2xl p-4 border border-slate-200 space-y-2">
                <h2 className="font-bold text-sm">{t('igTitle')}</h2>
                <button onClick={() => toggleClinicFlag('ig_auto_comment')} className="w-full flex items-center justify-between py-2 text-xs border-b border-slate-100">
                  <span>{t('igComment')}</span>
                  <span className={`px-2 py-0.5 rounded-full font-bold ${activeClinic?.ig_auto_comment ? 'bg-pink-100 text-pink-700' : 'bg-slate-200'}`}>{activeClinic?.ig_auto_comment ? 'ON' : 'OFF'}</span>
                </button>
                <button onClick={() => toggleClinicFlag('ig_dm_booking')} className="w-full flex items-center justify-between py-2 text-xs">
                  <span>{t('igDmBook')}</span>
                  <span className={`px-2 py-0.5 rounded-full font-bold ${activeClinic?.ig_dm_booking ? 'bg-pink-100 text-pink-700' : 'bg-slate-200'}`}>{activeClinic?.ig_dm_booking ? 'ON' : 'OFF'}</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="p-4">
              <div className="bg-white rounded-2xl p-4 border border-slate-200 space-y-2.5">
                <h2 className="font-bold text-sm">{t('priceList')}</h2>
                {services.map((s) => (
                  <div key={s.id} className="flex justify-between text-xs py-1.5 border-b border-slate-100">
                    <span>{lang === 'az' ? s.name_az : s.name_ru}</span>
                    <span className="font-bold">{s.price_azn} ₼</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </main>

        {role === 'admin' && (
          <>
            <button onClick={() => { setFormDate(selectedDate); setShowNewModal(true); }} className={`absolute bottom-20 right-4 p-3.5 rounded-full text-white shadow-lg ${accentBg}`}>
              <Plus className="w-5 h-5" />
            </button>
            <nav className="bg-white border-t border-slate-200 px-2 py-1.5 grid grid-cols-4 gap-1 sticky bottom-0">
              <button onClick={() => setTab('calendar')} className={`flex flex-col items-center py-1 text-[10px] ${tab === 'calendar' ? accentText : 'text-slate-400'}`}><CalendarDays className="w-4 h-4" />{t('navCalendar')}</button>
              <button onClick={() => setTab('whatsapp')} className={`flex flex-col items-center py-1 text-[10px] ${tab === 'whatsapp' ? accentText : 'text-slate-400'}`}><MessageCircle className="w-4 h-4" />{t('navWhatsapp')}</button>
              <button onClick={() => setTab('instagram')} className={`flex flex-col items-center py-1 text-[10px] ${tab === 'instagram' ? accentText : 'text-slate-400'}`}><Instagram className="w-4 h-4" />{t('navInstagram')}</button>
              <button onClick={() => setTab('analytics')} className={`flex flex-col items-center py-1 text-[10px] ${tab === 'analytics' ? accentText : 'text-slate-400'}`}><BarChart3 className="w-4 h-4" />{t('navAnalytics')}</button>
            </nav>
          </>
        )}

        {showNewModal && (
          <div className="fixed inset-0 bg-slate-900/50 flex items-center justify-center p-4 z-50">
            <form onSubmit={handleCreateAppt} className="bg-white w-full max-w-sm rounded-2xl p-4 space-y-3">
              <div className="flex justify-between items-center">
                <h3 className="font-bold text-sm">{t('newAppointment')}</h3>
                <button type="button" onClick={() => setShowNewModal(false)} className="text-slate-400 text-xs">✕</button>
              </div>
              <input type="text" required value={formName} onChange={(e) => setFormName(e.target.value)} placeholder={t('clientName')} className="w-full px-3 py-2 rounded-xl border text-xs" />
              <input type="tel" required value={formPhone} onChange={(e) => setFormPhone(e.target.value)} placeholder="+994 50 123 45 67" className="w-full px-3 py-2 rounded-xl border text-xs" />
              <div className="grid grid-cols-2 gap-2">
                <input type="date" value={formDate} onChange={(e) => setFormDate(e.target.value)} className="px-3 py-2 rounded-xl border text-xs" />
                <select value={formTime} onChange={(e) => setFormTime(e.target.value)} className="px-3 py-2 rounded-xl border text-xs bg-white">
                  {TIME_SLOTS.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <select value={formService} onChange={(e) => setFormService(e.target.value)} className="w-full px-3 py-2 rounded-xl border text-xs bg-white">
                {services.map((s) => <option key={s.id} value={s.id}>{lang === 'az' ? s.name_az : s.name_ru} ({s.price_azn} ₼)</option>)}
              </select>
              <select value={formSpec} onChange={(e) => setFormSpec(e.target.value)} className="w-full px-3 py-2 rounded-xl border text-xs bg-white">
                {specialists.map((sp) => <option key={sp.id} value={sp.id}>{sp.name}</option>)}
              </select>
              <button type="submit" className={`w-full py-2.5 rounded-xl text-white font-bold text-xs ${accentBg}`}>{t('save')}</button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
