// Auth.jsx — Refined Editorial · Boutique Patisserie · Cookie Auth
import React, { useState, useEffect, memo, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../AuthContext';
import { Loader, Eye, EyeOff, Mail, Lock, Shield, User, LogOut, LayoutDashboard, ArrowRight } from 'lucide-react';
import { apiFetch } from '../api/adminApi';
import { useNotif } from '../NotifContext';
import { GoogleOAuthProvider, GoogleLogin } from '@react-oauth/google';
import logoImg from '../assets/logo-v1.png';

const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID || '';

/* ─── Styles ──────────────────────────────────────────────── */
const styles = `
  @import url('https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,500;0,600;0,700;1,500&family=Instrument+Sans:wght@400;500;600;700&display=swap');

  :root {
    --creme:       #fdf6f8;
    --paper:       #fcf2f5;
    --blush:       #e0698a;
    --blush-soft:  rgba(224,105,138,.14);
    --blush-ring:  rgba(224,105,138,.38);
    --cocoa:       #5a3742;
    --cocoa-muted: #9c7383;
    --hairline:    rgba(90,55,66,.13);
    --success:     #6f9a6a;
    --danger:      #b56262;
  }

  * { box-sizing: border-box; margin: 0; padding: 0; }

  .ed-root {
    min-height: 100vh;
    background: var(--paper);
    color: var(--cocoa);
    font-family: 'Instrument Sans', sans-serif;
    -webkit-font-smoothing: antialiased;
    display: flex; align-items: center; justify-content: center;
    padding: 24px;
    position: relative; overflow: hidden;
  }
  .ed-root::before,
  .ed-root::after {
    content: ''; position: absolute; border-radius: 50%;
    filter: blur(90px); pointer-events: none; z-index: 0;
  }
  .ed-root::before { width: 480px; height: 480px; background: var(--blush); opacity: .14; top: -160px; left: -160px; }
  .ed-root::after  { width: 380px; height: 380px; background: #f3a8c4; opacity: .22; bottom: -140px; right: -140px; }

  .ed-card {
    position: relative; z-index: 1;
    width: 100%; max-width: 440px;
    background: var(--creme);
    border: 0.5px solid var(--hairline);
    border-radius: 32px;
    padding: 40px 40px 32px;
    box-shadow: 0 20px 50px -12px rgba(90,55,66,.1), 0 0 0 1px rgba(0,0,0,.02);
    overflow: hidden;
    animation: cardIn .5s cubic-bezier(.16,1,.3,1) both;
  }
  .ed-card::before {
    content: ''; position: absolute; top: -24px; right: -24px;
    width: 96px; height: 96px; background: var(--blush-soft);
    transform: rotate(45deg); pointer-events: none;
  }
  @keyframes cardIn { from { opacity: 0; transform: translateY(16px); } to { opacity: 1; transform: none; } }
  @media (max-width: 480px) { .ed-card { padding: 28px 22px 24px; border-radius: 24px; } }

  .ed-header { text-align: center; margin-bottom: 32px; position: relative; }
  .ed-mark {
    display: inline-flex; align-items: center; justify-content: center;
    width: 92px; height: 92px;
    margin-bottom: 14px;
  }
  .ed-mark img {
    width: 100%; height: 100%; object-fit: contain;
    border-radius: 22px;
    filter: drop-shadow(0 6px 14px rgba(224,105,138,.35));
  }
  .ed-title {
    font-family: 'Cormorant Garamond', serif;
    font-weight: 500; font-size: 36px; line-height: 1.1;
    letter-spacing: -.01em; color: var(--cocoa);
    margin-bottom: 8px;
  }
  .ed-subtitle {
    font-size: 13px; color: var(--cocoa-muted); line-height: 1.55;
    max-width: 34ch; margin: 0 auto;
  }

  .ed-tabs { display: flex; border-bottom: 1px solid var(--hairline); margin-bottom: 28px; }
  .ed-tab {
    flex: 1; padding: 12px 0; font-size: 13px; font-weight: 500;
    letter-spacing: .02em; background: none; border: none; cursor: pointer;
    color: var(--cocoa-muted); position: relative;
    font-family: 'Instrument Sans', sans-serif;
    transition: color .2s;
  }
  .ed-tab::after {
    content: ''; position: absolute; bottom: -1px; left: 0; right: 0;
    height: 2px; background: var(--blush); transform: scaleX(0);
    transform-origin: center; transition: transform .25s ease;
  }
  .ed-tab.active { color: var(--cocoa); }
  .ed-tab.active::after { transform: scaleX(1); }

  .ed-alert {
    display: flex; align-items: flex-start; gap: 8px;
    padding: 10px 12px; border-radius: 10px;
    font-size: 12.5px; margin-bottom: 18px;
    animation: alertIn .2s ease both;
  }
  @keyframes alertIn { from { opacity: 0; transform: translateY(-6px); } to { opacity: 1; transform: none; } }
  .ed-alert-error   { background: rgba(181,98,98,.08); border: 1px solid rgba(181,98,98,.2); color: var(--danger); }
  .ed-alert-success { background: rgba(111,154,106,.1); border: 1px solid rgba(111,154,106,.22); color: var(--success); }
  .ed-alert-dot { width: 5px; height: 5px; border-radius: 50%; margin-top: 6px; flex-shrink: 0; background: currentColor; }

  .ed-field { margin-bottom: 18px; }
  .ed-label-row { display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px; padding: 0 4px; }
  .ed-label {
    font-size: 10.5px; font-weight: 600; letter-spacing: .18em;
    text-transform: uppercase; color: var(--cocoa-muted);
  }
  .ed-forgot {
    font-size: 10.5px; color: var(--blush); font-weight: 600;
    background: none; border: none; cursor: pointer;
    font-family: inherit; padding: 0;
  }
  .ed-forgot:hover { text-decoration: underline; }

  .ed-input-wrap { position: relative; }
  .ed-input-icon {
    position: absolute; left: 14px; top: 50%; transform: translateY(-50%);
    width: 16px; height: 16px; color: var(--cocoa-muted); opacity: .6;
    pointer-events: none; transition: color .2s, opacity .2s;
  }
  .ed-input-wrap:focus-within .ed-input-icon { color: var(--blush); opacity: 1; }
  .ed-input {
    width: 100%; padding: 12px 14px 12px 40px;
    background: var(--paper);
    border: 1px solid var(--hairline);
    border-radius: 12px;
    color: var(--cocoa); font-size: 14px;
    font-family: 'Instrument Sans', sans-serif;
    outline: none; transition: border-color .2s, box-shadow .2s;
  }
  .ed-input::placeholder { color: var(--cocoa-muted); opacity: .5; }
  .ed-input:focus, .ed-input.focused {
    border-color: var(--blush);
    box-shadow: 0 0 0 3px var(--blush-soft);
  }
  .ed-input:disabled { opacity: .5; cursor: not-allowed; }
  .ed-pw-toggle {
    position: absolute; right: 12px; top: 50%; transform: translateY(-50%);
    background: none; border: none; padding: 4px; cursor: pointer;
    color: var(--cocoa-muted); display: flex; align-items: center;
    border-radius: 6px; transition: color .2s;
  }
  .ed-pw-toggle:hover { color: var(--cocoa); }

  .ed-submit {
    width: 100%; padding: 13px 16px;
    background: var(--blush); color: var(--creme);
    font-size: 14px; font-weight: 500; letter-spacing: .01em;
    font-family: 'Instrument Sans', sans-serif;
    border: none; border-radius: 12px; cursor: pointer;
    display: flex; align-items: center; justify-content: center; gap: 8px;
    margin-top: 8px;
    box-shadow: 0 4px 14px rgba(224,105,138,.28);
    transition: background .3s, transform .15s, box-shadow .3s;
  }
  .ed-submit:hover:not(:disabled) { background: #cf5378; box-shadow: 0 6px 20px rgba(224,105,138,.38); }
  .ed-submit:active:not(:disabled) { transform: translateY(1px); }
  .ed-submit:disabled { opacity: .5; cursor: not-allowed; }

  @keyframes spin { to { transform: rotate(360deg); } }
  .ed-spin { animation: spin 1s linear infinite; }

  .ed-divider { display: flex; align-items: center; gap: 14px; margin: 22px 0 16px; }
  .ed-divider::before, .ed-divider::after { content: ''; flex: 1; height: 1px; background: var(--hairline); }
  .ed-divider span {
    font-size: 10px; font-weight: 600; letter-spacing: .22em;
    text-transform: uppercase; color: var(--cocoa-muted); opacity: .7;
  }

  .ed-google-wrap { display: flex; justify-content: center; }
  .ed-google-wrap > div { width: 100%; display: flex; justify-content: center; }

  .ed-switch { text-align: center; font-size: 13px; color: var(--cocoa-muted); margin-top: 22px; }
  .ed-link {
    color: var(--blush); font-weight: 600; background: none; border: none;
    cursor: pointer; font-family: inherit; font-size: 13px;
    padding: 2px 4px; border-radius: 4px;
  }
  .ed-link:hover { text-decoration: underline; }

  .ed-footer { margin-top: 26px; text-align: center; }
  .ed-footer p {
    font-size: 10px; letter-spacing: .22em; text-transform: uppercase;
    color: var(--cocoa-muted); opacity: .55; font-weight: 500;
  }

  /* ── Profile ── */
  .ed-profile { text-align: center; padding-top: 4px; }
  .ed-avatar {
    width: 72px; height: 72px; border-radius: 50%;
    background: var(--blush-soft); border: 1px solid var(--blush-ring);
    display: flex; align-items: center; justify-content: center;
    margin: 0 auto 18px; font-family: 'Cormorant Garamond', serif;
    font-size: 30px; color: var(--blush); overflow: hidden;
  }
  .ed-avatar img { width: 100%; height: 100%; object-fit: cover; }
  .ed-name { font-family: 'Cormorant Garamond', serif; font-size: 24px; color: var(--cocoa); margin-bottom: 4px; }
  .ed-email { font-size: 13px; color: var(--cocoa-muted); margin-bottom: 14px; word-break: break-all; }
  .ed-badge {
    display: inline-flex; align-items: center; gap: 6px;
    padding: 4px 12px; border-radius: 999px;
    font-size: 10px; font-weight: 700; letter-spacing: .16em;
    text-transform: uppercase;
  }
  .ed-badge-admin { background: var(--blush-soft); color: var(--blush); border: 1px solid var(--blush-ring); }
  .ed-badge-user  { background: rgba(156,115,131,.12); color: var(--cocoa-muted); border: 1px solid var(--hairline); }

  .ed-actions { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-top: 26px; }
  .ed-btn-primary, .ed-btn-ghost {
    padding: 11px 14px; border-radius: 10px; font-size: 13px; font-weight: 500;
    font-family: 'Instrument Sans', sans-serif; cursor: pointer;
    display: flex; align-items: center; justify-content: center; gap: 6px;
    transition: background .2s, color .2s, border-color .2s;
  }
  .ed-btn-primary { background: var(--blush); color: var(--creme); border: 1px solid var(--blush); }
  .ed-btn-primary:hover { background: #cf5378; }
  .ed-btn-ghost { background: var(--paper); color: var(--cocoa-muted); border: 1px solid var(--hairline); }
  .ed-btn-ghost:hover { color: var(--cocoa); border-color: var(--blush); }

  .ed-return {
    margin-top: 10px; width: 100%;
    padding: 10px; background: transparent;
    border: 1px dashed var(--hairline); border-radius: 10px;
    color: var(--cocoa-muted); font-size: 12.5px; font-family: inherit;
    cursor: pointer; transition: color .2s, border-color .2s;
  }
  .ed-return:hover { color: var(--blush); border-color: var(--blush-ring); }
`;

/* ─── Sub-components ──────────────────────────────────────── */

const AlertBox = memo(({ alert }) => {
  if (!alert) return null;
  return (
    <div className={`ed-alert ${alert.type === 'success' ? 'ed-alert-success' : 'ed-alert-error'}`}>
      <span className="ed-alert-dot" />
      <span>{alert.message}</span>
    </div>
  );
});

const LoginForm = memo(({
  loginForm, setLoginForm, showPw, setShowPw, alerts, loading,
  currentlyFocusedField, setFocused, onLogin, onSwitchToRegister, onGoogleSuccess,
}) => {
  const emailRef = useRef(null);
  const pwRef    = useRef(null);
  const hasFocused = useRef(false);

  useEffect(() => {
    if (hasFocused.current) return;
    const ref = currentlyFocusedField === 'email' ? emailRef : pwRef;
    if (ref.current) {
      ref.current.focus();
      // setSelectionRange isn't supported on type="email"/"password" in some
      // browsers (Safari throws InvalidStateError) — guard it defensively.
      try {
        const l = ref.current.value.length;
        ref.current.setSelectionRange(l, l);
      } catch (err) {
        // no-op: cursor position isn't critical, just focus is enough
      }
    }
    hasFocused.current = true;
  }, []);

  const handleKeyDown = useCallback((e) => {
    if (e.key === 'Enter') { e.preventDefault(); currentlyFocusedField === 'email' ? setFocused('password') : onLogin(); }
    else if (e.key === 'Tab') { e.preventDefault(); setFocused(f => f === 'email' ? 'password' : 'email'); }
  }, [currentlyFocusedField, setFocused, onLogin]);

  return (
    <>
      <AlertBox alert={alerts.login} />

      <div className="ed-field">
        <div className="ed-label-row"><label className="ed-label">Email Address</label></div>
        <div className="ed-input-wrap">
          <Mail className="ed-input-icon" />
          <input
            ref={emailRef} type="email" value={loginForm.email}
            onChange={(e) => setLoginForm(p => ({ ...p, email: e.target.value }))}
            onKeyDown={handleKeyDown} onFocus={() => setFocused('email')}
            className={`ed-input ${currentlyFocusedField === 'email' ? 'focused' : ''}`}
            placeholder="name@patisserie.com" autoComplete="email" disabled={loading.login}
          />
        </div>
      </div>

      <div className="ed-field">
        <div className="ed-label-row">
          <label className="ed-label">Password</label>
          {/* <button type="button" className="ed-forgot">ลืมรหัสผ่าน?</button> */}
        </div>
        <div className="ed-input-wrap">
          <Lock className="ed-input-icon" />
          <input
            ref={pwRef} type={showPw.login ? 'text' : 'password'} value={loginForm.password}
            onChange={(e) => setLoginForm(p => ({ ...p, password: e.target.value }))}
            onKeyDown={handleKeyDown} onFocus={() => setFocused('password')}
            className={`ed-input ${currentlyFocusedField === 'password' ? 'focused' : ''}`}
            placeholder="••••••••" autoComplete="current-password"
            disabled={loading.login} style={{ paddingRight: 42 }}
          />
          <button type="button" className="ed-pw-toggle" onClick={() => setShowPw(p => ({ ...p, login: !p.login }))} aria-label="toggle password">
            {showPw.login ? <EyeOff size={16} /> : <Eye size={16} />}
          </button>
        </div>
      </div>

      <button className="ed-submit" onClick={onLogin} disabled={loading.login}>
        {loading.login ? <Loader className="ed-spin" size={16} /> : <>เข้าสู่ระบบ <ArrowRight size={15} /></>}
      </button>

      <div className="ed-divider"><span>หรือดำเนินการด้วย</span></div>

      <div className="ed-google-wrap">
        <GoogleLogin
          onSuccess={onGoogleSuccess}
          onError={() => console.log('Google Login Failed')}
          theme="outline" shape="pill" ux_mode="popup" use_fedcm_for_prompt={true}
        />
      </div>

      <p className="ed-switch">
        ยังไม่มีบัญชี?{' '}
        <button className="ed-link" onClick={onSwitchToRegister}>สมัครสมาชิก →</button>
      </p>
    </>
  );
});

const RegisterForm = memo(({
  registerForm, setRegisterForm, showPw, setShowPw, alerts, loading,
  currentlyFocusedField, setFocused, onRegister, onSwitchToLogin, onGoogleSuccess,
}) => {
  const emailRef = useRef(null);
  const pwRef    = useRef(null);

  useEffect(() => {
    const map = { email: emailRef, password: pwRef };
    const ref = map[currentlyFocusedField];
    if (ref?.current) ref.current.focus();
  }, []);

  const handleKeyDown = useCallback((e) => {
    if (e.key === 'Enter') { e.preventDefault(); currentlyFocusedField === 'email' ? setFocused('password') : onRegister(); }
    else if (e.key === 'Tab') { e.preventDefault(); setFocused(f => f === 'email' ? 'password' : 'email'); }
  }, [currentlyFocusedField, setFocused, onRegister]);

  return (
    <>
      <AlertBox alert={alerts.register} />

      <div className="ed-field">
        <div className="ed-label-row"><label className="ed-label">Email Address</label></div>
        <div className="ed-input-wrap">
          <Mail className="ed-input-icon" />
          <input
            ref={emailRef} type="email" value={registerForm.email}
            onChange={(e) => setRegisterForm(p => ({ ...p, email: e.target.value }))}
            onKeyDown={handleKeyDown} onFocus={() => setFocused('email')}
            className={`ed-input ${currentlyFocusedField === 'email' ? 'focused' : ''}`}
            placeholder="name@patisserie.com" autoComplete="email" disabled={loading.register}
          />
        </div>
      </div>

      <div className="ed-field">
        <div className="ed-label-row"><label className="ed-label">Password</label></div>
        <div className="ed-input-wrap">
          <Lock className="ed-input-icon" />
          <input
            ref={pwRef} type={showPw.register ? 'text' : 'password'} value={registerForm.password}
            onChange={(e) => setRegisterForm(p => ({ ...p, password: e.target.value }))}
            onKeyDown={handleKeyDown} onFocus={() => setFocused('password')}
            className={`ed-input ${currentlyFocusedField === 'password' ? 'focused' : ''}`}
            placeholder="••••••••" autoComplete="new-password"
            disabled={loading.register} style={{ paddingRight: 42 }}
          />
          <button type="button" className="ed-pw-toggle" onClick={() => setShowPw(p => ({ ...p, register: !p.register }))} aria-label="toggle password">
            {showPw.register ? <EyeOff size={16} /> : <Eye size={16} />}
          </button>
        </div>
      </div>

      <button className="ed-submit" onClick={onRegister} disabled={loading.register}>
        {loading.register ? <Loader className="ed-spin" size={16} /> : <>สมัครสมาชิก <ArrowRight size={15} /></>}
      </button>

      <div className="ed-divider"><span>หรือดำเนินการด้วย</span></div>

      <div className="ed-google-wrap">
        <GoogleLogin
          onSuccess={onGoogleSuccess}
          onError={() => console.log('Google Login Failed')}
          theme="outline" shape="pill" text="signup_with" ux_mode="popup" use_fedcm_for_prompt={true}
        />
      </div>

      <p className="ed-switch">
        มีบัญชีแล้ว?{' '}
        <button className="ed-link" onClick={onSwitchToLogin}>เข้าสู่ระบบ →</button>
      </p>
    </>
  );
});

const UserProfile = memo(({ currentUser, onLogout, onNavigate, onNavigateAdmin }) => {
  const isAdmin = currentUser?.role?.toLowerCase() === 'admin';
  const initial = currentUser?.name?.[0]?.toUpperCase() ?? currentUser?.email?.[0]?.toUpperCase() ?? 'B';

  return (
    <div className="ed-profile">
      <div className="ed-avatar">
        {currentUser?.picture
          ? <img src={currentUser.picture} alt="avatar" />
          : <span>{initial}</span>}
      </div>
      <h2 className="ed-name">{currentUser?.name ?? currentUser?.email}</h2>
      <p className="ed-email">{currentUser?.email}</p>
      <span className={`ed-badge ${isAdmin ? 'ed-badge-admin' : 'ed-badge-user'}`}>
        {isAdmin ? <Shield size={11} /> : <User size={11} />}
        {currentUser?.role ?? 'MEMBER'}
      </span>

      <div className="ed-actions">
        <button className="ed-btn-primary" onClick={onNavigateAdmin}>
          <LayoutDashboard size={14} /> หน้าจัดการ
        </button>
        <button className="ed-btn-ghost" onClick={onLogout}>
          <LogOut size={14} /> ออกจากระบบ
        </button>
      </div>

     
    </div>
  );
});

/* ─── Main Component ──────────────────────────────────────── */
export default function AuthSystem() {
  const navigate = useNavigate();
  const { setUser: setAuthUser, logout } = useAuth();
  const { addNotification, stopWatching } = useNotif();

  const [currentView, setCurrentView]       = useState('login');
  const [currentUser, setCurrentUser]       = useState(null);
  const [loading, setLoading]               = useState({ login: false, register: false, google: false });
  const [alerts, setAlerts]                 = useState({ login: null, register: null });
  const [currentlyFocusedField, setFocused] = useState('email');
  const [showPw, setShowPw]                 = useState({ login: false, register: false });
  const [loginForm, setLoginForm]           = useState({ email: '', password: '' });
  const [registerForm, setRegisterForm]     = useState({ email: '', password: '' });

  const showAlert = useCallback((type, message, alertType = 'error') => {
    setAlerts(prev => ({ ...prev, [type]: { message, type: alertType } }));
  }, []);
  const clearAlerts = useCallback(() => setAlerts({ login: null, register: null }), []);

  const handleLogout = useCallback(async () => {
    addNotification({ title: 'ออกจากระบบสำเร็จ', message: 'แล้วเจอกันใหม่นะ!', type: 'info' });
    stopWatching();
    await logout();
    setCurrentUser(null);
    setCurrentView('login');
    setLoginForm({ email: '', password: '' });
    setRegisterForm({ email: '', password: '' });
  }, [logout, addNotification, stopWatching]);

  const getCurrentUser = useCallback(async () => {
    try {
      const r = await apiFetch('/api/auth/verify');
      setCurrentUser(r.user); setAuthUser(r.user); setCurrentView('profile');
    } catch { setCurrentView('login'); }
  }, [setAuthUser]);

  useEffect(() => { getCurrentUser(); }, [getCurrentUser]);

  const handleGoogleSuccess = useCallback(async (credentialResponse) => {
    setLoading(p => ({ ...p, google: true })); clearAlerts();
    try {
      const data = await apiFetch('/api/auth/google', {
        method: 'POST', body: JSON.stringify({ token: credentialResponse.credential }),
      });
      setCurrentUser(data.user); setAuthUser(data.user);
      showAlert(currentView, 'เข้าสู่ระบบด้วย Google สำเร็จ!', 'success');
      setTimeout(() => setCurrentView('profile'), 900);
    } catch (e) {
      showAlert(currentView, e.message || 'ไม่สามารถเข้าสู่ระบบด้วย Google ได้');
    } finally { setLoading(p => ({ ...p, google: false })); }
  }, [currentView, clearAlerts, setAuthUser, showAlert]);

  const handleLogin = useCallback(async () => {
    setLoading(p => ({ ...p, login: true })); clearAlerts();
    try {
      const data = await apiFetch('/api/auth/login', { method: 'POST', body: JSON.stringify(loginForm) });
      setCurrentUser(data.user); setAuthUser(data.user);
      showAlert('login', 'เข้าสู่ระบบสำเร็จ!', 'success');
      setTimeout(() => setCurrentView('profile'), 900);
    } catch (e) { showAlert('login', e.message); }
    finally { setLoading(p => ({ ...p, login: false })); }
  }, [loginForm, clearAlerts, setAuthUser, showAlert]);

  const handleRegister = useCallback(async () => {
    setLoading(p => ({ ...p, register: true })); clearAlerts();
    try {
      const r = await apiFetch('/api/auth/register', { method: 'POST', body: JSON.stringify(registerForm) });
      setCurrentUser(r.user); setAuthUser(r.user);
      showAlert('register', 'สมัครสมาชิกสำเร็จ!', 'success');
      setTimeout(() => setCurrentView('profile'), 900);
    } catch (e) { showAlert('register', e.message); }
    finally { setLoading(p => ({ ...p, register: false })); }
  }, [registerForm, clearAlerts, setAuthUser, showAlert]);

  const switchToRegister = useCallback(() => { setCurrentView('register'); setFocused('email'); clearAlerts(); }, [clearAlerts]);
  const switchToLogin    = useCallback(() => { setCurrentView('login');    setFocused('email'); clearAlerts(); }, [clearAlerts]);

  const isProfile = currentView === 'profile';

  const Card = (
    <div className="ed-root">
      <style>{styles}</style>

      <div className="ed-card">
        <header className="ed-header">
          <div className="ed-mark">
            <img src={logoImg} alt="บ้านกล่องเค้ก" />
          </div>
          <h1 className="ed-title">บ้านกล่องเค้ก</h1>
          <p className="ed-subtitle">
            {isProfile
              ? 'ยินดีต้อนรับกลับมา คุณเข้าสู่ระบบเรียบร้อยแล้ว'
              : currentView === 'login'
                ? 'ยินดีต้อนรับกลับมาสู่ระบบจัดการบ้านกล่องเค้ก จัดการรายการขนมหวานของคุณได้ที่นี่'
                : 'สร้างบัญชีเพื่อเริ่มต้นจัดการตู้เค้กของคุณ'}
          </p>
        </header>

        {!isProfile && (
          <div className="ed-tabs">
            <button className={`ed-tab ${currentView === 'login' ? 'active' : ''}`}    onClick={switchToLogin}>เข้าสู่ระบบ</button>
            <button className={`ed-tab ${currentView === 'register' ? 'active' : ''}`} onClick={switchToRegister}>สมัครสมาชิก</button>
          </div>
        )}

        {currentView === 'login' && (
          <LoginForm
            loginForm={loginForm} setLoginForm={setLoginForm}
            showPw={showPw} setShowPw={setShowPw}
            alerts={alerts} loading={loading}
            currentlyFocusedField={currentlyFocusedField} setFocused={setFocused}
            onLogin={handleLogin} onSwitchToRegister={switchToRegister}
            onGoogleSuccess={handleGoogleSuccess}
          />
        )}
        {currentView === 'register' && (
          <RegisterForm
            registerForm={registerForm} setRegisterForm={setRegisterForm}
            showPw={showPw} setShowPw={setShowPw}
            alerts={alerts} loading={loading}
            currentlyFocusedField={currentlyFocusedField} setFocused={setFocused}
            onRegister={handleRegister} onSwitchToLogin={switchToLogin}
            onGoogleSuccess={handleGoogleSuccess}
          />
        )}
        {currentView === 'profile' && (
          <UserProfile
            currentUser={currentUser}
            onLogout={handleLogout}
            onNavigate={() => navigate('/')}
            onNavigateAdmin={() => navigate('/admin')}
          />
        )}

        <footer className="ed-footer">
          <p>© 2024 Baan Klong Cake · Boutique Patisserie</p>
        </footer>
      </div>
    </div>
  );

  return GOOGLE_CLIENT_ID
    ? <GoogleOAuthProvider clientId={GOOGLE_CLIENT_ID}>{Card}</GoogleOAuthProvider>
    : Card;
}