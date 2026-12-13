import { useEffect, useRef, useState } from 'react';
import Cuenta from './Cuenta';
import Invitado from './Invitado.jsx';
import { ajustesInvitado, leerInvitado, guardarInvitado, claveInvitado } from './invitado';
import { olvidarPreferenciaGuia } from './preferenciaGuia';
import { perfilIncompleto } from './perfiles.js';
import { supabase, guardarPreferencia } from './nube';
import { BrowserRouter, NavLink, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import Comunicador from './Comunicador';
import Accesibilidad from './Accesibilidad';
import './styles.css';

function Inicio({ autenticado, onGuest }) {
  return <section className="intro wrap" aria-labelledby="titulo">
    <div className="intro-copy"><p className="eyebrow">Comunicación aumentativa y alternativa</p>
      <h1 id="titulo"><span>Tu voz,</span><br />tus decisiones.</h1>
      <p>Construye mensajes con palabras y pictogramas, y compártelos con tu propia voz.</p>
      <div className="intro-links">{autenticado ? <NavLink className="button primary" to="/comunicador">Abrir comunicador</NavLink> : <><NavLink className="button primary" to="/cuenta">Iniciar sesión</NavLink><NavLink className="button secondary" to="/cuenta?registro=1">Crear cuenta</NavLink><button className="button secondary" type="button" onClick={onGuest}>Entrar como invitado</button></>}</div>
    </div>
  </section>;
}

function Ayuda() {
  return <section className="wrap page-content" aria-labelledby="ayuda-titulo"><h1 id="ayuda-titulo">Ayuda para usar VozPropia</h1><div className="form-card"><h2>Crear y decir un mensaje</h2><p>En el comunicador, selecciona pictogramas o escribe. Revisa el texto y pulsa «Reproducir mensaje» cuando quieras decirlo. Puedes detener la voz o corregir el mensaje.</p><h2>Ajustes de accesibilidad</h2><p>Abre el botón flotante de accesibilidad para probar contraste, tamaño, espaciado y controles. Guarda los cambios o cancélalos para volver atrás.</p><h2>Recorrido automático y pulsador</h2><p>Abre «Recorrido automático», elige el tiempo y el orden, e inicia el recorrido. Selecciona la opción resaltada con el botón correspondiente. Un pulsador configurado para Espacio o Intro puede usarse tras comprobarlo en tu dispositivo.</p><h2>Apoyo y privacidad</h2><p>El apoyo compartido requiere una cuenta. En Cuenta puedes autorizar o revocar una cuenta de apoyo. El apoyo autorizado puede modificar ajustes y vocabulario; la persona usuaria decide cuándo reproducir su mensaje. Los perfiles locales son visibles para quien use el navegador.</p><h2>Si algo falla</h2><p>Si la voz no está disponible, conserva y revisa el texto. Si falla un guardado, mantén abierta la página y vuelve a intentarlo. Las frases de ayuda no contactan servicios de emergencia.</p></div></section>;
}

function Paginas() {
  const location = useLocation();
  const navigate = useNavigate();
  const [session, setSession] = useState(null);
  const [guestData, setGuestData] = useState(() => { try { return leerInvitado(window.sessionStorage); } catch { return null; } });
  const guestRef = useRef(guestData);
  const [guestSetup, setGuestSetup] = useState(false);
  const [guestWarning, setGuestWarning] = useState('');
  const [authReady, setAuthReady] = useState(!supabase);
  const [authError, setAuthError] = useState('');
  const [authRetry, setAuthRetry] = useState(0);
  const [recovery, setRecovery] = useState(false);
  const [target, setTarget] = useState('');
  const [remote, setRemote] = useState(null);
  const [remoteError, setRemoteError] = useState('');
  const [remoteRetry, setRemoteRetry] = useState(0);
  const [revision, setRevision] = useState(0);
  const [supportNotice, setSupportNotice] = useState('');
  const [offline, setOffline] = useState(false);
  const [profileNotice, setProfileNotice] = useState(null);
  const previousUser = useRef(null);
  const userId = session?.user?.id;

  useEffect(() => {
    if (!supabase) return;
    let active = true;
    supabase.auth.getSession().then(({ data, error }) => {
      if (!active) return;
      if (error) setAuthError('No se pudo comprobar la sesión. Revisa tu conexión e inténtalo de nuevo.');
      else { setSession(data.session); setTarget(current => current || data.session?.user.id || ''); }
      setAuthReady(true);
    }).catch(() => {
      if (active) { setAuthError('No se pudo comprobar la sesión. Revisa tu conexión e inténtalo de nuevo.'); setAuthReady(true); }
    });
    const { data: listener } = supabase.auth.onAuthStateChange((event, next) => {
      if (!active) return;
      setSession(next); setTarget(current => event === 'SIGNED_OUT' ? '' : current || next?.user.id || '');
      if (event === 'SIGNED_OUT') { previousUser.current = null; setOffline(false); setRecovery(false); }
      if (event === 'PASSWORD_RECOVERY') setRecovery(true);
      if (event === 'SIGNED_IN' && next?.user && previousUser.current !== next.user.id && !window.location.hash.includes('type=recovery')) navigate('/comunicador', { replace: true });
      if (next?.user) previousUser.current = next.user.id;
    });
    return () => { active = false; listener.subscription.unsubscribe(); };
  }, [authRetry, navigate]);

  useEffect(() => {
    if (!userId || recovery || guestData || guestSetup) return;
    try {
      if (sessionStorage.getItem('vozpropia-acceso-social') === 'pendiente') {
        sessionStorage.removeItem('vozpropia-acceso-social');
        navigate('/comunicador', { replace: true });
      }
    } catch { /* El inicio de sesión normal sigue disponible. */ }
  }, [userId, recovery, guestData, guestSetup, navigate]);

  useEffect(() => {
    if (!userId || !target) return;
    let active = true;
    async function load() {
      setRemote(current => current?.owner_id === target ? current : null); setRemoteError('');
      const own = target === userId;
      let result;
      try { result = await supabase.from('vp_preferences').select('owner_id,accessibility,voice,vocabulary').eq('owner_id', target).maybeSingle(); }
      catch { if (active) setRemoteError('No se pudieron cargar las preferencias. Revisa tu conexión o autorización.'); return; }
      if (!result.error && !result.data && own) {
        const created = await supabase.from('vp_preferences').insert({ owner_id: target }).select('owner_id,accessibility,voice,vocabulary').single();
        if (created.error?.code === '23505') result = await supabase.from('vp_preferences').select('owner_id,accessibility,voice,vocabulary').eq('owner_id', target).maybeSingle();
        else result = created;
      }
      if (!active) return;
      if (result.error || !result.data) { setRemoteError('No se pudieron cargar las preferencias. Revisa tu conexión o autorización.'); return; }
      setRemote(result.data);
    }
    load();
    return () => { active = false; };
  }, [userId, target, revision, remoteRetry]);

  useEffect(() => {
    if (!userId || !target || target === userId) return;
    let active = true;
    async function verify() {
      const { data, error } = await supabase.from('vp_support').select('owner_id').eq('owner_id', target).eq('supporter_id', userId).maybeSingle();
      if (active && !error && !data) { setTarget(userId); setSupportNotice('El acceso al perfil compartido terminó. Volviste a tu cuenta.'); }
    }
    verify();
    const timer = window.setInterval(verify, 10000);
    window.addEventListener('focus', verify);
    return () => { active = false; window.clearInterval(timer); window.removeEventListener('focus', verify); };
  }, [userId, target]);

  useEffect(() => {
    if (!userId) return;
    let active = true;
    supabase.from('vp_profiles').select('nombre,apellido,rol,discapacidad,habla').eq('user_id', userId).maybeSingle()
      .then(({ data, error }) => {
        if (active) setProfileNotice({ userId, revision, error: Boolean(error), incomplete: perfilIncompleto(data, error) });
      }).catch(() => { if (active) setProfileNotice({ userId, revision, error: true }); });
    return () => { active = false; };
  }, [userId, revision]);

  function saveGuestData(next) {
    guestRef.current = next;
    setGuestData(next);
    let saved = false;
    try { saved = guardarInvitado(window.sessionStorage, next); } catch { /* La sesión permanece en memoria. */ }
    setGuestWarning(saved ? '' : 'No se pudo conservar esta sesión al recargar la página. Puedes seguir usándola mientras permanezca abierta.');
    return true;
  }
  async function saveGuest(field, value) {
    if (!guestRef.current) return false;
    return saveGuestData({ ...guestRef.current, [field]: value });
  }
  function closeGuest() {
    if (!window.confirm('¿Salir del modo invitado? Se borrarán el perfil y todos los datos de esta sesión.')) return;
    try { window.sessionStorage.removeItem('vozpropia-guia-voz:invitado'); window.sessionStorage.removeItem(claveInvitado); }
    catch { setGuestWarning('No se pudieron borrar los datos temporales. Revisa la configuración del navegador e inténtalo de nuevo.'); return; }
    olvidarPreferenciaGuia('invitado'); guestRef.current = null; setGuestData(null); setGuestSetup(false); setGuestWarning(''); navigate('/', { replace: true });
  }

  async function saveCloud(field, value) {
    if (!remote || !session || remote.owner_id !== target) return false;
    const ok = await guardarPreferencia(target, field, value);
    if (ok) setRemote(current => current?.owner_id === target ? { ...current, [field]: value } : current);
    return ok;
  }
  const guestCloud = guestData ? { ...guestData, guest: true, save: saveGuest } : null;
  const cloud = session && remote && remote.owner_id === target ? { ...remote, supportMode: remote.owner_id !== userId, save: saveCloud } : null;

  return (
    <>
  <a className="skip-link" href="#contenido">Ir al contenido principal</a>
  <header className="topbar">
    <NavLink className="brand" to={session && !guestData && !guestSetup ? "/inicio" : "/"} aria-label="VozPropia, inicio">
      <span className="brand-icon" aria-hidden="true"><svg viewBox="0 0 32 32" fill="none"><path d="M7 7h18v13H15l-5 4v-4H7V7Z" stroke="currentColor" strokeWidth="2.2" strokeLinejoin="round"/><circle cx="12" cy="13.5" r="1.3" fill="currentColor"/><circle cx="16" cy="13.5" r="1.3" fill="currentColor"/><circle cx="20" cy="13.5" r="1.3" fill="currentColor"/></svg></span><span>Voz<span className="brand-accent">Propia</span></span>
    </NavLink>
    {guestData && <nav className="header-nav" aria-label="Navegación principal"><NavLink to="/comunicador">Comunicador</NavLink><NavLink to="/ayuda">Ayuda</NavLink></nav>}
    {session && !guestData && !guestSetup && !recovery && profileNotice?.userId === userId && profileNotice.revision === revision && !profileNotice.error && !profileNotice.incomplete && <nav className="header-nav" aria-label="Navegación principal"><NavLink to="/inicio">Inicio</NavLink><NavLink to="/comunicador">Comunicador</NavLink><NavLink to="/cuenta">Cuenta</NavLink><NavLink to="/ayuda">Ayuda</NavLink></nav>}
  </header>

  <main id="contenido" tabIndex="-1">
    {!authReady ? <section className="wrap page-content" role="status">Comprobando sesión…</section> : authError ? <section className="wrap page-content" role="alert"><p>{authError}</p><button className="button secondary" type="button" onClick={() => { setAuthReady(false); setAuthError(''); setAuthRetry(value => value + 1); }}>Reintentar</button></section> : guestSetup ? <Invitado onCancel={() => setGuestSetup(false)} onSave={profile => { saveGuestData({ profile, accessibility: ajustesInvitado(profile.opciones, profile.habla), voice: {}, vocabulary: [], board: [], history: [] }); setGuestSetup(false); navigate('/comunicador', { replace: true }); }} /> : guestData ? <><div className="wrap notice"><p>Modo invitado: {guestData.profile.nombre}. Los datos se borrarán al salir y no se sincronizan con una cuenta.</p><button type="button" className="button secondary" onClick={closeGuest}>Salir del modo invitado</button></div>{guestWarning && <p className="wrap" role="alert">{guestWarning}</p>}{location.pathname === "/ayuda" && <Ayuda />}<div hidden={location.pathname === "/ayuda"}><Comunicador key="invitado" cloud={guestCloud} visible={location.pathname !== "/ayuda"} /></div></> : !session || recovery ? (!session && !recovery && ['/', '/inicio'].includes(location.pathname) ? <Inicio autenticado={false} onGuest={() => setGuestSetup(true)} /> : <Cuenta key={`${session?.user?.id || 'anon'}-${location.search}`} initialMode={new URLSearchParams(location.search).get('registro') === '1' ? 'register' : 'login'} onAuthenticated={() => navigate('/comunicador', { replace: true })} session={session} recovery={recovery} onRecoveryDone={() => setRecovery(false)} onChange={() => setRevision(value => value + 1)} target={target} setTarget={setTarget} preferences={remote} />) : profileNotice?.userId !== userId || profileNotice.revision !== revision ? <section className="wrap page-content" role="status">Comprobando perfil…</section> : profileNotice.error ? <section className="wrap page-content" role="alert"><p>No se pudo consultar tu perfil. Revisa la conexión.</p><button type="button" className="button secondary" onClick={() => setRevision(value => value + 1)}>Reintentar</button></section> : profileNotice.incomplete ? <Cuenta key={userId} session={session} onboarding recovery={false} onChange={() => { setRevision(value => value + 1); navigate('/comunicador', { replace: true }); }} target={target} setTarget={setTarget} preferences={remote} /> : <>
    {supportNotice && <p className="wrap notice" role="status">{supportNotice}</p>}
    {remoteError && cloud && <div className="wrap notice" role="alert"><p>No se pudo actualizar la conexión. El mensaje y los cambios que tienes abiertos se conservan; revisa la conexión antes de volver a guardar.</p><button type="button" className="button secondary" onClick={() => setRemoteRetry(value => value + 1)}>Reintentar conexión</button></div>}
    {offline && <div className="wrap notice" role="status"><p>Estás usando los datos de este navegador. No son los datos de tu cuenta y los cambios no se sincronizan automáticamente.</p><button type="button" className="button secondary" onClick={() => { if (window.confirm('Al volver a la cuenta, el mensaje en pantalla cambiará. ¿Continuar?')) { setOffline(false); setRevision(value => value + 1); } }}>Volver a intentar con mi cuenta</button></div>}
    {location.pathname === '/ayuda' ? <Ayuda /> : <Routes><Route path="/cuenta" element={<Cuenta key={session.user.id} session={session} recovery={recovery} onRecoveryDone={() => setRecovery(false)} onChange={() => setRevision(value => value + 1)} target={target} setTarget={setTarget} preferences={remote} />} /><Route path="/inicio" element={<Inicio autenticado onGuest={() => setGuestSetup(true)} />} /><Route path="/" element={<Navigate to="/comunicador" replace />} /><Route path="/usuarios" element={<Navigate to="/cuenta" replace />} /><Route path="/comunicador" element={null} /><Route path="*" element={<section className="wrap page-content"><h1>Página no encontrada</h1><NavLink to="/">Volver al inicio</NavLink></section>} /></Routes>}
    <div hidden={location.pathname !== "/comunicador"}>{authReady && (!session || cloud || offline) ? <Comunicador key={session && !offline ? target : 'local'} cloud={offline ? null : cloud} visible={location.pathname === "/comunicador"} /> : <div className="wrap page-content" role="status">{remoteError || 'Cargando preferencias…'} {remoteError && <><button type="button" onClick={() => setRemoteRetry(value => value + 1)}>Reintentar</button> {target === userId && <button type="button" onClick={() => setOffline(true)}>Usar datos locales de este navegador</button>}</>}</div>}</div>
    </>}
  </main>
  <footer className="wrap footer"><span><strong>VozPropia</strong> · Un espacio para cada voz</span></footer>
  {authReady && !guestSetup && <Accesibilidad key={guestData ? "invitado" : session && !offline ? `${target}-${cloud ? 'ready' : 'pending'}` : 'local'} cloud={guestData ? guestCloud : session && !offline ? cloud || { accessibility: {}, save: async () => false } : null} />}
    </>
  );
}

export default function App() { return <BrowserRouter><Paginas /></BrowserRouter>; }
