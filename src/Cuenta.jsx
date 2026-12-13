import { useEffect, useState } from 'react';
import { supabase } from './nube';
import { filtrarNombre, nombreValido } from './validacion';
import { perfilIncompleto, proximoCambioRol } from './perfiles';
import { mensajeAuth } from './authMensajes';
import { leerDiscapacidades, guardarDiscapacidades, cambiarSeleccionVisual } from './discapacidades';

function LogoGoogle() {
  return <svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20"><path fill="#4285f4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.19 3.32v2.77h3.56c2.08-1.92 3.27-4.75 3.27-8.1Z"/><path fill="#34a853" d="M12 23c2.97 0 5.46-.98 7.28-2.65l-3.56-2.77c-.99.66-2.25 1.06-3.72 1.06-2.87 0-5.3-1.94-6.17-4.54H2.15v2.84A11 11 0 0 0 12 23Z"/><path fill="#fbbc05" d="M5.83 14.1a6.6 6.6 0 0 1 0-4.2V7.06H2.15a11 11 0 0 0 0 9.88l3.68-2.84Z"/><path fill="#ea4335" d="M12 5.36c1.62 0 3.07.56 4.22 1.64l3.16-3.16A10.63 10.63 0 0 0 12 1a11 11 0 0 0-9.85 6.06L5.83 9.9c.87-2.6 3.3-4.54 6.17-4.54Z"/></svg>;
}

function LogoGitHub() {
  return <svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20" fill="currentColor"><path d="M12 .7a11.3 11.3 0 0 0-3.57 22.02c.56.1.77-.24.77-.54v-2.1c-3.14.68-3.8-1.33-3.8-1.33-.51-1.3-1.25-1.65-1.25-1.65-1.03-.7.08-.69.08-.69 1.13.08 1.72 1.16 1.72 1.16 1.01 1.72 2.64 1.22 3.28.93.1-.72.4-1.22.72-1.5-2.51-.29-5.15-1.26-5.15-5.58 0-1.23.44-2.23 1.16-3.02-.12-.29-.5-1.44.11-3 0 0 .95-.3 3.11 1.15A10.8 10.8 0 0 1 12 6.17c.96 0 1.92.13 2.82.38 2.15-1.46 3.1-1.16 3.1-1.16.62 1.57.24 2.72.12 3.01.72.79 1.16 1.79 1.16 3.02 0 4.33-2.65 5.28-5.17 5.56.41.35.77 1.04.77 2.1v3.1c0 .3.2.65.78.54A11.3 11.3 0 0 0 12 .7Z"/></svg>;
}

export default function Cuenta({ session, recovery, onRecoveryDone, onChange, target, setTarget, preferences, onboarding = false, initialMode = 'login', onAuthenticated = () => {} }) {
  const [mode, setMode] = useState(initialMode);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [profile, setProfile] = useState({ nombre: '', apellido: '', rol: '', discapacidad: 'No especificada', acceso: 'Por definir', apoyo: '', habla: null });
  const [savedProfile, setSavedProfile] = useState(null);
  const [editingProfile, setEditingProfile] = useState(false);
  const [profileStatus, setProfileStatus] = useState('');
  const [discapacidadEditada, setDiscapacidadEditada] = useState(false);
  const [visualPendiente, setVisualPendiente] = useState(false);
  const [currentTime, setCurrentTime] = useState(() => Date.now());
  const [supporter, setSupporter] = useState('');
  const [copyStatus, setCopyStatus] = useState('');
  const [links, setLinks] = useState([]);
  const [supportNames, setSupportNames] = useState({});
  const [historyAccess, setHistoryAccess] = useState(null);
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false);
  const [profileReady, setProfileReady] = useState(false);
  const userId = session?.user?.id;
  const nextRoleChange = proximoCambioRol(savedProfile?.rol_cambiado_en);
  const roleLocked = Boolean(nextRoleChange && nextRoleChange.getTime() > currentTime);
  const opcionesPerfil = leerDiscapacidades(profile.discapacidad);
  const opcionesVisuales = opcionesPerfil.filter(item => ['Visual', 'Baja visión', 'Ceguera'].includes(item));
  const visualActivo = visualPendiente || opcionesVisuales.length > 0;
  const valorVisual = opcionesVisuales.length > 1 ? 'anteriores' : opcionesVisuales[0] || '';

  async function copyId() {
    try {
      await navigator.clipboard.writeText(userId);
      setCopyStatus('Código copiado.');
    } catch {
      setCopyStatus('No se pudo copiar. Selecciona el código y cópialo manualmente.');
    }
  }

  async function writeProfile(value) {
    const { data, error } = await supabase.from('vp_profiles').select('user_id').eq('user_id', userId).maybeSingle();
    if (error) return false;
    const result = data ? await supabase.from('vp_profiles').update(value).eq('user_id', userId).select('user_id').maybeSingle() : await supabase.from('vp_profiles').insert({ ...value, user_id: userId }).select('user_id').maybeSingle();
    return !result.error && !!result.data;
  }

  async function auth(event) {
    event.preventDefault(); setBusy(true); setStatus('');
    let error;
    if (recovery) { ({ error } = await supabase.auth.updateUser({ password })); if (!error) { onRecoveryDone(); setPassword(''); setStatus('Contraseña actualizada.'); } }
    else if (mode === 'register') { const result = await supabase.auth.signUp({ email, password, options: { emailRedirectTo: `${window.location.origin}/cuenta` } }); error = result.error; if (!error && result.data.session) onAuthenticated(); else if (!error) setStatus('Si recibes un correo de confirmación, ábrelo e inicia sesión. Después completarás tu perfil.'); }
    else if (mode === 'reset') { ({ error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${window.location.origin}/cuenta` })); if (!error) setStatus('Si existe una cuenta con ese correo, recibirás instrucciones.'); }
    else { const result = await supabase.auth.signInWithPassword({ email, password }); error = result.error; if (!error && result.data.session) { setPassword(''); onAuthenticated(); } else if (!error) setStatus('No se pudo iniciar la sesión. Inténtalo de nuevo.'); }
    if (error) setStatus(mensajeAuth(error));
    setBusy(false);
  }

  async function social(provider) {
    setBusy(true); setStatus('');
    try {
      const response = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/auth/v1/settings`, { headers: { apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY } });
      if (!response.ok) throw new Error('settings');
      const settings = await response.json();
      if (!settings.external?.[provider]) {
        setStatus(`El acceso con ${provider === 'google' ? 'Google' : 'GitHub'} aún no está configurado en Supabase.`);
      } else {
        try { sessionStorage.setItem('vozpropia-acceso-social', 'pendiente'); } catch { /* El evento de inicio de sesión sigue disponible. */ }
        const { error } = await supabase.auth.signInWithOAuth({ provider, options: { redirectTo: `${window.location.origin}/cuenta` } });
        if (error) { try { sessionStorage.removeItem('vozpropia-acceso-social'); } catch { /* Sin almacenamiento temporal. */ } setStatus('No se pudo iniciar sesión. Comprueba la conexión e inténtalo de nuevo.'); }
      }
    } catch { try { sessionStorage.removeItem('vozpropia-acceso-social'); } catch { /* Sin almacenamiento temporal. */ } setStatus('No se pudo conectar con el servicio de acceso. Comprueba tu conexión.'); }
    setBusy(false);
  }

  useEffect(() => {
    if (!userId) return;
    let active = true;
    supabase.from('vp_profiles').select('*').eq('user_id', userId).maybeSingle().then(({ data, error }) => { if (!active) return; if (error) setStatus('No se pudo cargar el perfil. Usa «Reintentar carga del perfil».'); else { if (data) { setProfile(data); setSavedProfile(data); setEditingProfile(perfilIncompleto(data)); } else setEditingProfile(true); setProfileReady(true); } });
    supabase.from('vp_support').select('owner_id,supporter_id,created_at').then(({ data, error }) => { if (active && !error) setLinks(data); });
    supabase.rpc('vp_nombres_apoyo').then(({ data, error }) => { if (active) setSupportNames(error ? {} : Object.fromEntries(data.map(person => [person.user_id, `${person.nombre} ${person.apellido}`.trim()]))); }).catch(() => { if (active) setSupportNames({}); });
    supabase.from('vp_history_access').select('owner_id,supporter_id').then(({ data, error }) => { if (active && !error) setHistoryAccess(data); });
    return () => { active = false; };
  }, [userId]);

  useEffect(() => {
    if (!userId) return;
    let active = true;
    async function refreshSharedProfiles() {
      try {
        const [relations, names] = await Promise.all([
          supabase.from('vp_support').select('owner_id,supporter_id,created_at'),
          supabase.rpc('vp_nombres_apoyo')
        ]);
        if (!active) return;
        if (!relations.error) setLinks(relations.data);
        setSupportNames(names.error ? {} : Object.fromEntries(names.data.map(person => [person.user_id, `${person.nombre} ${person.apellido}`.trim()])));
      } catch { if (active) setSupportNames({}); }
    }
    const timer = setInterval(refreshSharedProfiles, 15000);
    window.addEventListener('focus', refreshSharedProfiles);
    return () => { active = false; clearInterval(timer); window.removeEventListener('focus', refreshSharedProfiles); };
  }, [userId]);

  async function loadProfile() {
    const { data, error } = await supabase.from('vp_profiles').select('*').eq('user_id', session.user.id).maybeSingle();
    if (error) { setStatus('No se pudo cargar el perfil.'); return false; }
    if (data) { setProfile(data); setSavedProfile(data); setEditingProfile(perfilIncompleto(data)); } else setEditingProfile(true); setProfileReady(true); return true;
  }
  async function saveProfile(event) {
    event.preventDefault();
    if (!nombreValido(profile.nombre) || !nombreValido(profile.apellido)) { setProfileStatus('Escribe nombre y apellido válidos con letras, espacios o apóstrofes.'); return; }
    const opciones = leerDiscapacidades(profile.discapacidad);
    if (profile.rol === 'Persona usuaria del comunicador' && visualPendiente && !opcionesVisuales.length) { setProfileStatus('Selecciona una opción para la discapacidad visual.'); return; }
    if (profile.rol === 'Persona usuaria del comunicador' && !opciones.length) { setProfileStatus('Selecciona al menos una discapacidad.'); return; }
    if (profile.rol === 'Persona usuaria del comunicador' && opciones.includes('Del habla') && !['No hablo', 'Hablo con dificultad'].includes(profile.habla)) { setProfileStatus('Indica cómo te comunicas verbalmente.'); return; }
    const aplicarVista = profile.rol === 'Persona usuaria del comunicador' && (discapacidadEditada || profile.habla !== savedProfile?.habla || (target === userId && Array.isArray(preferences?.accessibility?.vistaComunicador?.categorias) === false && opciones.length > 0));
    if (!window.confirm(`¿Confirmas que deseas guardar tu perfil? El tipo de perfil solo puede cambiarse una vez cada seis meses.${aplicarVista ? ' Se aplicará el tablero correspondiente y se reemplazarán los ajustes automáticos de presentación y accesibilidad.' : ''}`)) return;
    setBusy(true); setProfileStatus('');
    const { user_id: _user_id, rol_cambiado_en: _rol_cambiado_en, ...fields } = profile;
    if (profile.rol !== 'Persona usuaria del comunicador') { fields.discapacidad = savedProfile?.discapacidad ?? 'No especificada'; fields.habla = savedProfile?.habla ?? null; }
    try {
      const ok = aplicarVista
        ? !(await supabase.rpc('vp_guardar_perfil_personalizado', { datos: fields })).error
        : await writeProfile(fields);
      if (ok) { const loaded = await loadProfile(); if (loaded) { setDiscapacidadEditada(false); setVisualPendiente(false); setEditingProfile(false); onChange(); } setProfileStatus(loaded ? 'Perfil guardado correctamente.' : 'Perfil guardado, pero no se pudo volver a cargar. Revisa la conexión e inténtalo de nuevo.'); }
      else setProfileStatus('No se pudo guardar el perfil. Comprueba la conexión y, si cambiaste el tipo, verifica que hayan pasado seis meses desde el último cambio.');
    } catch { setProfileStatus('No se pudo guardar el perfil. Comprueba tu conexión e inténtalo de nuevo.'); }
    setBusy(false);
  }
  async function signOut() {
    const { error } = await supabase.auth.signOut();
    if (error) setStatus('No se pudo cerrar la sesión. Comprueba tu conexión e inténtalo de nuevo.');
  }
  async function refreshLinks() {
    const names = await supabase.rpc('vp_nombres_apoyo');
    setSupportNames(names.error ? {} : Object.fromEntries(names.data.map(person => [person.user_id, `${person.nombre} ${person.apellido}`.trim()])));
    const { data, error } = await supabase.from('vp_support').select('owner_id,supporter_id,created_at');
    if (error) setStatus('No se pudieron cargar las autorizaciones.'); else setLinks(data);
    const result = await supabase.from('vp_history_access').select('owner_id,supporter_id');
    if (result.error) setStatus('No se pudieron cargar los permisos de historial.'); else setHistoryAccess(result.data);
    if (result.error) setHistoryAccess(null);
  }
  async function toggleHistory(id, granted) {
    if (!window.confirm(granted ? '¿Revocar la lectura del historial?' : '¿Permitir que esta cuenta lea tu historial? No podrá modificarlo.')) return;
    setBusy(true);
    const query = supabase.from('vp_history_access');
    const result = granted ? await query.delete().eq('owner_id', userId).eq('supporter_id', id).select('supporter_id').maybeSingle() : await query.insert({ owner_id: userId, supporter_id: id }).select('supporter_id').maybeSingle();
    if (result.error || !result.data) setStatus('No se pudo cambiar el permiso de historial.');
    else { await refreshLinks(); setStatus(granted ? 'Lectura del historial revocada.' : 'Lectura del historial autorizada.'); }
    setBusy(false);
  }
  async function grant(event) {
    event.preventDefault();
    if (!window.confirm('Confirma que el código pertenece a una persona que conoces y en quien confías. ¿Autorizarla para modificar tus ajustes y tablero?')) return;
    setBusy(true);
    const { error } = await supabase.from('vp_support').insert({ owner_id: session.user.id, supporter_id: supporter.trim() });
    setStatus(error ? 'No se pudo autorizar. Comprueba la conexión, el código y que ambas cuentas tengan perfiles completos; la otra cuenta debe tener perfil de apoyo.' : 'Cuenta de apoyo autorizada.');
    if (!error) { setSupporter(''); await refreshLinks(); } setBusy(false);
  }
  async function revoke(id) {
    if (!window.confirm('¿Revocar el acceso de esta cuenta de apoyo?')) return;
    const { error } = await supabase.from('vp_support').delete().eq('owner_id', session.user.id).eq('supporter_id', id);
    if (error) setStatus('No se pudo revocar el acceso.'); else { setStatus('Acceso revocado.'); await refreshLinks(); }
  }

  if (!supabase) return <section className="wrap page-content"><h1>Cuenta</h1><p>Falta configurar la conexión con Supabase.</p></section>;
  if (!session || recovery) return <section className="wrap page-content"><div className="form-card account-card"><h1>{recovery ? 'Nueva contraseña' : mode === 'register' ? 'Crear cuenta' : mode === 'reset' ? 'Recuperar contraseña' : 'Iniciar sesión'}</h1>{mode === 'register' && !recovery && <p>Primero crea tu cuenta. Después de iniciar sesión, completarás tu perfil antes de entrar al comunicador.</p>}<form onSubmit={auth} className="voice-form">{!recovery && <><label htmlFor="correo">Correo electrónico</label><input id="correo" type="email" value={email} autoComplete="email" required onChange={e => setEmail(e.target.value)} /></>}{(recovery || mode !== 'reset') && <><label htmlFor="clave">Contraseña</label><input id="clave" type="password" value={password} minLength={6} autoComplete={mode === 'register' || recovery ? 'new-password' : 'current-password'} required onChange={e => setPassword(e.target.value)} /></>}<button className="button primary" disabled={busy} type="submit">{recovery ? 'Actualizar contraseña' : mode === 'reset' ? 'Enviar instrucciones' : mode === 'register' ? 'Crear cuenta' : 'Entrar'}</button></form>{!recovery && mode !== 'reset' && <div className="message-actions social-actions"><button type="button" className="button secondary" disabled={busy} onClick={() => social('google')}><LogoGoogle />Continuar con Google</button><details><summary>Otras formas de acceso</summary><button type="button" className="button secondary" disabled={busy} onClick={() => social('github')}><LogoGitHub />Continuar con GitHub</button></details></div>}<p role="status">{status}</p>{!recovery && <div className="message-actions">{mode !== 'login' && <button type="button" className="button secondary" onClick={() => { setMode('login'); setStatus(''); }}>Volver a iniciar sesión</button>}{mode !== 'register' && <button type="button" className="button secondary" onClick={() => { setMode('register'); setStatus(''); }}>Crear cuenta</button>}{mode !== 'reset' && <button type="button" className="button secondary" onClick={() => { setMode('reset'); setStatus(''); }}>Olvidé mi contraseña</button>}</div>}</div></section>;
  return <section className="wrap page-content"><div className="account-heading"><div><h1>Mi cuenta</h1><p>{session.user.email}</p></div><button className="button secondary" type="button" onClick={signOut}>Cerrar sesión</button></div><p role="status" aria-live="polite">{status}</p>
    <div className={`account-grid${onboarding ? ' onboarding-grid' : ''}`}><section className="form-card account-profile">
      <div className="section-heading"><div><h2>{onboarding ? 'Completa tu perfil' : 'Mi perfil'}</h2><p>{onboarding ? 'Al guardar tus datos podrás entrar al comunicador.' : 'Completa tus datos y preferencias de comunicación.'}</p></div></div>
      {!profileReady && <button className="button secondary" type="button" onClick={loadProfile}>Reintentar carga del perfil</button>}
      <form onSubmit={saveProfile}>
        <fieldset disabled={!profileReady || !editingProfile}>
          <legend><span className="legend-icon personal" aria-hidden="true">●</span> Datos del usuario</legend>
          <p className="field-hint">Los campos marcados con * son obligatorios.</p>
          <div className="fields two-columns">
            <div className="field"><label htmlFor="p-nombre">Nombre *</label><input id="p-nombre" required maxLength="80" autoComplete="given-name" placeholder="Ej. Alex" value={profile.nombre} onChange={e => setProfile({...profile,nombre:filtrarNombre(e.target.value)})}/><span className="field-hint">Usa letras, espacios o apóstrofes.</span></div>
            <div className="field"><label htmlFor="p-apellido">Apellido *</label><input id="p-apellido" required maxLength="80" autoComplete="family-name" placeholder="Ej. García" value={profile.apellido} onChange={e => setProfile({...profile,apellido:filtrarNombre(e.target.value)})}/></div>
            <div className="field"><label htmlFor="p-rol">Perfil de usuario *</label><select id="p-rol" required disabled={roleLocked} value={profile.rol} onChange={e => setProfile({...profile,rol:e.target.value})}><option value="">Selecciona un perfil</option><option>Persona usuaria del comunicador</option><option>Familiar o cuidador de apoyo</option><option>Profesional de apoyo en comunicación</option></select><p className="field-hint">El tipo de perfil es una declaración personal, no verifica identidad ni profesión. Puede cambiarse una vez cada seis meses.</p>{profile.rol_cambiado_en && <p className="field-hint">Próximo cambio de tipo disponible: {proximoCambioRol(profile.rol_cambiado_en)?.toLocaleDateString('es-EC')}. Si ya pasó esta fecha, puedes cambiarlo.</p>}<details><summary>¿Qué significa cada perfil?</summary><p><strong>Persona usuaria:</strong> utiliza el comunicador para expresarse.</p><p><strong>Familiar o cuidador:</strong> brinda apoyo respetando sus preferencias.</p><p><strong>Profesional:</strong> orienta y apoya la comunicación.</p></details></div>
          </div>
          {profile.rol === 'Persona usuaria del comunicador' && <div className="profile-communication"><h3><span className="legend-icon communication" aria-hidden="true">✦</span> Comunicación y accesibilidad</h3>
            <div className="fields two-columns">
              <fieldset className="field"><legend>Discapacidad * (puedes elegir varias)</legend>
                {!discapacidadEditada && profile.discapacidad && !profile.discapacidad.startsWith('[') && profile.discapacidad !== 'No especificada' && <p>Dato guardado anteriormente: {profile.discapacidad}. Se conservará hasta que elijas nuevas opciones.</p>}
                {[...new Set(['Del habla', 'Movilidad reducida', ...leerDiscapacidades(savedProfile?.discapacidad).filter(item => ['Cognitiva', 'TDAH', 'Auditiva'].includes(item))])].map(item => <label key={item}><input type="checkbox" checked={opcionesPerfil.includes(item)} onChange={e => { setProfile({...profile, discapacidad: guardarDiscapacidades(e.target.checked ? [...opcionesPerfil, item] : opcionesPerfil.filter(value => value !== item))}); setDiscapacidadEditada(true); }} /> {item}</label>)}
                <label><input type="checkbox" checked={visualActivo} onChange={e => { if (e.target.checked) setVisualPendiente(true); else { setProfile({...profile, discapacidad: guardarDiscapacidades(cambiarSeleccionVisual(opcionesPerfil, ''))}); setVisualPendiente(false); setDiscapacidadEditada(true); } }} /> Visual</label>
                <p className="field-hint">Selecciona al menos una. El tablero se adaptará; tus categorías personales seguirán visibles. Solo el apoyo autorizado podrá editarlas.</p>
              </fieldset>
              {visualActivo && <div className="field"><label htmlFor="p-visual">¿Qué opción describe tu visión? *</label><select id="p-visual" required value={valorVisual} onChange={e => { setProfile({...profile, discapacidad: guardarDiscapacidades(cambiarSeleccionVisual(opcionesPerfil, e.target.value))}); setVisualPendiente(false); setDiscapacidadEditada(true); }}><option value="">Selecciona una opción</option>{valorVisual === 'Visual' && <option value="Visual">Selección visual anterior</option>}{valorVisual === 'anteriores' && <option value="anteriores">Selecciones visuales anteriores</option>}<option value="Baja visión">Baja visión</option><option value="Ceguera">Ceguera</option></select><p className="field-hint">Para baja visión se sugieren tamaño y contraste ajustables. Para ceguera se facilita el uso con teclado y lector de pantalla.</p></div>}
              {leerDiscapacidades(profile.discapacidad).includes('Del habla') && <div className="field"><label htmlFor="p-habla">¿Cómo te comunicas verbalmente? *</label><select id="p-habla" required value={profile.habla || ''} onChange={e => setProfile({...profile, habla:e.target.value})}><option value="">Selecciona una opción</option><option>No hablo</option><option>Hablo con dificultad</option></select><p className="field-hint">Esta respuesta no es un diagnóstico médico.</p></div>}
            </div>
          </div>}
          {editingProfile && <div className="message-actions"><button className="button primary" type="submit" disabled={busy}>Guardar perfil</button>{savedProfile && !onboarding && <button className="button secondary" type="button" disabled={busy} onClick={() => { setProfile(savedProfile); setDiscapacidadEditada(false); setVisualPendiente(false); setEditingProfile(false); setProfileStatus('Cambios descartados.'); }}>Cancelar</button>}</div>}
        </fieldset>
      </form>
      {profileReady && !editingProfile && <button className="button secondary" type="button" onClick={() => { setCurrentTime(Date.now()); setEditingProfile(true); setProfileStatus(''); }}>Editar perfil</button>}
      <p className={profileStatus ? "profile-feedback" : ""} role="status" aria-live="polite">{profileStatus}</p>
    </section>
    <section className="form-card" hidden={onboarding}><h2>Apoyo autorizado</h2><p>Ambas cuentas deben guardar nombre, apellido y tipo de perfil. La cuenta de apoyo debe declarar ser familiar, cuidadora o profesional; esto no verifica su identidad ni sus credenciales.</p><ol><li>La persona de apoyo comparte su código contigo.</li><li>Confirma que conoces a la persona y autoriza su cuenta para ayudarte con ajustes y tablero.</li><li>Si deseas compartir el historial, autoriza su lectura por separado. Podrás revocar cualquiera de los permisos.</li></ol><details className="account-code"><summary>Mostrar mi código de apoyo</summary><p>Compártelo con la persona que te autorizará como apoyo.</p><code>{session.user.id}</code><button className="button secondary" type="button" onClick={copyId}>Copiar código</button><p role="status">{copyStatus}</p></details><form onSubmit={grant} className="voice-form"><label htmlFor="support-id">Identificador de la cuenta de apoyo</label><input id="support-id" required value={supporter} onChange={e => setSupporter(e.target.value)} /><button className="button primary" disabled={busy}>Autorizar apoyo</button></form><p>La autorización permite modificar ajustes y vocabulario; no concede acceso al historial.</p><button className="button secondary" type="button" onClick={refreshLinks}>Consultar autorizaciones</button>{links.filter(x => x.owner_id === session.user.id).map(x => <div className="support-entry" key={x.supporter_id}><p>Cuenta de apoyo: {supportNames[x.supporter_id] || 'Nombre no disponible'}</p><p>Historial: {historyAccess === null ? 'no se pudo comprobar' : historyAccess.some(a => a.owner_id === userId && a.supporter_id === x.supporter_id) ? 'lectura autorizada' : 'sin lectura autorizada'}</p><div className="support-actions"><button className="button secondary" type="button" disabled={busy || historyAccess === null} onClick={() => toggleHistory(x.supporter_id, historyAccess?.some(a => a.owner_id === userId && a.supporter_id === x.supporter_id))}>{historyAccess?.some(a => a.owner_id === userId && a.supporter_id === x.supporter_id) ? "Revocar lectura del historial" : "Autorizar lectura del historial"}</button> <button className="button secondary" type="button" disabled={busy} onClick={() => revoke(x.supporter_id)}>Revocar apoyo</button></div></div>)}<label className="account-label" htmlFor="target-user">Preferencias que estás configurando</label><select id="target-user" value={target} onChange={e => { if (e.target.value !== target && window.confirm('Cambiar de perfil descartará el mensaje en construcción. ¿Continuar?')) setTarget(e.target.value); }}><option value={session.user.id}>Mi cuenta</option>{links.filter(x => x.supporter_id === session.user.id).map(x => <option key={x.owner_id} value={x.owner_id}>{supportNames[x.owner_id] || 'Perfil autorizado (nombre no disponible)'}</option>)}</select><p className="field-hint">Pulsa «Consultar autorizaciones» para actualizar los perfiles compartidos.</p></section>
    </div>
  </section>;
}
