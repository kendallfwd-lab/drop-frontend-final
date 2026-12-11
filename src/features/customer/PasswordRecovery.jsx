import { useState } from 'react';
import { Link } from 'react-router';
import './customer.css';

const api = path => `${String(import.meta.env.VITE_ADMIN_API_URL || '').replace(/\/$/, '')}${path}`;
async function request(path, body) { const response = await fetch(api(path), { method:'POST', credentials:'include', headers:{'Content-Type':'application/json'}, body:JSON.stringify(body) }); const result=await response.json().catch(()=>({})); if(!response.ok) throw new Error(result.message||'No se pudo completar la solicitud.'); return result; }

export function ForgotPassword() {
  const [email,setEmail]=useState(''); const [sent,setSent]=useState(false); const [message,setMessage]=useState(''); const [error,setError]=useState('');
  const submit=async e=>{e.preventDefault();setError('');try{const result=await request('/api/auth/password-reset/request',{email});setMessage(result.message);setSent(true)}catch(err){setError(err.message)}};
  return <main className="customer-access"><section className="customer-access__card"><Link to="/admin/login" className="customer-access__back">← Volver al inicio de sesión</Link><span className="customer-access__eyebrow">DROP ZONE · SEGURIDAD</span><h1>Recuperá tu contraseña</h1><p>Te enviaremos un código de 6 dígitos para validar tu identidad.</p><form onSubmit={submit}><label>Correo electrónico<input type="email" value={email} onChange={e=>setEmail(e.target.value)} required autoComplete="email" /></label><button className="customer-access__submit">Enviar código de recuperación</button></form>{message&&<p className="customer-access__message" role="status">{message}</p>}{error&&<p className="customer-access__error" role="alert">{error}</p>}{sent&&<Link className="customer-access__submit customer-access__reset-link" to="/reset-password">Ya tengo mi código</Link>}</section></main>;
}

export function ResetPassword() {
  const [code,setCode]=useState(''); const [password,setPassword]=useState(''); const [confirm,setConfirm]=useState(''); const [message,setMessage]=useState(''); const [error,setError]=useState('');
  const submit=async e=>{e.preventDefault();setError('');if(password!==confirm)return setError('Las contraseñas no coinciden.');try{const result=await request('/api/auth/password-reset/complete',{code,password});setMessage(result.message)}catch(err){setError(err.message)}};
  return <main className="customer-access"><section className="customer-access__card"><Link to="/forgot-password" className="customer-access__back">← Solicitar otro código</Link><span className="customer-access__eyebrow">DROP ZONE · SEGURIDAD</span><h1>Cambiá tu contraseña</h1><p>Ingresá el código que recibiste por correo y elegí una contraseña nueva.</p><form onSubmit={submit}><label>Código de recuperación<input inputMode="numeric" pattern="[0-9]{6}" maxLength="6" value={code} onChange={e=>setCode(e.target.value.replace(/\D/g,''))} required /></label><label>Nueva contraseña<input type="password" minLength="15" maxLength="64" value={password} onChange={e=>setPassword(e.target.value)} required autoComplete="new-password" /></label><label>Confirmar contraseña<input type="password" minLength="15" maxLength="64" value={confirm} onChange={e=>setConfirm(e.target.value)} required autoComplete="new-password" /></label><button className="customer-access__submit" disabled={code.length!==6}>Actualizar contraseña</button></form>{message&&<p className="customer-access__message" role="status">{message} <Link to="/admin/login">Iniciar sesión</Link></p>}{error&&<p className="customer-access__error" role="alert">{error}</p>}</section></main>;
}
