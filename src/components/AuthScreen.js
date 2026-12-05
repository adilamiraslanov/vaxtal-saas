'use client';

import React, { useState } from 'react';
import { supabase } from '../lib/supabase';
import { makeT } from '../lib/i18n';

// Giriş, klinika qeydiyyatı, şifrə sıfırlama və (linkdən gələndə) yeni şifrə.
export default function AuthScreen({ lang, setLang, recovery, onRecovered }) {
  const t = makeT(lang);
  const [mode, setMode] = useState(recovery ? 'recover' : 'login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [clinicName, setClinicName] = useState('');
  const [sector, setSector] = useState('dental');
  const [location, setLocation] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  const redirectTo = typeof window !== 'undefined' ? window.location.origin : undefined;

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    setInfo('');
    let res;
    if (mode === 'login') {
      res = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    } else if (mode === 'signup') {
      res = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: { emailRedirectTo: redirectTo, data: { clinic_name: clinicName.trim(), sector, location: location.trim(), whatsapp: whatsapp.replace(/[^\d+]/g, '') } }
      });
      if (!res.error && !res.data.session) setInfo(t('checkEmail'));
    } else if (mode === 'forgot') {
      res = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo });
      if (!res.error) setInfo(t('resetSent'));
    } else if (mode === 'recover') {
      res = await supabase.auth.updateUser({ password });
      if (!res.error) {
        setInfo(t('passwordUpdated'));
        onRecovered && onRecovered();
      }
    }
    setBusy(false);
    if (res?.error) setError(res.error.message);
  }

  const input = 'w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm bg-white';
  const title = { login: t('loginTitle'), signup: t('signupTitle'), forgot: t('forgot'), recover: t('setPassword') }[mode];
  const button = { login: t('login'), signup: t('signup'), forgot: t('sendReset'), recover: t('setPassword') }[mode];

  return (
    <div className="min-h-screen flex flex-col items-center py-0 sm:py-6 px-0 sm:px-4">
      <div className="w-full max-w-[400px] bg-white sm:rounded-3xl shadow-xl border border-slate-200 p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h1 className="font-bold text-lg text-slate-900">{title}</h1>
          <button type="button" onClick={() => setLang(lang === 'az' ? 'ru' : 'az')} className="px-2 py-1 rounded-lg bg-slate-100 text-xs font-bold">
            {lang === 'az' ? 'RU' : 'AZ'}
          </button>
        </div>
        {error && <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">{error}</div>}
        {info && <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800">{info}</div>}
        <form onSubmit={submit} className="space-y-3">
          {mode === 'signup' && (
            <>
              <input required value={clinicName} onChange={(e) => setClinicName(e.target.value)} placeholder={t('clinicNameF')} className={input} />
              <div className="grid grid-cols-2 gap-2">
                {[['dental', t('sectorDental')], ['beauty', t('sectorBeauty')]].map(([k, label]) => (
                  <button key={k} type="button" onClick={() => setSector(k)} className={`py-2 rounded-xl text-xs font-semibold border ${sector === k ? (k === 'dental' ? 'bg-teal-600' : 'bg-rose-600') + ' text-white border-transparent' : 'bg-white text-slate-600 border-slate-200'}`}>
                    {k === 'dental' ? '🦷 ' : '✨ '}{label}
                  </button>
                ))}
              </div>
              <input value={location} onChange={(e) => setLocation(e.target.value)} placeholder={t('address')} className={input} />
              <input type="tel" required value={whatsapp} onChange={(e) => setWhatsapp(e.target.value)} placeholder={t('waNumberF')} className={input} />
              <p className="text-[10px] text-slate-500 -mt-1">{t('waNumberHint')}</p>
            </>
          )}
          {mode !== 'recover' && (
            <input type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder={t('email')} className={input} />
          )}
          {mode !== 'forgot' && (
            <input
              type="password" required minLength={mode === 'login' ? undefined : 6}
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              value={password} onChange={(e) => setPassword(e.target.value)}
              placeholder={mode === 'login' ? t('password') : t('newPassword')} className={input}
            />
          )}
          <button type="submit" disabled={busy} className="w-full py-3 rounded-xl bg-slate-900 text-white font-bold text-sm disabled:opacity-50">{button}</button>
        </form>
        {mode !== 'recover' && (
          <div className="flex flex-col items-center gap-1.5 text-xs">
            {mode === 'login' ? (
              <>
                <button type="button" onClick={() => { setMode('signup'); setError(''); setInfo(''); }} className="text-teal-700 font-semibold">{t('noAccount')}</button>
                <button type="button" onClick={() => { setMode('forgot'); setError(''); setInfo(''); }} className="text-slate-500">{t('forgot')}</button>
              </>
            ) : (
              <button type="button" onClick={() => { setMode('login'); setError(''); setInfo(''); }} className="text-teal-700 font-semibold">{t('haveAccount')}</button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
