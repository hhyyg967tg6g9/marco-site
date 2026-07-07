import React, { useState } from 'react';
import { supabase } from './supabaseClient';
import { Ship, Loader2 } from 'lucide-react';

export default function Auth() {
  const [mode, setMode] = useState('login'); // 'login' | 'signup'
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setInfo('');
    setLoading(true);
    try {
      if (mode === 'login') {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
      } else {
        const { error } = await supabase.auth.signUp({ email, password });
        if (error) throw error;
        setInfo('Готово. Если включено подтверждение почты — проверь письмо, иначе можно сразу входить.');
      }
    } catch (err) {
      setError(err.message === 'Invalid login credentials'
        ? 'Неверный email или пароль'
        : err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="auth-root">
      <style>{AUTH_CSS}</style>
      <div className="auth-card">
        <div className="auth-brand">
          <div className="auth-mark"><Ship size={20} /></div>
          <div>
            <h1>MARCO</h1>
            <p>Контейнеры и логистика</p>
          </div>
        </div>

        <div className="auth-tabs">
          <button className={mode === 'login' ? 'active' : ''} onClick={() => setMode('login')}>Вход</button>
          <button className={mode === 'signup' ? 'active' : ''} onClick={() => setMode('signup')}>Регистрация</button>
        </div>

        <form onSubmit={handleSubmit}>
          <label className="auth-field">
            <span>Email</span>
            <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
          </label>
          <label className="auth-field">
            <span>Пароль</span>
            <input type="password" required minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" />
          </label>

          {error && <p className="auth-error">{error}</p>}
          {info && <p className="auth-info">{info}</p>}

          <button type="submit" className="auth-submit" disabled={loading}>
            {loading ? <Loader2 size={16} className="spin" /> : (mode === 'login' ? 'Войти' : 'Создать аккаунт')}
          </button>
        </form>

        <p className="auth-hint">
          {mode === 'login'
            ? 'Нет аккаунта? Нажми «Регистрация» выше.'
            : 'Используй один и тот же аккаунт на всех устройствах для доступа к общим данным.'}
        </p>
      </div>
    </div>
  );
}

const AUTH_CSS = `
@import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;700&display=swap');

.auth-root {
  min-height: 100vh;
  display: flex; align-items: center; justify-content: center;
  background: #1C1F22;
  font-family: 'Inter', sans-serif;
  padding: 20px;
}
.auth-card {
  width: 100%; max-width: 380px;
  background: #24282C;
  border: 1px solid rgba(232,230,225,0.08);
  border-radius: 10px;
  padding: 28px 24px;
}
.auth-brand { display: flex; align-items: center; gap: 12px; margin-bottom: 22px; }
.auth-mark {
  width: 40px; height: 40px;
  background: #C1440E;
  color: #1C1F22;
  display: flex; align-items: center; justify-content: center;
  border-radius: 8px;
  flex-shrink: 0;
}
.auth-brand h1 { color: #E8E6E1; font-size: 18px; margin: 0; font-weight: 700; }
.auth-brand p { color: #8A9199; font-size: 11px; margin: 2px 0 0; font-family: 'JetBrains Mono', monospace; }

.auth-tabs { display: flex; gap: 4px; margin-bottom: 20px; background: #1C1F22; border-radius: 8px; padding: 4px; }
.auth-tabs button {
  flex: 1; padding: 8px; border: none; background: transparent; color: #8A9199;
  border-radius: 6px; font-size: 13px; font-weight: 500; cursor: pointer;
}
.auth-tabs button.active { background: #C1440E; color: #1C1F22; }

.auth-field { display: flex; flex-direction: column; gap: 6px; margin-bottom: 14px; font-size: 12px; color: #8A9199; }
.auth-field input {
  background: #1C1F22;
  border: 1px solid rgba(232,230,225,0.12);
  color: #E8E6E1;
  padding: 11px 12px;
  border-radius: 6px;
  font-size: 14px;
  font-family: 'Inter', sans-serif;
}
.auth-field input:focus { outline: none; border-color: #C1440E; }

.auth-error { color: #C1440E; font-size: 12px; margin: 0 0 12px; }
.auth-info { color: #4A7C59; font-size: 12px; margin: 0 0 12px; }

.auth-submit {
  width: 100%;
  background: #C1440E; color: #1C1F22;
  border: none; padding: 12px; border-radius: 6px;
  font-weight: 600; font-size: 14px; cursor: pointer;
  display: flex; align-items: center; justify-content: center;
}
.auth-submit:disabled { opacity: 0.7; }
.auth-hint { font-size: 11px; color: #8A9199; text-align: center; margin: 16px 0 0; line-height: 1.5; }

.spin { animation: spin 0.8s linear infinite; }
@keyframes spin { to { transform: rotate(360deg); } }
`;
