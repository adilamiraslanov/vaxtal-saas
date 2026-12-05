'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  CalendarDays, MessageCircle, Instagram, BarChart3, Users, FileText,
  Plus, ChevronLeft, ChevronRight, CheckCircle2, XCircle, Send, User,
  RotateCcw, Trash2, Check, Search, Copy, ChevronDown, ChevronUp
} from 'lucide-react';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { APP_NAME } from '../lib/brand';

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
    navClients: 'Müştərilər',
    navWhatsapp: 'WhatsApp',
    navInstagram: 'Instagram',
    navTemplates: 'Şablonlar',
    navAnalytics: 'Analitika',
    months: ['Yanvar', 'Fevral', 'Mart', 'Aprel', 'May', 'İyun', 'İyul', 'Avqust', 'Sentyabr', 'Oktyabr', 'Noyabr', 'Dekabr'],
    weekdays: ['Be', 'Ça', 'Ç', 'Ca', 'C', 'Ş', 'B'],
    allSpecialists: 'Hamısı',
    statusConfirmed: 'Təsdiqləndi',
    statusPending: 'Gözləyir',
    statusCompleted: 'Tamamlandı',
    statusCancelled: 'Ləğv edildi',
    actConfirm: 'Təsdiqlə',
    actComplete: 'Tamamlandı',
    actCancel: 'Ləğv et',
    actRestore: 'Bərpa et',
    actDelete: 'Sil',
    actDeleteSure: 'Silinsin?',
    slotTaken: 'Bu vaxt artıq doludur – bərpa etmək mümkün deyil.',
    slotJustTaken: 'Bu vaxt indicə tutuldu. Başqa saat seçin.',
    newAppointment: 'Yeni Randevu',
    clientName: 'Ad Soyad',
    phone: 'Telefon (WhatsApp)',
    service: 'Xidmət',
    specialist: 'Mütəxəssis',
    date: 'Tarix',
    time: 'Saat',
    save: 'Yadda Saxla',
    noFreeSlots: 'Bu gün üçün boş vaxt yoxdur.',
    emptyAppts: 'Bu tarixdə randevu yoxdur.',
    density: 'Yüklənmə',
    densityLow: 'Az',
    densityHigh: 'Çox',
    waTitle: 'WhatsApp Avtomatlaşdırma',
    waAutoCancel: 'Təsdiqlənməyən randevunu avtomatik ləğv et',
    waTemplate: 'Göndəriləcək şablon',
    waSend: 'Göndər',
    waConfirm: '"Bəli" yazdı',
    igTitle: 'Instagram Chatbot Qaydaları',
    igComment: 'Post/Reels şərhlərinə avto-DM',
    igDmBook: 'DM-dən birbaşa randevu botu',
    igReplies: 'Hazır cavablar',
    copy: 'Kopyala',
    copied: 'Kopyalandı',
    tplTitle: 'Hazır Cavablar və Qiymətlər',
    tplHint: 'Mətndə bu açar sözləri istifadə edin – göndəriləndə avtomatik dəyişir:',
    tplName: 'Şablonun adı',
    tplBody: 'Mətn',
    tplAdd: 'Yeni şablon',
    tplPreview: 'Nümunə',
    tplPrices: 'Qiymətlər',
    tplMissing: 'Şablon cədvəli hələ yaradılmayıb (supabase_migration_002.sql).',
    svcNameAz: 'Ad (AZ)',
    svcNameRu: 'Ad (RU)',
    svcDuration: 'Dəq.',
    svcPrice: '₼',
    svcAdd: 'Yeni xidmət',
    saved: 'Saxlanıldı',
    clientsTitle: 'Müştərilər',
    clientsSearch: 'Ad və ya telefon axtar',
    visits: 'Ziyarət',
    spent: 'Xərclədi',
    upcoming: 'Gələcək',
    lastVisit: 'Son ziyarət',
    totalClients: 'Müştəri',
    totalRevenue: 'Ümumi gəlir',
    noClients: 'Hələ müştəri yoxdur.',
    priceList: 'Xidmət və Qiymət Siyahısı',
    monthRevenue: 'Bu ay gəlir',
    monthAppts: 'Bu ay randevu',
    cancelRate: 'Ləğv faizi',
    bookTitle: 'Onlayn Randevu Al',
    bookBtn: 'Randevunu Təsdiqlə',
    bookSuccess: 'Randevunuz qeydə alındı!',
    bookAgain: 'Yeni randevu al',
    loading: 'Yüklənir...',
    envWarning: 'Supabase bağlantı açarları (.env) hələ əlavə edilməyib.'
  },
  ru: {
    panel: 'Панель',
    clientLink: 'Ссылка клиента',
    navCalendar: 'Календарь',
    navClients: 'Клиенты',
    navWhatsapp: 'WhatsApp',
    navInstagram: 'Instagram',
    navTemplates: 'Шаблоны',
    navAnalytics: 'Отчет',
    months: ['Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь', 'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь'],
    weekdays: ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'],
    allSpecialists: 'Все',
    statusConfirmed: 'Подтверждено',
    statusPending: 'Ожидает',
    statusCompleted: 'Завершено',
    statusCancelled: 'Отменено',
    actConfirm: 'Подтвердить',
    actComplete: 'Завершено',
    actCancel: 'Отменить',
    actRestore: 'Восстановить',
    actDelete: 'Удалить',
    actDeleteSure: 'Удалить?',
    slotTaken: 'Это время уже занято – восстановить нельзя.',
    slotJustTaken: 'Это время только что заняли. Выберите другое.',
    newAppointment: 'Новая запись',
    clientName: 'Имя Фамилия',
    phone: 'Телефон (WhatsApp)',
    service: 'Услуга',
    specialist: 'Специалист',
    date: 'Дата',
    time: 'Время',
    save: 'Сохранить',
    noFreeSlots: 'На этот день свободного времени нет.',
    emptyAppts: 'На эту дату записей нет.',
    density: 'Загрузка',
    densityLow: 'Мало',
    densityHigh: 'Много',
    waTitle: 'Автоматизация WhatsApp',
    waAutoCancel: 'Авто-отмена неподтвержденных записей',
    waTemplate: 'Шаблон для отправки',
    waSend: 'Отправить',
    waConfirm: 'Ответил «Да»',
    igTitle: 'Правила Instagram Чат-бота',
    igComment: 'Авто-DM на комментарии к Post/Reels',
    igDmBook: 'Прямая запись через DM',
    igReplies: 'Готовые ответы',
    copy: 'Копировать',
    copied: 'Скопировано',
    tplTitle: 'Готовые ответы и цены',
    tplHint: 'Используйте эти ключи в тексте – при отправке они заменяются автоматически:',
    tplName: 'Название шаблона',
    tplBody: 'Текст',
    tplAdd: 'Новый шаблон',
    tplPreview: 'Пример',
    tplPrices: 'Цены',
    tplMissing: 'Таблица шаблонов ещё не создана (supabase_migration_002.sql).',
    svcNameAz: 'Назв. (AZ)',
    svcNameRu: 'Назв. (RU)',
    svcDuration: 'Мин.',
    svcPrice: '₼',
    svcAdd: 'Новая услуга',
    saved: 'Сохранено',
    clientsTitle: 'Клиенты',
    clientsSearch: 'Поиск по имени или телефону',
    visits: 'Визиты',
    spent: 'Потратил',
    upcoming: 'Предстоит',
    lastVisit: 'Посл. визит',
    totalClients: 'Клиентов',
    totalRevenue: 'Общий доход',
    noClients: 'Клиентов пока нет.',
    priceList: 'Прайс-лист услуг',
    monthRevenue: 'Доход за месяц',
    monthAppts: 'Записей за месяц',
    cancelRate: 'Доля отмен',
    bookTitle: 'Онлайн-запись',
    bookBtn: 'Подтвердить запись',
    bookSuccess: 'Ваша запись сохранена!',
    bookAgain: 'Записаться ещё',
    loading: 'Загрузка...',
    envWarning: 'Ключи Supabase (.env) ещё не добавлены.'
  }
};

const STATUS_STYLE = {
  confirmed: { key: 'statusConfirmed', cls: 'bg-emerald-100 text-emerald-700' },
  pending: { key: 'statusPending', cls: 'bg-amber-100 text-amber-700' },
  completed: { key: 'statusCompleted', cls: 'bg-sky-100 text-sky-700' },
  cancelled: { key: 'statusCancelled', cls: 'bg-red-100 text-red-600' }
};

const PLACEHOLDERS = ['{ad}', '{tarix}', '{saat}', '{xidmet}', '{qiymet}', '{usta}', '{klinika}', '{unvan}', '{qiymetler}'];

// Yerli tarix (UTC deyil) – Bakı vaxtı ilə gecə saatlarında səhv gün göstərməsin
function toIso(d) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
function todayIso() {
  return toIso(new Date());
}
function toMin(hhmm) {
  const [h, m] = String(hhmm).split(':').map(Number);
  return h * 60 + (m || 0);
}
function phoneKey(phone) {
  return String(phone || '').replace(/\D/g, '');
}

// Yüklənmə rəngi: sarıdan (az) qırmızıya (çox)
function densityStyle(ratio) {
  if (ratio <= 0) return null;
  const r = Math.min(ratio, 1);
  const hue = Math.round(55 - 55 * r);
  const light = Math.round(84 - 30 * r);
  return {
    backgroundColor: `hsl(${hue}, 95%, ${light}%)`,
    color: r > 0.6 ? '#fff' : '#1e293b'
  };
}

export default function HomePage() {
  const [lang, setLang] = useState('az');
  const [clinicId, setClinicId] = useState('dental_1');
  const [role, setRole] = useState('admin');
  const [clientOnly, setClientOnly] = useState(false);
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
  const [templates, setTemplates] = useState([]);
  const [templatesMissing, setTemplatesMissing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [showNewModal, setShowNewModal] = useState(false);
  const [notice, setNotice] = useState('');

  const [formName, setFormName] = useState('');
  const [formPhone, setFormPhone] = useState('');
  const [formService, setFormService] = useState('');
  const [formSpec, setFormSpec] = useState('');
  const [formDate, setFormDate] = useState(todayIso());
  const [formTime, setFormTime] = useState('');
  const [bookSuccess, setBookSuccess] = useState(false);

  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [waTemplateId, setWaTemplateId] = useState('');
  const [tplChannel, setTplChannel] = useState('whatsapp');
  const [tplDrafts, setTplDrafts] = useState({});
  const [svcDrafts, setSvcDrafts] = useState({});
  const [savedFlag, setSavedFlag] = useState('');
  const [copiedId, setCopiedId] = useState('');
  const [clientQuery, setClientQuery] = useState('');
  const [openClient, setOpenClient] = useState('');

  const t = (k) => (I18N[lang] && I18N[lang][k]) || k;

  // Paylaşılan müştəri linki: ?c=<klinika>&book=1 – yalnız randevu forması görünür
  useEffect(() => {
    const p = new URLSearchParams(window.location.search);
    const c = p.get('c');
    if (c) setClinicId(c);
    if (p.has('book')) {
      setRole('client');
      setClientOnly(true);
    }
  }, []);

  async function loadAll() {
    if (!isSupabaseConfigured) {
      setLoading(false);
      return;
    }
    setLoading(true);
    const [cRes, spRes, svRes, apRes, tpRes] = await Promise.all([
      supabase.from('clinics').select('*'),
      supabase.from('specialists').select('*').eq('clinic_id', clinicId),
      supabase.from('services').select('*').eq('clinic_id', clinicId),
      supabase.from('appointments').select('*').eq('clinic_id', clinicId).order('appt_time', { ascending: true }),
      supabase.from('reply_templates').select('*').eq('clinic_id', clinicId).order('sort', { ascending: true })
    ]);
    if (cRes.data) setClinics(cRes.data);
    if (spRes.data) {
      setSpecialists(spRes.data);
      setFormSpec((cur) => (spRes.data.some((s) => s.id === cur) ? cur : spRes.data[0]?.id || ''));
    }
    if (svRes.data) {
      const sorted = [...svRes.data].sort((a, b) => String(a.name_az).localeCompare(String(b.name_az)));
      setServices(sorted);
      setFormService((cur) => (sorted.some((s) => s.id === cur) ? cur : sorted[0]?.id || ''));
    }
    if (apRes.data) setAppointments(apRes.data);
    if (tpRes.error) {
      setTemplatesMissing(true);
      setTemplates([]);
    } else {
      setTemplatesMissing(false);
      setTemplates(tpRes.data || []);
    }
    setLoading(false);
  }

  useEffect(() => {
    setTplDrafts({});
    setSvcDrafts({});
    loadAll();
  }, [clinicId]);

  useEffect(() => {
    if (!notice) return undefined;
    const id = setTimeout(() => setNotice(''), 4000);
    return () => clearTimeout(id);
  }, [notice]);

  const activeClinic = clinics.find((c) => c.id === clinicId);
  const isDental = clinicId === 'dental_1';
  const accentBg = isDental ? 'bg-teal-600' : 'bg-rose-600';
  const accentText = isDental ? 'text-teal-600' : 'text-rose-600';
  const accentRing = isDental ? 'ring-teal-600' : 'ring-rose-600';
  const svcName = (s) => (s ? (lang === 'az' ? s.name_az : s.name_ru) : '');
  const svcById = (id) => services.find((s) => s.id === id);
  const durationOf = (serviceId) => Number(svcById(serviceId)?.duration_min) || 30;

  // ---------- Saat mövcudluğu ----------
  function slotInfo(date, time, specId, serviceId, excludeId) {
    const start = toMin(time);
    const end = start + durationOf(serviceId);
    if (date === todayIso()) {
      const n = new Date();
      if (start <= n.getHours() * 60 + n.getMinutes()) return 'past';
    }
    const clash = appointments.some((a) => {
      if (a.id === excludeId || a.status === 'cancelled') return false;
      if (a.appt_date !== date || a.specialist_id !== specId) return false;
      const aStart = toMin(a.appt_time);
      const aEnd = aStart + durationOf(a.service_id);
      return start < aEnd && aStart < end;
    });
    return clash ? 'taken' : 'free';
  }

  const activeFormDate = role === 'client' ? selectedDate : formDate;
  const slotStates = useMemo(
    () => TIME_SLOTS.map((s) => ({ time: s, state: slotInfo(activeFormDate, s, formSpec, formService) })),
    [appointments, services, activeFormDate, formSpec, formService]
  );
  const firstFree = slotStates.find((s) => s.state === 'free')?.time || '';

  // Seçilmiş saat artıq boş deyilsə – ilk boş saata keç
  useEffect(() => {
    const cur = slotStates.find((s) => s.time === formTime);
    if (!cur || cur.state !== 'free') setFormTime(firstFree);
  }, [slotStates]);

  // Müştəri formunda bu gün boş vaxt qalmayıbsa – avtomatik sabaha keç
  useEffect(() => {
    if (role === 'client' && !loading && selectedDate === todayIso() && !firstFree) {
      const d = new Date();
      d.setDate(d.getDate() + 1);
      setSelectedDate(toIso(d));
    }
  }, [role, loading, firstFree, selectedDate]);

  async function handleCreateAppt(e) {
    e.preventDefault();
    if (!formName.trim() || !formPhone.trim() || !supabase || !formTime) return;
    const date = activeFormDate;
    const specId = formSpec || specialists[0]?.id;
    const serviceId = formService || services[0]?.id;

    // Son yoxlama: bu arada başqası həmin vaxtı tutubmu?
    const { data: fresh } = await supabase
      .from('appointments')
      .select('id, appt_time, service_id, status')
      .eq('clinic_id', clinicId)
      .eq('specialist_id', specId)
      .eq('appt_date', date)
      .neq('status', 'cancelled');
    const start = toMin(formTime);
    const end = start + durationOf(serviceId);
    const clash = (fresh || []).some((a) => {
      const aStart = toMin(a.appt_time);
      return start < aStart + durationOf(a.service_id) && aStart < end;
    });
    if (clash) {
      setNotice(t('slotJustTaken'));
      await loadAll();
      return;
    }

    await supabase.from('appointments').insert({
      clinic_id: clinicId,
      specialist_id: specId,
      service_id: serviceId,
      appt_date: date,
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

  async function restoreAppt(a) {
    if (slotInfo(a.appt_date, a.appt_time, a.specialist_id, a.service_id, a.id) === 'taken') {
      setNotice(t('slotTaken'));
      return;
    }
    await updateAppt(a.id, { status: 'confirmed' });
  }

  async function deleteAppt(id) {
    if (!supabase) return;
    await supabase.from('appointments').delete().eq('id', id);
    setConfirmDeleteId(null);
    await loadAll();
  }

  async function toggleClinicFlag(field) {
    if (!supabase || !activeClinic) return;
    await supabase.from('clinics').update({ [field]: !activeClinic[field] }).eq('id', clinicId);
    await loadAll();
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
    const url = `https://wa.me/${phoneKey(a.client_phone)}?text=${encodeURIComponent(text)}`;
    window.open(url, '_blank', 'noopener');
    updateAppt(a.id, { wa_state: 'sent' });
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

  function flashSaved(key) {
    setSavedFlag(key);
    setTimeout(() => setSavedFlag(''), 1500);
  }

  const tplValue = (tp, field) => (tplDrafts[tp.id] && field in tplDrafts[tp.id] ? tplDrafts[tp.id][field] : tp[field]);
  const setTplField = (id, field, value) => setTplDrafts((d) => ({ ...d, [id]: { ...(d[id] || {}), [field]: value } }));

  async function saveTemplate(tp) {
    const draft = tplDrafts[tp.id];
    if (!draft || !supabase) return;
    await supabase.from('reply_templates').update(draft).eq('id', tp.id);
    setTplDrafts((d) => { const n = { ...d }; delete n[tp.id]; return n; });
    flashSaved(tp.id);
    await loadAll();
  }

  async function addTemplate() {
    if (!supabase) return;
    const list = templates.filter((x) => x.channel === tplChannel);
    await supabase.from('reply_templates').insert({
      clinic_id: clinicId,
      channel: tplChannel,
      title: lang === 'az' ? 'Yeni şablon' : 'Новый шаблон',
      body: 'Salam {ad}!',
      sort: (list[list.length - 1]?.sort || 0) + 1
    });
    await loadAll();
  }

  async function deleteTemplate(id) {
    if (!supabase) return;
    await supabase.from('reply_templates').delete().eq('id', id);
    setConfirmDeleteId(null);
    await loadAll();
  }

  // ---------- Xidmətlər / qiymətlər ----------
  const svcValue = (s, field) => (svcDrafts[s.id] && field in svcDrafts[s.id] ? svcDrafts[s.id][field] : s[field]);
  const setSvcField = (id, field, value) => setSvcDrafts((d) => ({ ...d, [id]: { ...(d[id] || {}), [field]: value } }));

  async function saveService(s) {
    const draft = svcDrafts[s.id];
    if (!draft || !supabase) return;
    const patch = { ...draft };
    if ('price_azn' in patch) patch.price_azn = Number(patch.price_azn) || 0;
    if ('duration_min' in patch) patch.duration_min = Math.max(5, parseInt(patch.duration_min, 10) || 30);
    await supabase.from('services').update(patch).eq('id', s.id);
    setSvcDrafts((d) => { const n = { ...d }; delete n[s.id]; return n; });
    flashSaved(s.id);
    await loadAll();
  }

  async function addService() {
    if (!supabase) return;
    await supabase.from('services').insert({
      clinic_id: clinicId,
      name_az: 'Yeni xidmət',
      name_ru: 'Новая услуга',
      duration_min: 30,
      price_azn: 0
    });
    await loadAll();
  }

  async function deleteService(id) {
    if (!supabase) return;
    const { error } = await supabase.from('services').delete().eq('id', id);
    if (error) setNotice(error.message);
    setConfirmDeleteId(null);
    await loadAll();
  }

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

  function SlotGrid() {
    if (!slotStates.some((s) => s.state === 'free')) {
      return <div className="text-xs text-slate-400 text-center py-2">{t('noFreeSlots')}</div>;
    }
    return (
      <div className="grid grid-cols-4 gap-1.5">
        {slotStates.map(({ time, state }) => {
          const disabled = state !== 'free';
          const sel = formTime === time && !disabled;
          return (
            <button
              key={time}
              type="button"
              disabled={disabled}
              onClick={() => setFormTime(time)}
              className={`py-2 rounded-xl text-xs font-semibold border ${
                disabled
                  ? 'bg-slate-100 text-slate-300 border-slate-100 line-through cursor-not-allowed'
                  : sel
                    ? `${accentBg} text-white border-transparent`
                    : 'bg-white text-slate-700 border-slate-200'
              }`}
            >
              {time}
            </button>
          );
        })}
      </div>
    );
  }

  const StatusBadge = ({ status }) => {
    const st = STATUS_STYLE[status] || STATUS_STYLE.pending;
    return <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${st.cls}`}>{t(st.key)}</span>;
  };

  const navItems = [
    ['calendar', CalendarDays, 'navCalendar'],
    ['clients', Users, 'navClients'],
    ['whatsapp', MessageCircle, 'navWhatsapp'],
    ['instagram', Instagram, 'navInstagram'],
    ['templates', FileText, 'navTemplates'],
    ['analytics', BarChart3, 'navAnalytics']
  ];

  return (
    <div className="min-h-screen flex flex-col items-center py-0 sm:py-6 px-0 sm:px-4">
      {/* Top Bar */}
      {!clientOnly && (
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
      )}

      {/* Mobile Shell */}
      <div className={`w-full max-w-[440px] bg-white min-h-[740px] sm:rounded-b-3xl ${clientOnly ? 'sm:rounded-t-3xl' : ''} shadow-xl border border-slate-200 flex flex-col relative overflow-hidden`}>
        <header className="px-4 py-3.5 border-b border-slate-100">
          <h1 className="font-bold text-slate-900 text-lg">{activeClinic?.brand_name || APP_NAME}</h1>
          <p className="text-xs text-slate-500">
            {lang === 'az' ? activeClinic?.location_az : activeClinic?.location_ru} · {selectedDate}
          </p>
        </header>

        {!isSupabaseConfigured && (
          <div className="m-4 p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
            {t('envWarning')}
          </div>
        )}

        {notice && (
          <div className="mx-4 mt-3 p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">{notice}</div>
        )}

        <main className="flex-1 overflow-y-auto pb-24 bg-slate-50/60">
          {loading ? (
            <div className="p-8 text-center text-xs text-slate-400">{t('loading')}</div>
          ) : role === 'client' ? (
            bookSuccess ? (
              <div className="p-6 text-center space-y-3 mt-6">
                <CheckCircle2 className="w-12 h-12 text-emerald-600 mx-auto" />
                <p className="text-sm font-bold text-slate-900">{t('bookSuccess')}</p>
                <button onClick={() => { if (!clientOnly) setRole('admin'); setBookSuccess(false); }} className={`w-full py-3 rounded-xl text-white font-semibold text-xs ${accentBg}`}>
                  {clientOnly ? t('bookAgain') : t('panel')}
                </button>
              </div>
            ) : (
              <form onSubmit={handleCreateAppt} className="p-4 space-y-3">
                <h2 className="font-bold text-sm text-slate-900">{t('bookTitle')}</h2>
                <select value={formService} onChange={(e) => setFormService(e.target.value)} className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs bg-white">
                  {services.map((s) => (
                    <option key={s.id} value={s.id}>{svcName(s)} — {s.price_azn} ₼</option>
                  ))}
                </select>
                <select value={formSpec} onChange={(e) => setFormSpec(e.target.value)} className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs bg-white">
                  {specialists.map((sp) => (
                    <option key={sp.id} value={sp.id}>{sp.name}</option>
                  ))}
                </select>
                <input type="date" value={selectedDate} min={todayIso()} onChange={(e) => setSelectedDate(e.target.value)} className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs bg-white" />
                <SlotGrid />
                <input type="text" required value={formName} onChange={(e) => setFormName(e.target.value)} placeholder={t('clientName')} className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs bg-white" />
                <input type="tel" required value={formPhone} onChange={(e) => setFormPhone(e.target.value)} placeholder="+994 50 000 00 00" className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs bg-white" />
                <button type="submit" disabled={!formTime} className={`w-full py-3 rounded-xl text-white font-bold text-xs disabled:opacity-40 ${accentBg}`}>{t('bookBtn')}</button>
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

              {/* Appointments List */}
              <div className="p-3.5 space-y-2.5">
                {dayAppts.length === 0 ? (
                  <div className="text-center text-xs text-slate-400 py-6">{t('emptyAppts')}</div>
                ) : dayAppts.map((a) => {
                  const sv = svcById(a.service_id);
                  const sp = specialists.find((x) => x.id === a.specialist_id);
                  const cancelled = a.status === 'cancelled';
                  return (
                    <div key={a.id} className={`bg-white rounded-2xl p-3.5 border shadow-sm ${cancelled ? 'border-slate-200 opacity-60' : 'border-slate-200'}`}>
                      <div className="flex justify-between items-start">
                        <div>
                          <span className={`text-xs font-bold ${cancelled ? 'text-slate-400' : accentText}`}>{a.appt_time}</span>
                          <div className={`text-sm font-semibold text-slate-900 ${cancelled ? 'line-through' : ''}`}>{a.client_name}</div>
                          <div className="text-xs text-slate-500">{svcName(sv)} · {sv?.price_azn} ₼</div>
                        </div>
                        <StatusBadge status={a.status} />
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
                <button onClick={() => toggleClinicFlag('wa_auto_cancel')} className="w-full flex items-center justify-between py-2 text-xs">
                  <span>{t('waAutoCancel')}</span>
                  <span className={`px-2 py-0.5 rounded-full font-bold ${activeClinic?.wa_auto_cancel ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-200 text-slate-600'}`}>
                    {activeClinic?.wa_auto_cancel ? 'ON' : 'OFF'}
                  </span>
                </button>
                {waTemplates.length > 0 && (
                  <label className="block text-[11px] text-slate-500">
                    {t('waTemplate')}
                    <select value={activeWaTemplate?.id || ''} onChange={(e) => setWaTemplateId(e.target.value)} className="mt-1 w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white text-slate-800">
                      {waTemplates.map((x) => <option key={x.id} value={x.id}>{x.title}</option>)}
                    </select>
                  </label>
                )}
              </div>
              {appointments.filter((a) => a.status !== 'cancelled' && a.appt_date >= todayIso()).map((a) => (
                <div key={a.id} className="bg-white rounded-2xl p-3.5 border border-slate-200 space-y-2">
                  <div className="flex justify-between text-xs font-semibold gap-2">
                    <span className="truncate">{a.client_name} ({a.appt_date} {a.appt_time})</span>
                    <span className="text-slate-400 shrink-0">{a.wa_state}</span>
                  </div>
                  <div className="flex gap-2">
                    <button onClick={() => sendWhatsapp(a)} className="flex-1 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold flex items-center justify-center gap-1"><Send className="w-3 h-3" /> {t('waSend')}</button>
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
                {[['whatsapp', 'WhatsApp'], ['instagram', 'Instagram'], ['prices', t('tplPrices')]].map(([key, label]) => (
                  <button key={key} onClick={() => { setTplChannel(key); setConfirmDeleteId(null); }} className={`flex-1 py-1.5 rounded-lg font-semibold ${tplChannel === key ? 'bg-white shadow text-slate-900' : 'text-slate-500'}`}>{label}</button>
                ))}
              </div>

              {tplChannel === 'prices' ? (
                <div className="space-y-2">
                  {services.map((s) => (
                    <div key={s.id} className="bg-white rounded-2xl p-3 border border-slate-200 space-y-2">
                      <div className="grid grid-cols-2 gap-2">
                        <input value={svcValue(s, 'name_az')} onChange={(e) => setSvcField(s.id, 'name_az', e.target.value)} placeholder={t('svcNameAz')} className="px-2.5 py-2 rounded-lg border border-slate-200 text-xs" />
                        <input value={svcValue(s, 'name_ru')} onChange={(e) => setSvcField(s.id, 'name_ru', e.target.value)} placeholder={t('svcNameRu')} className="px-2.5 py-2 rounded-lg border border-slate-200 text-xs" />
                      </div>
                      <div className="flex items-center gap-2">
                        <label className="flex items-center gap-1 text-[11px] text-slate-500">
                          <input type="number" min="5" step="5" value={svcValue(s, 'duration_min')} onChange={(e) => setSvcField(s.id, 'duration_min', e.target.value)} className="w-16 px-2 py-1.5 rounded-lg border border-slate-200 text-xs text-slate-800" />
                          {t('svcDuration')}
                        </label>
                        <label className="flex items-center gap-1 text-[11px] text-slate-500">
                          <input type="number" min="0" step="0.5" value={svcValue(s, 'price_azn')} onChange={(e) => setSvcField(s.id, 'price_azn', e.target.value)} className="w-20 px-2 py-1.5 rounded-lg border border-slate-200 text-xs text-slate-800" />
                          {t('svcPrice')}
                        </label>
                        <div className="flex-1" />
                        {savedFlag === s.id && <span className="text-[10px] text-emerald-600">{t('saved')}</span>}
                        <button disabled={!svcDrafts[s.id]} onClick={() => saveService(s)} className={`px-2.5 py-1.5 rounded-lg text-white text-[11px] font-semibold disabled:opacity-30 ${accentBg}`}>{t('save')}</button>
                        {confirmDeleteId === s.id ? (
                          <button onClick={() => deleteService(s.id)} className="px-2 py-1.5 rounded-lg bg-red-600 text-white text-[11px] font-semibold">{t('actDeleteSure')}</button>
                        ) : (
                          <button onClick={() => setConfirmDeleteId(s.id)} className="p-1.5 rounded-lg bg-red-50 text-red-600"><Trash2 className="w-3.5 h-3.5" /></button>
                        )}
                      </div>
                    </div>
                  ))}
                  <button onClick={addService} className="w-full py-2.5 rounded-xl border-2 border-dashed border-slate-300 text-xs font-semibold text-slate-500 flex items-center justify-center gap-1"><Plus className="w-3.5 h-3.5" />{t('svcAdd')}</button>
                </div>
              ) : templatesMissing ? (
                <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900">{t('tplMissing')}</div>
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
                      <input value={tplValue(tp, 'title')} onChange={(e) => setTplField(tp.id, 'title', e.target.value)} placeholder={t('tplName')} className="w-full px-2.5 py-2 rounded-lg border border-slate-200 text-xs font-semibold" />
                      <textarea value={tplValue(tp, 'body')} onChange={(e) => setTplField(tp.id, 'body', e.target.value)} rows={4} placeholder={t('tplBody')} className="w-full px-2.5 py-2 rounded-lg border border-slate-200 text-xs" />
                      <div className="rounded-lg bg-slate-50 p-2 text-[11px] text-slate-600 whitespace-pre-line">
                        <span className="font-semibold text-slate-400">{t('tplPreview')}: </span>{fillTemplate(tplValue(tp, 'body'), null)}
                      </div>
                      <div className="flex items-center gap-2 justify-end">
                        {savedFlag === tp.id && <span className="text-[10px] text-emerald-600">{t('saved')}</span>}
                        <button disabled={!tplDrafts[tp.id]} onClick={() => saveTemplate(tp)} className={`px-3 py-1.5 rounded-lg text-white text-[11px] font-semibold disabled:opacity-30 ${accentBg}`}>{t('save')}</button>
                        {confirmDeleteId === tp.id ? (
                          <button onClick={() => deleteTemplate(tp.id)} className="px-2 py-1.5 rounded-lg bg-red-600 text-white text-[11px] font-semibold">{t('actDeleteSure')}</button>
                        ) : (
                          <button onClick={() => setConfirmDeleteId(tp.id)} className="p-1.5 rounded-lg bg-red-50 text-red-600"><Trash2 className="w-3.5 h-3.5" /></button>
                        )}
                      </div>
                    </div>
                  ))}
                  <button onClick={addTemplate} className="w-full py-2.5 rounded-xl border-2 border-dashed border-slate-300 text-xs font-semibold text-slate-500 flex items-center justify-center gap-1"><Plus className="w-3.5 h-3.5" />{t('tplAdd')}</button>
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

        {role === 'admin' && (
          <>
            {tab === 'calendar' && (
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
          </>
        )}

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
              <input type="date" value={formDate} onChange={(e) => setFormDate(e.target.value)} className="w-full px-3 py-2 rounded-xl border text-xs" />
              <SlotGrid />
              <button type="submit" disabled={!formTime} className={`w-full py-2.5 rounded-xl text-white font-bold text-xs disabled:opacity-40 ${accentBg}`}>{t('save')}</button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
