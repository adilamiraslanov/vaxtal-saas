'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  CalendarDays, MessageCircle, Instagram, BarChart3, Users, FileText, Building2,
  Plus, ChevronLeft, ChevronRight, CheckCircle2, XCircle, Send, User, LogOut, Link2,
  RotateCcw, Trash2, Check, Search, Copy, ChevronDown, ChevronUp, ExternalLink, Clock, Play
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { makeT } from '../lib/i18n';
import {
  TIME_SLOTS, STATUS_STYLE, PLACEHOLDERS, todayIso, toMin, phoneKey, densityStyle,
  slotState, rpcErrorKey, bookingUrl
} from '../lib/utils';
import SlotGrid from './SlotGrid';

export default function Dashboard({ profile, email, lang, setLang, onSignOut }) {
  const t = makeT(lang);
  const isMaster = profile.role === 'master';

  const [clinicId, setClinicId] = useState(isMaster ? '' : profile.clinic_id);
  const [tab, setTab] = useState('calendar');

  const now = new Date();
  const [viewYear, setViewYear] = useState(now.getFullYear());
  const [viewMonth, setViewMonth] = useState(now.getMonth());
  const [selectedDate, setSelectedDate] = useState(todayIso());
  const [specFilter, setSpecFilter] = useState('all');

  const [clinics, setClinics] = useState([]);
  const [profiles, setProfiles] = useState([]);
  const [specialists, setSpecialists] = useState([]);
  const [services, setServices] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [templates, setTemplates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showNewModal, setShowNewModal] = useState(false);
  const [notice, setNotice] = useState('');
  const [flash, setFlash] = useState('');

  const [formName, setFormName] = useState('');
  const [formPhone, setFormPhone] = useState('');
  const [formService, setFormService] = useState('');
  const [formSpec, setFormSpec] = useState('');
  const [formDate, setFormDate] = useState(todayIso());
  const [formTime, setFormTime] = useState('');

  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [waTemplateId, setWaTemplateId] = useState('');
  const [tplChannel, setTplChannel] = useState('whatsapp');
  const [tplDrafts, setTplDrafts] = useState({});
  const [svcDrafts, setSvcDrafts] = useState({});
  const [teamDrafts, setTeamDrafts] = useState({});
  const [savedFlag, setSavedFlag] = useState('');
  const [copiedId, setCopiedId] = useState('');
  const [clientQuery, setClientQuery] = useState('');
  const [openClient, setOpenClient] = useState('');
  const [waMessages, setWaMessages] = useState([]);

  // ---------- Yükləmə ----------
  async function loadClinics() {
    let q = supabase.from('clinics').select('*').order('created_at', { ascending: true });
    if (!isMaster) q = q.eq('id', profile.clinic_id);
    const { data } = await q;
    setClinics(data || []);
    if (isMaster) {
      const { data: pr } = await supabase.from('profiles').select('id, email, role, clinic_id');
      setProfiles(pr || []);
      setClinicId((cur) => cur || (data || []).find((c) => c.active)?.id || data?.[0]?.id || '');
    }
  }

  async function loadClinicData() {
    if (!clinicId) {
      setLoading(false);
      return;
    }
    setLoading(true);
    const [spRes, svRes, apRes, tpRes, wmRes] = await Promise.all([
      supabase.from('specialists').select('*').eq('clinic_id', clinicId),
      supabase.from('services').select('*').eq('clinic_id', clinicId),
      supabase.from('appointments').select('*').eq('clinic_id', clinicId).order('appt_time', { ascending: true }),
      supabase.from('reply_templates').select('*').eq('clinic_id', clinicId).order('sort', { ascending: true }),
      supabase.from('wa_messages').select('*').eq('clinic_id', clinicId).order('created_at', { ascending: false }).limit(50)
    ]);
    const sp = [...(spRes.data || [])].sort((a, b) => String(a.name).localeCompare(String(b.name)));
    const sv = [...(svRes.data || [])].sort((a, b) => String(a.name_az).localeCompare(String(b.name_az)));
    setSpecialists(sp);
    setServices(sv);
    setFormSpec((cur) => (sp.some((s) => s.id === cur) ? cur : sp[0]?.id || ''));
    setFormService((cur) => (sv.some((s) => s.id === cur) ? cur : sv[0]?.id || ''));
    setAppointments(apRes.data || []);
    setTemplates(tpRes.data || []);
    setWaMessages(wmRes?.data || []);
    setLoading(false);
  }

  const loadAll = async () => {
    await loadClinicData();
  };

  useEffect(() => { loadClinics(); }, []);
  useEffect(() => {
    setTplDrafts({});
    setSvcDrafts({});
    setTeamDrafts({});
    setSpecFilter('all');
    loadClinicData();
  }, [clinicId]);

  useEffect(() => {
    if (!notice) return undefined;
    const id = setTimeout(() => setNotice(''), 4000);
    return () => clearTimeout(id);
  }, [notice]);

  useEffect(() => {
    if (!flash) return undefined;
    const id = setTimeout(() => setFlash(''), 2000);
    return () => clearTimeout(id);
  }, [flash]);

  const activeClinic = clinics.find((c) => c.id === clinicId);
  const isDental = activeClinic?.sector !== 'beauty';
  const accentBg = isDental ? 'bg-teal-600' : 'bg-rose-600';
  const accentText = isDental ? 'text-teal-600' : 'text-rose-600';
  const accentRing = isDental ? 'ring-teal-600' : 'ring-rose-600';
  const svcName = (s) => (s ? (lang === 'az' ? s.name_az : s.name_ru) : '');
  const svcById = (id) => services.find((s) => s.id === id);
  const durationOf = (serviceId) => Number(svcById(serviceId)?.duration_min) || 30;

  // ---------- Saatlar ----------
  const slotStates = useMemo(
    () => TIME_SLOTS.map((s) => ({
      time: s,
      state: slotState({ date: formDate, time: s, specId: formSpec, durationMin: durationOf(formService), busy: appointments, durationOf })
    })),
    [appointments, services, formDate, formSpec, formService]
  );
  const firstFree = slotStates.find((s) => s.state === 'free')?.time || '';
  useEffect(() => {
    const cur = slotStates.find((s) => s.time === formTime);
    if (!cur || cur.state !== 'free') setFormTime(firstFree);
  }, [slotStates]);

  async function handleCreateAppt(e) {
    e.preventDefault();
    if (!formName.trim() || !formPhone.trim() || !formTime) return;
    const { error } = await supabase.rpc('book_appointment', {
      p_clinic: clinicId, p_specialist: formSpec, p_service: formService,
      p_date: formDate, p_time: formTime, p_name: formName.trim(), p_phone: formPhone.trim()
    });
    if (error) {
      setNotice(t(rpcErrorKey(error)));
      await loadAll();
      return;
    }
    setFormName('');
    setFormPhone('');
    setShowNewModal(false);
    await loadAll();
  }

  async function updateAppt(id, patch) {
    await supabase.from('appointments').update(patch).eq('id', id);
    await loadAll();
  }

  async function restoreAppt(a) {
    const st = slotState({
      date: a.appt_date, time: a.appt_time, specId: a.specialist_id, durationMin: durationOf(a.service_id),
      busy: appointments, durationOf, excludeId: a.id
    });
    if (st === 'taken') {
      setNotice(t('slotTaken'));
      return;
    }
    await updateAppt(a.id, { status: 'confirmed' });
  }

  async function deleteAppt(id) {
    await supabase.from('appointments').delete().eq('id', id);
    setConfirmDeleteId(null);
    await loadAll();
  }

  async function toggleClinicFlag(field) {
    if (!activeClinic) return;
    await supabase.from('clinics').update({ [field]: !activeClinic[field] }).eq('id', clinicId);
    await loadClinics();
  }

  // ---------- WhatsApp xatırlatma ----------
  async function simulateReply(id, answer) {
    const { error } = await supabase.rpc('simulate_client_reply', { p_appt: id, p_answer: answer });
    if (error) setNotice(error.message);
    await loadAll();
  }

  async function runRemindersNow() {
    const { data, error } = await supabase.rpc('run_reminders_now');
    setNotice(error ? error.message : `${t('waRunDone')}: ${data ?? 0}`);
    await loadAll();
  }

  // ---------- Master: klinikalar ----------
  async function setClinicActive(id, active) {
    const { error } = await supabase.from('clinics').update({ active }).eq('id', id);
    if (error) setNotice(error.message);
    await loadClinics();
  }

  async function copyText(id, text) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(''), 1500);
    } catch {
      /* brauzer icazə vermədi */
    }
  }

  // ---------- Şablonlar ----------
  const priceLines = services.map((s) => `• ${svcName(s)} – ${s.price_azn} ₼`).join('\n');

  function fillTemplate(body, appt) {
    const sv = appt ? svcById(appt.service_id) : services[0];
    const sp = appt ? specialists.find((x) => x.id === appt.specialist_id) : specialists[0];
    const values = {
      '{ad}': appt ? appt.client_name : 'Aynur Məmmədova',
      '{tarix}': appt ? appt.appt_date : todayIso(),
      '{saat}': appt ? appt.appt_time : '10:00',
      '{xidmet}': svcName(sv),
      '{qiymet}': sv ? String(sv.price_azn) : '',
      '{usta}': sp ? sp.name : '',
      '{klinika}': activeClinic?.brand_name || '',
      '{unvan}': (lang === 'az' ? activeClinic?.location_az : activeClinic?.location_ru) || '',
      '{qiymetler}': priceLines
    };
    return String(body || '').replace(/\{[a-z]+\}/g, (m) => (m in values ? values[m] : m));
  }

  const waTemplates = templates.filter((x) => x.channel === 'whatsapp');
  const igTemplates = templates.filter((x) => x.channel === 'instagram');
  const activeWaTemplate = waTemplates.find((x) => x.id === waTemplateId) || waTemplates[0];

  function sendWhatsapp(a) {
    const text = activeWaTemplate ? fillTemplate(activeWaTemplate.body, a) : '';
    window.open(`https://wa.me/${phoneKey(a.client_phone)}?text=${encodeURIComponent(text)}`, '_blank', 'noopener');
    updateAppt(a.id, { wa_state: 'sent' });
  }

  function flashSaved(key) {
    setSavedFlag(key);
    setTimeout(() => setSavedFlag(''), 1500);
  }

  const draftValue = (drafts, row, field) => (drafts[row.id] && field in drafts[row.id] ? drafts[row.id][field] : row[field]);
  const setDraft = (setter) => (id, field, value) => setter((d) => ({ ...d, [id]: { ...(d[id] || {}), [field]: value } }));
  const dropDraft = (setter, id) => setter((d) => { const n = { ...d }; delete n[id]; return n; });

  const setTplField = setDraft(setTplDrafts);
  const setSvcField = setDraft(setSvcDrafts);
  const setTeamField = setDraft(setTeamDrafts);

  async function saveRow(table, row, drafts, setter, transform) {
    const draft = drafts[row.id];
    if (!draft) return;
    const { error } = await supabase.from(table).update(transform ? transform(draft) : draft).eq('id', row.id);
    if (error) {
      setNotice(error.message);
      return;
    }
    dropDraft(setter, row.id);
    flashSaved(row.id);
    await loadAll();
  }

  async function insertRow(table, values) {
    const { error } = await supabase.from(table).insert({ clinic_id: clinicId, ...values });
    if (error) setNotice(error.message);
    await loadAll();
  }

  async function deleteRow(table, id) {
    const { error } = await supabase.from(table).delete().eq('id', id);
    if (error) setNotice(error.message.includes('foreign key') ? t('errGeneric') : error.message);
    setConfirmDeleteId(null);
    await loadAll();
  }

  const svcTransform = (draft) => {
    const patch = { ...draft };
    if ('price_azn' in patch) patch.price_azn = Number(patch.price_azn) || 0;
    if ('duration_min' in patch) patch.duration_min = Math.max(5, parseInt(patch.duration_min, 10) || 30);
    return patch;
  };

  // ---------- Müştərilər ----------
  const clients = useMemo(() => {
    const today = todayIso();
    const map = new Map();
    for (const a of appointments) {
      const key = phoneKey(a.client_phone) || a.client_name.trim().toLowerCase();
      if (!map.has(key)) {
        map.set(key, { key, name: a.client_name, phone: a.client_phone, visits: 0, spent: 0, upcoming: 0, cancelled: 0, last: '', history: [] });
      }
      const c = map.get(key);
      c.history.push(a);
      if (a.status === 'cancelled') {
        c.cancelled += 1;
      } else if (a.appt_date <= today) {
        c.visits += 1;
        c.spent += Number(svcById(a.service_id)?.price_azn) || 0;
        if (a.appt_date > c.last) { c.last = a.appt_date; c.name = a.client_name; }
      } else {
        c.upcoming += 1;
      }
    }
    return [...map.values()]
      .map((c) => ({ ...c, history: c.history.sort((x, y) => (x.appt_date + x.appt_time < y.appt_date + y.appt_time ? 1 : -1)) }))
      .sort((x, y) => y.spent - x.spent || y.visits - x.visits);
  }, [appointments, services]);

  const filteredClients = clients.filter((c) => {
    const q = clientQuery.trim().toLowerCase();
    if (!q) return true;
    return c.name.toLowerCase().includes(q) || phoneKey(c.phone).includes(phoneKey(q) || '###');
  });

  function onNameInput(value) {
    setFormName(value);
    const match = clients.find((c) => c.name.toLowerCase() === value.trim().toLowerCase());
    if (match && !formPhone) setFormPhone(match.phone);
  }

  // ---------- Təqvim ----------
  const firstDay = new Date(viewYear, viewMonth, 1).getDay();
  const offset = (firstDay + 6) % 7;
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
  const capacity = TIME_SLOTS.length * (specFilter === 'all' ? Math.max(1, specialists.length) : 1);
  const dayLoad = useMemo(() => {
    const m = {};
    for (const a of appointments) {
      if (a.status === 'cancelled') continue;
      if (specFilter !== 'all' && a.specialist_id !== specFilter) continue;
      m[a.appt_date] = (m[a.appt_date] || 0) + Math.max(1, Math.ceil(durationOf(a.service_id) / 30));
    }
    return m;
  }, [appointments, services, specFilter]);

  const dayAppts = appointments
    .filter((a) => a.appt_date === selectedDate)
    .filter((a) => specFilter === 'all' || a.specialist_id === specFilter)
    .sort((x, y) => (x.status === 'cancelled') - (y.status === 'cancelled') || toMin(x.appt_time) - toMin(y.appt_time));

  // ---------- Analitika ----------
  const monthPrefix = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  const monthAppts = appointments.filter((a) => a.appt_date.startsWith(monthPrefix));
  const monthActive = monthAppts.filter((a) => a.status !== 'cancelled');
  const monthRevenue = monthActive.reduce((sum, a) => sum + (Number(svcById(a.service_id)?.price_azn) || 0), 0);
  const cancelRate = monthAppts.length ? Math.round(((monthAppts.length - monthActive.length) / monthAppts.length) * 100) : 0;

  const StatusBadge = ({ status }) => {
    const st = STATUS_STYLE[status] || STATUS_STYLE.pending;
    return <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${st.cls}`}>{t(st.key)}</span>;
  };

  const REMINDER_STYLE = {
    asked: 'bg-amber-100 text-amber-700',
    warned: 'bg-orange-100 text-orange-700',
    confirmed: 'bg-emerald-100 text-emerald-700',
    declined: 'bg-red-100 text-red-700',
    expired: 'bg-red-100 text-red-700',
    resched_asked: 'bg-violet-100 text-violet-700',
    resched_yes: 'bg-sky-100 text-sky-700',
    resched_no: 'bg-slate-200 text-slate-600'
  };
  const isAwaiting = (a) => (['asked', 'warned'].includes(a.reminder_state) && a.status !== 'cancelled') || a.reminder_state === 'resched_asked';
  const ReminderBadge = ({ state }) => (
    REMINDER_STYLE[state]
      ? <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${REMINDER_STYLE[state]}`}>💬 {t('rem_' + state)}</span>
      : null
  );

  const DeleteButton = ({ id, onConfirm }) => (
    confirmDeleteId === id ? (
      <button onClick={onConfirm} className="px-2 py-1.5 rounded-lg bg-red-600 text-white text-[11px] font-semibold">{t('actDeleteSure')}</button>
    ) : (
      <button onClick={() => setConfirmDeleteId(id)} className="p-1.5 rounded-lg bg-red-50 text-red-600"><Trash2 className="w-3.5 h-3.5" /></button>
    )
  );

  const navItems = [
    ['calendar', CalendarDays, 'navCalendar'],
    ['clients', Users, 'navClients'],
    ['whatsapp', MessageCircle, 'navWhatsapp'],
    ['instagram', Instagram, 'navInstagram'],
    ['templates', FileText, 'navTemplates'],
    ['analytics', BarChart3, 'navAnalytics']
  ];

  const pendingCount = clinics.filter((c) => !c.active).length;
  const ownerOf = (cid) => profiles.find((p) => p.clinic_id === cid)?.email || '';
  const link = clinicId ? bookingUrl(clinicId) : '';

  // ---------- Təsdiq gözləyən klinika ----------
  if (!isMaster && clinics.length && activeClinic && !activeClinic.active) {
    return (
      <div className="min-h-screen flex flex-col items-center py-0 sm:py-6 px-0 sm:px-4">
        <div className="w-full max-w-[400px] bg-white sm:rounded-3xl shadow-xl border border-slate-200 p-6 space-y-3 text-center">
          <Clock className="w-10 h-10 text-amber-500 mx-auto" />
          <h1 className="font-bold text-lg">{t('pendingTitle')}</h1>
          <p className="text-sm text-slate-600">{activeClinic.brand_name}</p>
          <p className="text-xs text-slate-500">{t('pendingText')}</p>
          <button onClick={onSignOut} className="w-full py-2.5 rounded-xl bg-slate-100 text-slate-700 text-sm font-semibold">{t('logout')}</button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col items-center py-0 sm:py-6 px-0 sm:px-4">
      {/* Top Bar */}
      <div className="w-full max-w-[440px] bg-slate-900 text-white px-3 py-2.5 sm:rounded-t-3xl flex items-center justify-between gap-2 text-xs">
        {isMaster ? (
          <select value={clinicId} onChange={(e) => { setClinicId(e.target.value); if (tab === 'clinics') setTab('calendar'); }} className="min-w-0 flex-1 bg-slate-800 text-white rounded-lg px-2 py-1.5 text-xs">
            {clinics.map((c) => (
              <option key={c.id} value={c.id}>{c.sector === 'beauty' ? '✨' : '🦷'} {c.brand_name}{c.active ? '' : ' ⏳'}</option>
            ))}
          </select>
        ) : (
          <span className="min-w-0 flex-1 truncate font-semibold">{isDental ? '🦷' : '✨'} {activeClinic?.brand_name}</span>
        )}
        {isMaster && (
          <button onClick={() => setTab('clinics')} title={t('clinicsTab')} className={`relative px-2 py-1.5 rounded-lg ${tab === 'clinics' ? 'bg-white text-slate-900' : 'bg-slate-800'}`}>
            <Building2 className="w-4 h-4" />
            {pendingCount > 0 && <span className="absolute -top-1 -right-1 bg-amber-400 text-slate-900 rounded-full text-[9px] font-bold w-4 h-4 flex items-center justify-center">{pendingCount}</span>}
          </button>
        )}
        <button onClick={() => { copyText('link', link); setFlash(t('linkCopied')); }} title={t('bookingLink')} className="px-2 py-1.5 rounded-lg bg-slate-800"><Link2 className="w-4 h-4" /></button>
        <button onClick={() => setLang(lang === 'az' ? 'ru' : 'az')} className="px-2 py-1.5 rounded-lg bg-slate-800 text-amber-300 font-bold">{lang.toUpperCase()}</button>
        <button onClick={onSignOut} title={t('logout')} className="px-2 py-1.5 rounded-lg bg-slate-800"><LogOut className="w-4 h-4" /></button>
      </div>

      {/* Mobile Shell */}
      <div className="w-full max-w-[440px] bg-white min-h-[740px] sm:rounded-b-3xl shadow-xl border border-slate-200 flex flex-col relative overflow-hidden">
        <header className="px-4 py-3 border-b border-slate-100">
          <h1 className="font-bold text-slate-900 text-lg">{tab === 'clinics' ? t('clinicsTitle') : activeClinic?.brand_name}</h1>
          <p className="text-xs text-slate-500 truncate">
            {tab === 'clinics' ? `${t('master')} · ${email}` : `${(lang === 'az' ? activeClinic?.location_az : activeClinic?.location_ru) || ''} · ${selectedDate}`}
          </p>
        </header>

        {notice && <div className="mx-4 mt-3 p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">{notice}</div>}
        {flash && <div className="mx-4 mt-3 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800">{flash}: <span className="break-all">{link}</span></div>}

        <main className="flex-1 overflow-y-auto pb-24 bg-slate-50/60">
          {tab === 'clinics' && isMaster ? (
            <div className="p-4 space-y-2.5">
              {clinics.map((c) => (
                <div key={c.id} className="bg-white rounded-2xl p-3.5 border border-slate-200 space-y-2">
                  <div className="flex justify-between items-start gap-2">
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-slate-900 truncate">{c.sector === 'beauty' ? '✨' : '🦷'} {c.brand_name}</div>
                      <div className="text-[11px] text-slate-500 truncate">{c.location_az}{ownerOf(c.id) ? ` · ${ownerOf(c.id)}` : ''}</div>
                    </div>
                    <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full shrink-0 ${c.active ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}`}>
                      {c.active ? t('statusActive') : t('statusWaiting')}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1.5 text-[11px]">
                    {c.active ? (
                      <button onClick={() => setClinicActive(c.id, false)} className="px-2 py-1 rounded-lg bg-red-50 text-red-600 font-semibold">{t('suspend')}</button>
                    ) : (
                      <button onClick={() => setClinicActive(c.id, true)} className="flex items-center gap-1 px-2 py-1 rounded-lg bg-emerald-600 text-white font-semibold"><Check className="w-3 h-3" />{t('approve')}</button>
                    )}
                    <button onClick={() => { setClinicId(c.id); setTab('calendar'); }} className="px-2 py-1 rounded-lg bg-slate-100 text-slate-700 font-semibold">{t('openPanel')}</button>
                    <button onClick={() => copyText(c.id, bookingUrl(c.id))} className="flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-100 text-slate-700 font-semibold"><Copy className="w-3 h-3" />{copiedId === c.id ? t('linkCopied') : t('bookingLink')}</button>
                    <a href={bookingUrl(c.id)} target="_blank" rel="noreferrer" className="flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-100 text-slate-700 font-semibold"><ExternalLink className="w-3 h-3" />{t('openLink')}</a>
                  </div>
                </div>
              ))}
            </div>
          ) : loading ? (
            <div className="p-8 text-center text-xs text-slate-400">{t('loading')}</div>
          ) : tab === 'calendar' ? (
            <div>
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
                    const load = dayLoad[iso] || 0;
                    const style = densityStyle(load / capacity);
                    const isSel = iso === selectedDate;
                    const isToday = iso === todayIso();
                    return (
                      <button
                        key={iso}
                        onClick={() => setSelectedDate(iso)}
                        style={style || undefined}
                        title={load ? `${load}/${capacity}` : ''}
                        className={`h-8 rounded-lg text-xs flex items-center justify-center ${style ? '' : 'text-slate-700 hover:bg-slate-100'} ${isSel ? `ring-2 ${accentRing} font-bold` : ''} ${isToday && !isSel ? 'underline' : ''}`}
                      >
                        {day}
                      </button>
                    );
                  })}
                </div>
                <div className="flex items-center gap-2 mt-3 text-[10px] text-slate-500">
                  <span>{t('density')}:</span>
                  <span>{t('densityLow')}</span>
                  <span className="flex-1 h-2 rounded-full" style={{ background: 'linear-gradient(90deg, hsl(55,95%,84%), hsl(28,95%,69%), hsl(0,95%,54%))' }} />
                  <span>{t('densityHigh')}</span>
                </div>
                {specialists.length > 1 && (
                  <div className="flex gap-1.5 mt-3 overflow-x-auto">
                    {[{ id: 'all', name: t('allSpecialists') }, ...specialists].map((sp) => (
                      <button key={sp.id} onClick={() => setSpecFilter(sp.id)} className={`px-2.5 py-1 rounded-full text-[11px] whitespace-nowrap border ${specFilter === sp.id ? `${accentBg} text-white border-transparent` : 'bg-white text-slate-600 border-slate-200'}`}>
                        {sp.name}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="p-3.5 space-y-2.5">
                {!specialists.length && <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900">{t('noSpecialists')}</div>}
                {!services.length && <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900">{t('noServices')}</div>}
                {dayAppts.length === 0 ? (
                  <div className="text-center text-xs text-slate-400 py-6">{t('emptyAppts')}</div>
                ) : dayAppts.map((a) => {
                  const sv = svcById(a.service_id);
                  const sp = specialists.find((x) => x.id === a.specialist_id);
                  const cancelled = a.status === 'cancelled';
                  return (
                    <div key={a.id} className={`bg-white rounded-2xl p-3.5 border border-slate-200 shadow-sm ${cancelled ? 'opacity-60' : ''}`}>
                      <div className="flex justify-between items-start">
                        <div>
                          <span className={`text-xs font-bold ${cancelled ? 'text-slate-400' : accentText}`}>{a.appt_time}</span>
                          <div className={`text-sm font-semibold text-slate-900 ${cancelled ? 'line-through' : ''}`}>{a.client_name}</div>
                          <div className="text-xs text-slate-500">{svcName(sv)} · {sv?.price_azn} ₼ · {a.client_phone}</div>
                        </div>
                        <StatusBadge status={a.status} />
                        <ReminderBadge state={a.reminder_state} />
                      </div>
                      <div className="mt-2 pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500 gap-2">
                        <span className="flex items-center gap-1 truncate"><User className="w-3 h-3 shrink-0" /> {sp?.name}</span>
                        <div className="flex gap-1.5 shrink-0">
                          {cancelled ? (
                            <>
                              <button onClick={() => restoreAppt(a)} className="flex items-center gap-1 px-2 py-1 rounded-lg bg-emerald-50 text-emerald-700 font-semibold"><RotateCcw className="w-3 h-3" />{t('actRestore')}</button>
                              {confirmDeleteId === a.id ? (
                                <button onClick={() => deleteAppt(a.id)} className="px-2 py-1 rounded-lg bg-red-600 text-white font-semibold">{t('actDeleteSure')}</button>
                              ) : (
                                <button onClick={() => setConfirmDeleteId(a.id)} className="flex items-center gap-1 px-2 py-1 rounded-lg bg-red-50 text-red-600 font-semibold"><Trash2 className="w-3 h-3" />{t('actDelete')}</button>
                              )}
                            </>
                          ) : (
                            <>
                              {a.status === 'pending' && (
                                <button onClick={() => updateAppt(a.id, { status: 'confirmed' })} className="flex items-center gap-1 px-2 py-1 rounded-lg bg-emerald-50 text-emerald-700 font-semibold"><Check className="w-3 h-3" />{t('actConfirm')}</button>
                              )}
                              {a.status === 'confirmed' && (
                                <button onClick={() => updateAppt(a.id, { status: 'completed' })} className="flex items-center gap-1 px-2 py-1 rounded-lg bg-sky-50 text-sky-700 font-semibold"><CheckCircle2 className="w-3 h-3" />{t('actComplete')}</button>
                              )}
                              <button onClick={() => updateAppt(a.id, { status: 'cancelled' })} className="flex items-center gap-1 px-2 py-1 rounded-lg bg-red-50 text-red-600 font-semibold"><XCircle className="w-3 h-3" />{t('actCancel')}</button>
                            </>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : tab === 'clients' ? (
            <div className="p-4 space-y-3">
              <div className="grid grid-cols-2 gap-2">
                <div className="bg-white rounded-2xl p-3 border border-slate-200">
                  <div className="text-[10px] text-slate-500">{t('totalClients')}</div>
                  <div className="text-lg font-bold">{clients.length}</div>
                </div>
                <div className="bg-white rounded-2xl p-3 border border-slate-200">
                  <div className="text-[10px] text-slate-500">{t('totalRevenue')}</div>
                  <div className="text-lg font-bold">{clients.reduce((s, c) => s + c.spent, 0)} ₼</div>
                </div>
              </div>
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input value={clientQuery} onChange={(e) => setClientQuery(e.target.value)} placeholder={t('clientsSearch')} className="w-full pl-8 pr-3 py-2.5 rounded-xl border border-slate-200 text-xs bg-white" />
              </div>
              {filteredClients.length === 0 ? (
                <div className="text-center text-xs text-slate-400 py-6">{t('noClients')}</div>
              ) : (
                <div className="bg-white rounded-2xl border border-slate-200 divide-y divide-slate-100">
                  <div className="grid grid-cols-[1fr_auto_auto] gap-3 px-3.5 py-2 text-[10px] font-semibold text-slate-400 uppercase">
                    <span>{t('clientName')}</span><span className="text-right w-10">{t('visits')}</span><span className="text-right w-14">{t('spent')}</span>
                  </div>
                  {filteredClients.map((c) => (
                    <div key={c.key}>
                      <button onClick={() => setOpenClient(openClient === c.key ? '' : c.key)} className="w-full grid grid-cols-[1fr_auto_auto] gap-3 items-center px-3.5 py-2.5 text-left">
                        <span className="min-w-0">
                          <span className="flex items-center gap-1 text-xs font-semibold text-slate-900 truncate">
                            {c.name}
                            {openClient === c.key ? <ChevronUp className="w-3 h-3 text-slate-400" /> : <ChevronDown className="w-3 h-3 text-slate-400" />}
                          </span>
                          <span className="block text-[10px] text-slate-500 truncate">
                            {c.phone}{c.last ? ` · ${t('lastVisit')}: ${c.last}` : ''}{c.upcoming ? ` · ${t('upcoming')}: ${c.upcoming}` : ''}
                          </span>
                        </span>
                        <span className="text-right w-10 text-xs font-bold">{c.visits}</span>
                        <span className="text-right w-14 text-xs font-bold">{c.spent} ₼</span>
                      </button>
                      {openClient === c.key && (
                        <div className="px-3.5 pb-3 space-y-1">
                          {c.history.map((a) => (
                            <div key={a.id} className="flex items-center justify-between text-[11px] bg-slate-50 rounded-lg px-2.5 py-1.5">
                              <span className={a.status === 'cancelled' ? 'line-through text-slate-400' : 'text-slate-700'}>
                                {a.appt_date} {a.appt_time} · {svcName(svcById(a.service_id))}
                              </span>
                              <StatusBadge status={a.status} />
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : tab === 'whatsapp' ? (
            <div className="p-4 space-y-3">
              <div className="bg-white rounded-2xl p-4 border border-slate-200 space-y-2">
                <h2 className="font-bold text-sm">{t('waTitle')}</h2>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-500">{t('waNumber')}</span>
                  <span className="font-semibold">{activeClinic?.whatsapp_phone || '—'}</span>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-500">{t('waConnection')}</span>
                  <span className={`px-2 py-0.5 rounded-full font-bold text-[10px] ${activeClinic?.wa_connection === 'connected' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}`}>
                    {activeClinic?.wa_connection === 'connected' ? t('waConnected') : t('waSimulation')}
                  </span>
                </div>
                {activeClinic?.wa_connection !== 'connected' && <p className="text-[10px] text-slate-500">{t('waSimulationHint')}</p>}
                <button onClick={() => toggleClinicFlag('wa_reminder_24h')} className="w-full flex items-center justify-between py-2 text-xs border-t border-slate-100">
                  <span className="text-left">{t('waReminderToggle')}</span>
                  <span className={`px-2 py-0.5 rounded-full font-bold ${activeClinic?.wa_reminder_24h !== false ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-200 text-slate-600'}`}>
                    {activeClinic?.wa_reminder_24h !== false ? 'ON' : 'OFF'}
                  </span>
                </button>
                <p className="text-[10px] text-slate-500">{t('waFlowHint')}</p>
                {isMaster && (
                  <button onClick={runRemindersNow} className="w-full py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold flex items-center justify-center gap-1"><Play className="w-3 h-3" /> {t('waRunNow')}</button>
                )}
              </div>

              {appointments.filter(isAwaiting).length > 0 && (
                <div className="space-y-2">
                  <h3 className="text-xs font-bold text-slate-600">{t('waAwaiting')}</h3>
                  {appointments.filter(isAwaiting).map((a) => (
                    <div key={a.id} className="bg-white rounded-2xl p-3.5 border border-slate-200 space-y-2">
                      <div className="flex justify-between text-xs font-semibold gap-2">
                        <span className="truncate">{a.client_name} ({a.appt_date} {a.appt_time})</span>
                        <ReminderBadge state={a.reminder_state} />
                      </div>
                      <div className="text-[10px] text-slate-500">{a.reminder_state === 'resched_asked' ? t('waReschedQ') : t('waSimulateHint')}</div>
                      <div className="flex gap-2">
                        <button onClick={() => simulateReply(a.id, 'yes')} className="flex-1 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold">✅ {a.reminder_state === 'resched_asked' ? t('waYesPlain') : t('waYes')}</button>
                        <button onClick={() => simulateReply(a.id, 'no')} className="flex-1 py-1.5 rounded-lg bg-red-50 text-red-600 text-xs font-semibold">❌ {t('waNo')}</button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div className="space-y-2">
                <h3 className="text-xs font-bold text-slate-600">{t('waMessages')}</h3>
                {waMessages.length === 0 && <div className="text-xs text-slate-400 bg-white rounded-2xl p-4 border border-slate-200 text-center">{t('waNoMessages')}</div>}
                {waMessages.map((m) => (
                  <div key={m.id} className="bg-white rounded-2xl p-3 border border-slate-200 space-y-1">
                    <div className="flex justify-between text-[10px] text-slate-500 gap-2">
                      <span>{t('wak_' + m.kind)} · {m.to_phone}</span>
                      <span>{new Date(m.created_at).toLocaleString(lang === 'az' ? 'az-AZ' : 'ru-RU', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}</span>
                    </div>
                    <div className="text-xs text-slate-800 bg-emerald-50 rounded-xl p-2 whitespace-pre-wrap">{m.body}</div>
                    {['ask', 'warn', 'resched_ask'].includes(m.kind) && (
                      <div className="flex gap-1 text-[10px]">
                        <span className="px-2 py-0.5 rounded-full border border-emerald-300 text-emerald-700">{m.kind === 'resched_ask' ? t('waYesPlain') : t('waYes')}</span>
                        <span className="px-2 py-0.5 rounded-full border border-red-300 text-red-600">{t('waNo')}</span>
                      </div>
                    )}
                    <div className="text-[10px] text-slate-400">{m.status === 'queued' && activeClinic?.wa_connection !== 'connected' ? t('waSimulation') : m.status}</div>
                  </div>
                ))}
              </div>

              <details className="bg-white rounded-2xl p-3 border border-slate-200">
                <summary className="text-xs font-semibold text-slate-600 cursor-pointer">{t('waManual')}</summary>
                <div className="pt-2 space-y-2">
                  {waTemplates.length > 0 && (
                    <select value={activeWaTemplate?.id || ''} onChange={(e) => setWaTemplateId(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white text-slate-800">
                      {waTemplates.map((x) => <option key={x.id} value={x.id}>{x.title}</option>)}
                    </select>
                  )}
                  {appointments.filter((a) => a.status !== 'cancelled' && a.appt_date >= todayIso()).map((a) => (
                    <div key={a.id} className="flex items-center gap-2 text-xs">
                      <span className="flex-1 truncate">{a.client_name} ({a.appt_date} {a.appt_time})</span>
                      <button onClick={() => sendWhatsapp(a)} className="py-1 px-2 rounded-lg bg-emerald-600 text-white text-[11px] font-semibold flex items-center gap-1"><Send className="w-3 h-3" /> {t('waSend')}</button>
                    </div>
                  ))}
                </div>
              </details>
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
              {igTemplates.length > 0 && (
                <div className="bg-white rounded-2xl p-4 border border-slate-200 space-y-2">
                  <h3 className="font-bold text-xs">{t('igReplies')}</h3>
                  {igTemplates.map((x) => {
                    const text = fillTemplate(x.body, null);
                    return (
                      <div key={x.id} className="rounded-xl bg-slate-50 p-2.5 space-y-1.5">
                        <div className="flex justify-between items-center text-[11px] font-semibold">
                          <span>{x.title}</span>
                          <button onClick={() => copyText(x.id, text)} className="flex items-center gap-1 text-pink-600"><Copy className="w-3 h-3" />{copiedId === x.id ? t('copied') : t('copy')}</button>
                        </div>
                        <p className="text-[11px] text-slate-600 whitespace-pre-line">{text}</p>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          ) : tab === 'templates' ? (
            <div className="p-4 space-y-3">
              <h2 className="font-bold text-sm">{t('tplTitle')}</h2>
              <div className="inline-flex bg-slate-100 rounded-xl p-1 text-xs w-full">
                {[['whatsapp', 'WhatsApp'], ['instagram', 'Instagram'], ['prices', t('tplPrices')], ['team', t('team')]].map(([key, label]) => (
                  <button key={key} onClick={() => { setTplChannel(key); setConfirmDeleteId(null); }} className={`flex-1 py-1.5 rounded-lg font-semibold ${tplChannel === key ? 'bg-white shadow text-slate-900' : 'text-slate-500'}`}>{label}</button>
                ))}
              </div>

              {tplChannel === 'team' ? (
                <div className="space-y-2">
                  {specialists.map((sp) => (
                    <div key={sp.id} className="bg-white rounded-2xl p-3 border border-slate-200 space-y-2">
                      <div className="grid grid-cols-2 gap-2">
                        <input value={draftValue(teamDrafts, sp, 'name')} onChange={(e) => setTeamField(sp.id, 'name', e.target.value)} placeholder={t('teamName')} className="px-2.5 py-2 rounded-lg border border-slate-200 text-xs" />
                        <input value={draftValue(teamDrafts, sp, 'role_az')} onChange={(e) => setTeamField(sp.id, 'role_az', e.target.value)} placeholder={t('teamRole')} className="px-2.5 py-2 rounded-lg border border-slate-200 text-xs" />
                      </div>
                      <div className="flex items-center gap-2 justify-end">
                        {savedFlag === sp.id && <span className="text-[10px] text-emerald-600">{t('saved')}</span>}
                        <button disabled={!teamDrafts[sp.id]} onClick={() => saveRow('specialists', sp, teamDrafts, setTeamDrafts)} className={`px-3 py-1.5 rounded-lg text-white text-[11px] font-semibold disabled:opacity-30 ${accentBg}`}>{t('save')}</button>
                        <DeleteButton id={sp.id} onConfirm={() => deleteRow('specialists', sp.id)} />
                      </div>
                    </div>
                  ))}
                  <button onClick={() => insertRow('specialists', { name: t('teamAdd'), role_az: '', role_ru: '' })} className="w-full py-2.5 rounded-xl border-2 border-dashed border-slate-300 text-xs font-semibold text-slate-500 flex items-center justify-center gap-1"><Plus className="w-3.5 h-3.5" />{t('teamAdd')}</button>
                </div>
              ) : tplChannel === 'prices' ? (
                <div className="space-y-2">
                  {services.map((s) => (
                    <div key={s.id} className="bg-white rounded-2xl p-3 border border-slate-200 space-y-2">
                      <div className="grid grid-cols-2 gap-2">
                        <input value={draftValue(svcDrafts, s, 'name_az')} onChange={(e) => setSvcField(s.id, 'name_az', e.target.value)} placeholder={t('svcNameAz')} className="px-2.5 py-2 rounded-lg border border-slate-200 text-xs" />
                        <input value={draftValue(svcDrafts, s, 'name_ru')} onChange={(e) => setSvcField(s.id, 'name_ru', e.target.value)} placeholder={t('svcNameRu')} className="px-2.5 py-2 rounded-lg border border-slate-200 text-xs" />
                      </div>
                      <div className="flex items-center gap-2">
                        <label className="flex items-center gap-1 text-[11px] text-slate-500">
                          <input type="number" min="5" step="5" value={draftValue(svcDrafts, s, 'duration_min')} onChange={(e) => setSvcField(s.id, 'duration_min', e.target.value)} className="w-16 px-2 py-1.5 rounded-lg border border-slate-200 text-xs text-slate-800" />
                          {t('svcDuration')}
                        </label>
                        <label className="flex items-center gap-1 text-[11px] text-slate-500">
                          <input type="number" min="0" step="0.5" value={draftValue(svcDrafts, s, 'price_azn')} onChange={(e) => setSvcField(s.id, 'price_azn', e.target.value)} className="w-20 px-2 py-1.5 rounded-lg border border-slate-200 text-xs text-slate-800" />
                          {t('svcPrice')}
                        </label>
                        <div className="flex-1" />
                        {savedFlag === s.id && <span className="text-[10px] text-emerald-600">{t('saved')}</span>}
                        <button disabled={!svcDrafts[s.id]} onClick={() => saveRow('services', s, svcDrafts, setSvcDrafts, svcTransform)} className={`px-2.5 py-1.5 rounded-lg text-white text-[11px] font-semibold disabled:opacity-30 ${accentBg}`}>{t('save')}</button>
                        <DeleteButton id={s.id} onConfirm={() => deleteRow('services', s.id)} />
                      </div>
                    </div>
                  ))}
                  <button onClick={() => insertRow('services', { name_az: 'Yeni xidmət', name_ru: 'Новая услуга', duration_min: 30, price_azn: 0 })} className="w-full py-2.5 rounded-xl border-2 border-dashed border-slate-300 text-xs font-semibold text-slate-500 flex items-center justify-center gap-1"><Plus className="w-3.5 h-3.5" />{t('svcAdd')}</button>
                </div>
              ) : (
                <div className="space-y-2">
                  <div className="text-[11px] text-slate-500">
                    {t('tplHint')}
                    <div className="flex flex-wrap gap-1 mt-1.5">
                      {PLACEHOLDERS.map((p) => <code key={p} className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 text-[10px]">{p}</code>)}
                    </div>
                  </div>
                  {templates.filter((x) => x.channel === tplChannel).map((tp) => (
                    <div key={tp.id} className="bg-white rounded-2xl p-3 border border-slate-200 space-y-2">
                      <input value={draftValue(tplDrafts, tp, 'title')} onChange={(e) => setTplField(tp.id, 'title', e.target.value)} placeholder={t('tplName')} className="w-full px-2.5 py-2 rounded-lg border border-slate-200 text-xs font-semibold" />
                      <textarea value={draftValue(tplDrafts, tp, 'body')} onChange={(e) => setTplField(tp.id, 'body', e.target.value)} rows={4} placeholder={t('tplBody')} className="w-full px-2.5 py-2 rounded-lg border border-slate-200 text-xs" />
                      <div className="rounded-lg bg-slate-50 p-2 text-[11px] text-slate-600 whitespace-pre-line">
                        <span className="font-semibold text-slate-400">{t('tplPreview')}: </span>{fillTemplate(draftValue(tplDrafts, tp, 'body'), null)}
                      </div>
                      <div className="flex items-center gap-2 justify-end">
                        {savedFlag === tp.id && <span className="text-[10px] text-emerald-600">{t('saved')}</span>}
                        <button disabled={!tplDrafts[tp.id]} onClick={() => saveRow('reply_templates', tp, tplDrafts, setTplDrafts)} className={`px-3 py-1.5 rounded-lg text-white text-[11px] font-semibold disabled:opacity-30 ${accentBg}`}>{t('save')}</button>
                        <DeleteButton id={tp.id} onConfirm={() => deleteRow('reply_templates', tp.id)} />
                      </div>
                    </div>
                  ))}
                  <button
                    onClick={() => {
                      const list = templates.filter((x) => x.channel === tplChannel);
                      insertRow('reply_templates', { channel: tplChannel, title: lang === 'az' ? 'Yeni şablon' : 'Новый шаблон', body: 'Salam {ad}!', sort: (list[list.length - 1]?.sort || 0) + 1 });
                    }}
                    className="w-full py-2.5 rounded-xl border-2 border-dashed border-slate-300 text-xs font-semibold text-slate-500 flex items-center justify-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" />{t('tplAdd')}
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="p-4 space-y-3">
              <div className="grid grid-cols-3 gap-2">
                <div className="bg-white rounded-2xl p-3 border border-slate-200">
                  <div className="text-[10px] text-slate-500">{t('monthRevenue')}</div>
                  <div className="text-base font-bold">{monthRevenue} ₼</div>
                </div>
                <div className="bg-white rounded-2xl p-3 border border-slate-200">
                  <div className="text-[10px] text-slate-500">{t('monthAppts')}</div>
                  <div className="text-base font-bold">{monthActive.length}</div>
                </div>
                <div className="bg-white rounded-2xl p-3 border border-slate-200">
                  <div className="text-[10px] text-slate-500">{t('cancelRate')}</div>
                  <div className="text-base font-bold">{cancelRate}%</div>
                </div>
              </div>
              <div className="bg-white rounded-2xl p-4 border border-slate-200 space-y-2.5">
                <h2 className="font-bold text-sm">{t('priceList')}</h2>
                {services.map((s) => (
                  <div key={s.id} className="flex justify-between text-xs py-1.5 border-b border-slate-100">
                    <span>{svcName(s)}</span>
                    <span className="font-bold">{s.price_azn} ₼</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </main>

        {tab === 'calendar' && specialists.length > 0 && services.length > 0 && (
          <button onClick={() => { setFormDate(selectedDate); setShowNewModal(true); }} className={`absolute bottom-20 right-4 p-3.5 rounded-full text-white shadow-lg ${accentBg}`}>
            <Plus className="w-5 h-5" />
          </button>
        )}
        <nav className="bg-white border-t border-slate-200 px-1 py-1.5 grid grid-cols-6 gap-0.5 sticky bottom-0">
          {navItems.map(([key, Icon, label]) => (
            <button key={key} onClick={() => { setTab(key); setConfirmDeleteId(null); }} className={`flex flex-col items-center gap-0.5 py-1 text-[9px] leading-tight ${tab === key ? accentText : 'text-slate-400'}`}>
              <Icon className="w-4 h-4" />{t(label)}
            </button>
          ))}
        </nav>

        {showNewModal && (
          <div className="fixed inset-0 bg-slate-900/50 flex items-center justify-center p-4 z-50">
            <form onSubmit={handleCreateAppt} className="bg-white w-full max-w-sm rounded-2xl p-4 space-y-3 max-h-[90vh] overflow-y-auto">
              <div className="flex justify-between items-center">
                <h3 className="font-bold text-sm">{t('newAppointment')}</h3>
                <button type="button" onClick={() => setShowNewModal(false)} className="text-slate-400 text-xs">✕</button>
              </div>
              <input type="text" required list="client-names" value={formName} onChange={(e) => onNameInput(e.target.value)} placeholder={t('clientName')} className="w-full px-3 py-2 rounded-xl border text-xs" />
              <datalist id="client-names">
                {clients.map((c) => <option key={c.key} value={c.name} />)}
              </datalist>
              <input type="tel" required value={formPhone} onChange={(e) => setFormPhone(e.target.value)} placeholder="+994 50 123 45 67" className="w-full px-3 py-2 rounded-xl border text-xs" />
              <select value={formService} onChange={(e) => setFormService(e.target.value)} className="w-full px-3 py-2 rounded-xl border text-xs bg-white">
                {services.map((s) => <option key={s.id} value={s.id}>{svcName(s)} ({s.price_azn} ₼)</option>)}
              </select>
              <select value={formSpec} onChange={(e) => setFormSpec(e.target.value)} className="w-full px-3 py-2 rounded-xl border text-xs bg-white">
                {specialists.map((sp) => <option key={sp.id} value={sp.id}>{sp.name}</option>)}
              </select>
              <input type="date" value={formDate} min={todayIso()} onChange={(e) => setFormDate(e.target.value)} className="w-full px-3 py-2 rounded-xl border text-xs" />
              <SlotGrid slots={slotStates} value={formTime} onChange={setFormTime} accentBg={accentBg} emptyText={t('noFreeSlots')} />
              <button type="submit" disabled={!formTime} className={`w-full py-2.5 rounded-xl text-white font-bold text-xs disabled:opacity-40 ${accentBg}`}>{t('save')}</button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
