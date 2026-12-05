'use client';

import React, { useEffect, useState } from 'react';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { makeT } from '../lib/i18n';
import BookingPage from '../components/BookingPage';
import AuthScreen from '../components/AuthScreen';
import Dashboard from '../components/Dashboard';

// Yönləndirici:
//   /?c=<klinika>&book=1  -> müştəri randevu səhifəsi (giriş tələb etmir)
//   /                     -> giriş / qeydiyyat, sonra panel (master və ya klinika)
export default function HomePage() {
  const [lang, setLang] = useState('az');
  const [route, setRoute] = useState(null); // { bookingClinic } | { panel: true }
  const [session, setSession] = useState(undefined);
  const [profile, setProfile] = useState(undefined);
  const [recovery, setRecovery] = useState(false);
  const t = makeT(lang);

  useEffect(() => {
    const p = new URLSearchParams(window.location.search);
    const c = p.get('c');
    setRoute(c && p.has('book') ? { bookingClinic: c } : { panel: true });
  }, []);

  useEffect(() => {
    if (!isSupabaseConfigured || !route?.panel) return undefined;
    supabase.auth.getSession().then(({ data }) => setSession(data.session || null));
    const { data: sub } = supabase.auth.onAuthStateChange((event, s) => {
      if (event === 'PASSWORD_RECOVERY') setRecovery(true);
      setSession(s || null);
    });
    return () => sub.subscription.unsubscribe();
  }, [route]);

  useEffect(() => {
    if (!session) {
      setProfile(undefined);
      return;
    }
    supabase.from('profiles').select('id, role, clinic_id, email').eq('id', session.user.id).maybeSingle()
      .then(({ data }) => setProfile(data || null));
  }, [session]);

  async function signOut() {
    await supabase.auth.signOut();
    setProfile(undefined);
  }

  if (!isSupabaseConfigured) {
    return <div className="p-6 text-center text-sm text-amber-800">{t('envWarning')}</div>;
  }
  if (!route) return null;
  if (route.bookingClinic) {
    return <BookingPage clinicId={route.bookingClinic} lang={lang} setLang={setLang} />;
  }

  const loading = <div className="p-10 text-center text-xs text-slate-400">{t('loading')}</div>;
  if (session === undefined) return loading;
  if (!session || recovery) {
    return <AuthScreen lang={lang} setLang={setLang} recovery={recovery} onRecovered={() => setRecovery(false)} />;
  }
  if (profile === undefined) return loading;
  if (profile === null) {
    return (
      <div className="p-10 text-center space-y-3">
        <p className="text-sm text-slate-600">{t('noProfile')}</p>
        <button onClick={signOut} className="px-4 py-2 rounded-xl bg-slate-100 text-sm font-semibold">{t('logout')}</button>
      </div>
    );
  }
  return <Dashboard key={profile.id} profile={profile} email={session.user.email} lang={lang} setLang={setLang} onSignOut={signOut} />;
}
