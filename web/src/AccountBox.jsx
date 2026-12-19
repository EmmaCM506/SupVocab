import { useState } from 'react';
import { supabase } from './supabase.js';
import { useSession, syncAll } from './sync.js';

export default function AccountBox({ onSynced }) {
  const session = useSession();
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState('signup');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);

  if (!supabase || session === undefined) return null;

  if (session) {
    return (
      <aside className="notice">
        <strong>Tu progreso está en tu cuenta.</strong>
        <span>{session.user.email}</span>
        <button className="btn ghost" onClick={() => supabase.auth.signOut()}>Cerrar sesión</button>
      </aside>
    );
  }

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setMsg('');
    const creds = { email, password };
    const { data, error } = mode === 'signup'
      ? await supabase.auth.signUp(creds)
      : await supabase.auth.signInWithPassword(creds);
    if (error) setMsg(error.message);
    else if (!data.session) setMsg('Revisa tu correo para confirmar la cuenta.');
    else {
      try {
        await syncAll();
        onSynced?.();
      } catch (err) {
        console.error(err);
        setMsg('Tu cuenta quedó lista, pero no pudimos sincronizar. Lo reintentaremos al abrir la app.');
      }
    }
    setBusy(false);
  };

  return (
    <aside className="notice">
      <strong>Tu progreso está solo en este teléfono.</strong>
      <span>Crea una cuenta para conservarlo si cambias de dispositivo.</span>
      {!open ? (
        <button className="btn" onClick={() => setOpen(true)}>Crear cuenta o iniciar sesión</button>
      ) : (
        <form className="form" onSubmit={submit}>
          <input className="input" type="email" placeholder="Correo" autoComplete="email" required
            value={email} onChange={(e) => setEmail(e.target.value)} />
          <input className="input" type="password" placeholder="Contraseña (mín. 6 caracteres)" minLength={6} required
            autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
            value={password} onChange={(e) => setPassword(e.target.value)} />
          <button className="btn" disabled={busy}>{mode === 'signup' ? 'Crear cuenta' : 'Iniciar sesión'}</button>
          <button type="button" className="link" onClick={() => setMode(mode === 'signup' ? 'login' : 'signup')}>
            {mode === 'signup' ? 'Ya tengo cuenta' : 'Crear una cuenta nueva'}
          </button>
          {msg && <p className="msg" role="alert">{msg}</p>}
        </form>
      )}
    </aside>
  );
}
