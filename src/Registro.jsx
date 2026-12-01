import { useRef, useState } from 'react';
import { filtrarNombre, nombreValido } from './validacion.js';

export default function Registro({ draft, setDraft, editing, onSave, onCancel, status }) {
  const [errors, setErrors] = useState({});
  const nameRef = useRef(null);

  function update(event) {
    const { name, value } = event.target;
    const next = name === 'nombre' || name === 'apellido' ? (event.nativeEvent.isComposing ? value : filtrarNombre(value)) : value;
    setDraft(current => ({ ...current, [name]: next }));
    if (errors[name] && (name === 'rol' ? next : nombreValido(next))) setErrors(current => ({ ...current, [name]: '' }));
  }

  function submit(event) {
    event.preventDefault();
    const next = {
      nombre: !draft.nombre.trim() ? 'Escribe un nombre.' : !nombreValido(draft.nombre) ? 'Usa letras, espacios o apóstrofes.' : '',
      apellido: !draft.apellido.trim() ? 'Escribe un apellido.' : !nombreValido(draft.apellido) ? 'Usa letras, espacios o apóstrofes.' : '',
      rol: !draft.rol ? 'Selecciona un perfil de usuario.' : ''
    };
    setErrors(next);
    const first = Object.keys(next).find(key => next[key]);
    if (first) { document.getElementById(first).focus(); return; }
    if (onSave({ ...draft, nombre: draft.nombre.trim(), apellido: draft.apellido.trim(), apoyo: draft.apoyo.trim() })) {
      setErrors({});
      nameRef.current?.focus();
    }
  }

  function cancel() { setErrors({}); onCancel(); }

  return <section className="form-card" id="registro" aria-labelledby="registro-titulo">
    <div className="section-heading"><div><p className="section-kicker">Registro</p><h2 id="registro-titulo">{editing ? 'Editar perfil' : 'Crear un perfil'}</h2><p>Completa los datos y preferencias de la persona.</p></div><span className="heading-icon" aria-hidden="true">＋</span></div>
    <form id="registro-form" onSubmit={submit} noValidate>
      <fieldset><legend><span className="legend-icon personal" aria-hidden="true">●</span> Datos del usuario</legend><p className="field-hint">Los campos marcados con * son obligatorios.</p>
        <div className="fields two-columns">
          <div className="field"><label htmlFor="nombre">Nombre <span aria-hidden="true">*</span></label><input ref={nameRef} id="nombre" name="nombre" type="text" maxLength="80" autoComplete="given-name" required aria-invalid={Boolean(errors.nombre)} aria-describedby="nombre-ayuda nombre-error" placeholder="Ej. Alex" value={draft.nombre} onChange={update} onCompositionEnd={event => update({ target: { name: 'nombre', value: event.currentTarget.value }, nativeEvent: { isComposing: false } })} /><span id="nombre-ayuda" className="field-hint">Usa letras; se permiten espacios y apóstrofes.</span><span className="error" id="nombre-error">{errors.nombre}</span></div>
          <div className="field"><label htmlFor="apellido">Apellido <span aria-hidden="true">*</span></label><input id="apellido" name="apellido" type="text" maxLength="80" autoComplete="family-name" required aria-invalid={Boolean(errors.apellido)} aria-describedby="nombre-ayuda apellido-error" placeholder="Ej. García" value={draft.apellido} onChange={update} onCompositionEnd={event => update({ target: { name: 'apellido', value: event.currentTarget.value }, nativeEvent: { isComposing: false } })} /><span className="error" id="apellido-error">{errors.apellido}</span></div>
          <div className="field"><label htmlFor="rol">Perfil de usuario <span aria-hidden="true">*</span></label><select id="rol" name="rol" required aria-invalid={Boolean(errors.rol)} aria-describedby="rol-ayuda rol-error" value={draft.rol} onChange={update}><option value="">Selecciona un perfil</option><option>Persona usuaria del comunicador</option><option>Familiar o cuidador de apoyo</option><option>Profesional de apoyo en comunicación</option></select><span id="rol-error" className="error">{errors.rol}</span><details id="rol-ayuda"><summary>¿Qué significa cada perfil?</summary><p><strong>Persona usuaria:</strong> utiliza el comunicador para expresar sus mensajes y decisiones.</p><p><strong>Familiar o cuidador:</strong> brinda apoyo según las preferencias y autorización de la persona usuaria.</p><p><strong>Profesional:</strong> orienta y apoya la comunicación respetando las decisiones de la persona usuaria.</p></details></div>
        </div>
      </fieldset>
      <fieldset><legend><span className="legend-icon communication" aria-hidden="true">✦</span> Comunicación y accesibilidad</legend><p className="field-hint">Esta información es opcional y debe reflejar lo que la persona desea compartir.</p>
        <div className="fields two-columns">
          <div className="field"><label htmlFor="discapacidad">Información de discapacidad</label><select id="discapacidad" name="discapacidad" value={draft.discapacidad} onChange={update}><option value="No especificada">Prefiero no especificar</option><option>Motora o física</option><option>Visual</option><option>Auditiva</option><option>Del habla o comunicación</option><option>Cognitiva</option><option>Múltiple</option><option>Otra</option></select></div>
          <div className="field"><label htmlFor="acceso">Método de acceso preferido</label><select id="acceso" name="acceso" value={draft.acceso} onChange={update}><option value="Por definir">Por definir</option><option>Toque</option><option>Teclado</option><option>Barrido o pulsador</option><option>Seguimiento de mirada</option><option>Voz</option><option>Otro</option></select></div>
          <div className="field full"><label htmlFor="apoyo">¿Qué apoyo o ajuste le resulta útil?</label><textarea id="apoyo" name="apoyo" rows="3" maxLength="250" placeholder="Ej. Prefiere pictogramas con texto" value={draft.apoyo} onChange={update}></textarea><span className="field-hint">Comparte solo lo necesario.</span></div>
        </div>
      </fieldset>
      <div className="form-actions"><button className="button primary" type="submit">{editing ? 'Guardar cambios' : 'Guardar usuario'}</button><button className="button secondary" type="button" onClick={cancel}>{editing ? 'Cancelar edición' : 'Limpiar formulario'}</button></div>
      <p className="status" role="status" aria-live="polite">{status}</p>
    </form>
  </section>;
}
