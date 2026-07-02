// Auth.jsx — Dark Cinema Theme · CineStream Design System · Cookie Auth
import React, { useState, useEffect, memo, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../AuthContext';
import { Loader, Eye, EyeOff, Mail, Lock, User, Shield, ChevronRight, LogOut, Cake, LayoutDashboard } from 'lucide-react';
import { apiFetch } from '../api/adminApi';
import { useNotif } from '../NotifContext';
import { GoogleOAuthProvider, GoogleLogin } from '@react-oauth/google'; // ✅ นำเข้า Google Auth

const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID || '';

/* ─── Styles ──────────────────────────────────────────────── */
const styles = `
  @import url('https://fonts.googleapis.com/css2?family=Bebas+Neue&family=DM+Sans:ital,opsz,wght@0,9..40,300;0,9..40,400;0,9..40,500;0,9..40,600;1,9..40,300&display=swap');

  :root {
    --bg:      #FFF7FA;
    --surface: #FFFFFF;
    --card:    #FFFFFF;
    --border:  rgba(255, 184, 206, 0.55);
    --accent:  #FF5C93;
    --accent2: #FFB8CE;
    --gold:    #FFB562;
    --text:    #5A4A4A;
    --muted:   #8C7676;
    --success: #6BCB77;
  }

  * { box-sizing: border-box; margin: 0; padding: 0; }

  .auth-root {
    min-height: 100vh;
    background: var(--bg);
    display: flex;
    align-items: center;
    justify-content: center;
    font-family: 'DM Sans', sans-serif;
    -webkit-font-smoothing: antialiased;
    padding: 20px;
    position: relative;
    overflow: hidden;
  }

  .auth-orb { position: absolute; border-radius: 50%; filter: blur(80px); pointer-events: none; opacity: .18; }
  .auth-orb-1 { width: 420px; height: 420px; background: var(--accent); top: -120px; left: -120px; }
  .auth-orb-2 { width: 320px; height: 320px; background: #FFB562; bottom: -80px; right: -80px; }
  .auth-orb-3 { width: 200px; height: 200px; background: var(--accent2); top: 50%; left: 50%; transform: translate(-50%, -50%); opacity: .08; }

  /* แถบลายจุดไอซิ่งแทนแถบฟิล์ม */
  .auth-filmstrip { position: absolute; top: 0; left: 0; right: 0; height: 6px; background: repeating-linear-gradient(90deg, var(--accent) 0px, var(--accent) 10px, var(--accent2) 10px, var(--accent2) 20px, transparent 20px, transparent 26px); opacity: .5; }

  .auth-card {
    background: var(--card); border: 1px solid var(--border); border-radius: 28px;
    width: 100%; max-width: 440px; overflow: hidden;
    box-shadow: 0 32px 80px rgba(255, 92, 147, 0.18), 0 0 0 1px rgba(255, 247, 250, 0.55);
    position: relative; z-index: 1;
    animation: cardIn .4s cubic-bezier(.16,1,.3,1) both;
  }
  @keyframes cardIn { from { opacity: 0; transform: translateY(24px) scale(.97); } to { opacity: 1; transform: none; } }

  .auth-header { padding: 36px 36px 28px; border-bottom: 1px solid var(--border); position: relative; overflow: hidden; text-align: center; }
  .auth-header::before { content: ''; position: absolute; inset: 0; background: radial-gradient(ellipse at 50% 0%, rgba(232,112,154,.12) 0%, transparent 70%); }

  .auth-logo { display: inline-flex; align-items: center; justify-content: center; gap: 10px; margin-bottom: 20px; position: relative; }
  .auth-logo-icon { width: 52px; height: 52px; border-radius: 16px; background: linear-gradient(135deg, var(--accent), var(--accent2)); display: flex; align-items: center; justify-content: center; box-shadow: 0 8px 24px rgba(232,112,154,.4); }
  .auth-logo-text { font-family: 'Bebas Neue', sans-serif; font-size: 28px; letter-spacing: 3px; background: linear-gradient(135deg, var(--accent), var(--accent2)); -webkit-background-clip: text; -webkit-text-fill-color: transparent; background-clip: text; }

  .auth-title { font-family: 'Bebas Neue', sans-serif; font-size: 32px; letter-spacing: 2px; color: var(--text); margin-bottom: 6px; position: relative; }
  .auth-subtitle { font-size: 13px; color: var(--muted); position: relative; }

  .auth-tabs { display: flex; background: var(--surface); border-bottom: 1px solid var(--border); }
  .auth-tab { flex: 1; padding: 14px; font-size: 13px; font-weight: 600; letter-spacing: .3px; color: var(--muted); background: transparent; border: none; cursor: pointer; transition: color .2s; position: relative; font-family: 'DM Sans', sans-serif; }
  .auth-tab::after { content: ''; position: absolute; bottom: 0; left: 20%; right: 20%; height: 2px; border-radius: 2px; background: linear-gradient(90deg, var(--accent), var(--accent2)); transform: scaleX(0); transition: transform .25s; }
  .auth-tab.active { color: var(--text); }
  .auth-tab.active::after { transform: scaleX(1); }

  .auth-body { padding: 28px 32px 32px; }
  @media (max-width: 480px) { .auth-body { padding: 24px 20px 28px; } .auth-header { padding: 28px 20px 24px; } }

  .auth-alert { display: flex; align-items: flex-start; gap: 10px; padding: 12px 14px; border-radius: 12px; font-size: 13px; margin-bottom: 20px; animation: alertIn .2s ease both; }
  @keyframes alertIn { from { opacity: 0; transform: translateY(-8px); } to { opacity: 1; transform: none; } }
  .auth-alert-error   { background: rgba(232,112,154,.1);  border: 1px solid rgba(232,112,154,.25); color: #FF6B6B; }
  .auth-alert-success { background: rgba(46,204,113,.1); border: 1px solid rgba(46,204,113,.25); color: #3FA850; }
  .auth-alert-dot { width: 6px; height: 6px; border-radius: 50%; flex-shrink: 0; margin-top: 5px; }
  .auth-alert-error .auth-alert-dot { background: var(--accent); }
  .auth-alert-success .auth-alert-dot { background: var(--success); }

  .auth-field { margin-bottom: 18px; }
  .auth-label { display: flex; align-items: center; gap: 6px; font-size: 11px; font-weight: 600; letter-spacing: .7px; text-transform: uppercase; color: var(--muted); margin-bottom: 8px; }

  .auth-input-wrap { position: relative; }
  .auth-input-icon { position: absolute; left: 13px; top: 50%; transform: translateY(-50%); color: var(--muted); pointer-events: none; width: 16px; height: 16px; transition: color .2s; }
  .auth-input-wrap:focus-within .auth-input-icon { color: var(--accent); }

  .auth-input { width: 100%; padding: 12px 14px 12px 40px; background: var(--surface); border: 1px solid var(--border); border-radius: 12px; color: var(--text); font-family: 'DM Sans', sans-serif; font-size: 14px; outline: none; transition: border-color .2s, box-shadow .2s; }
  .auth-input::placeholder { color: var(--muted); }
  .auth-input:focus, .auth-input.focused { border-color: var(--accent); box-shadow: 0 0 0 3px rgba(232,112,154,.12); }
  .auth-input:disabled { opacity: .5; cursor: not-allowed; }

  .auth-pw-toggle { position: absolute; right: 12px; top: 50%; transform: translateY(-50%); background: none; border: none; color: var(--muted); cursor: pointer; padding: 4px; border-radius: 6px; transition: color .2s; display: flex; align-items: center; }
  .auth-pw-toggle:hover { color: var(--text); }

  .auth-submit { width: 100%; padding: 14px; border-radius: 14px; background: linear-gradient(135deg, var(--accent), var(--accent2)); color: #fff; font-family: 'DM Sans', sans-serif; font-size: 15px; font-weight: 700; border: none; cursor: pointer; margin-top: 8px; display: flex; align-items: center; justify-content: center; gap: 8px; transition: opacity .2s, transform .2s, box-shadow .2s; box-shadow: 0 6px 24px rgba(232,112,154,.35); letter-spacing: .3px; }
  .auth-submit:hover:not(:disabled) { transform: translateY(-2px); box-shadow: 0 10px 32px rgba(232,112,154,.5); }
  .auth-submit:active:not(:disabled) { transform: translateY(0); }
  .auth-submit:disabled { opacity: .45; cursor: not-allowed; }

  @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }

  .auth-divider { display: flex; align-items: center; gap: 12px; margin: 22px 0 18px; color: var(--muted); font-size: 11px; letter-spacing: .5px; text-transform: uppercase; }
  .auth-divider::before, .auth-divider::after { content: ''; flex: 1; height: 1px; background: var(--border); }

  .auth-google-wrap { display: flex; justify-content: center; margin-bottom: 18px; }

  .auth-switch { text-align: center; font-size: 13px; color: var(--muted); }
  .auth-link { color: var(--accent); font-weight: 600; background: none; border: none; cursor: pointer; font-family: 'DM Sans', sans-serif; font-size: 13px; padding: 2px 6px; border-radius: 4px; transition: opacity .2s; text-decoration: none; }
  .auth-link:hover { opacity: .8; }

  .auth-profile-avatar { width: 72px; height: 72px; border-radius: 50%; background: linear-gradient(135deg, var(--accent), var(--accent2)); display: flex; align-items: center; justify-content: center; margin: 0 auto 16px; font-size: 28px; box-shadow: 0 8px 24px rgba(232,112,154,.4); }
  .auth-profile-email { font-size: 17px; font-weight: 600; color: var(--text); margin-bottom: 12px; word-break: break-all; }
  .auth-role-badge { display: inline-flex; align-items: center; gap: 5px; padding: 4px 14px; border-radius: 20px; font-size: 11px; font-weight: 700; letter-spacing: .8px; text-transform: uppercase; margin-bottom: 8px; }
  .auth-role-admin { background: rgba(232,112,154,.15); color: var(--accent); border: 1px solid rgba(232,112,154,.3); }
  .auth-role-user  { background: rgba(176,111,196,.15); color: #C8A4F0; border: 1px solid rgba(176,111,196,.3); }
  .auth-uid { font-size: 11px; color: var(--muted); font-family: 'Courier New', monospace; background: var(--surface); padding: 4px 10px; border-radius: 6px; border: 1px solid var(--border); }
  .auth-profile-info { background: var(--surface); border: 1px solid var(--border); border-radius: 16px; padding: 20px; display: flex; flex-direction: column; align-items: center; gap: 8px; margin-bottom: 20px; }

  .auth-outline-btn { width: 100%; padding: 12px; background: var(--surface); border: 1px solid var(--border); border-radius: 12px; color: var(--text); font-family: 'DM Sans', sans-serif; font-size: 14px; font-weight: 500; cursor: pointer; transition: border-color .2s; display: flex; align-items: center; justify-content: center; gap: 8px; margin-bottom: 10px; }
  .auth-outline-btn:hover { border-color: var(--accent); color: var(--accent); }

  .auth-nav-links { display: flex; gap: 8px; margin-top: 16px; padding-top: 16px; border-top: 1px solid var(--border); flex-wrap: wrap; }
  .auth-nav-btn { flex: 1; min-width: 120px; display: flex; align-items: center; justify-content: center; gap: 6px; padding: 10px 14px; border-radius: 10px; background: rgba(255, 247, 250, 0.55); border: 1px solid var(--border); color: var(--muted); font-size: 13px; font-weight: 500; cursor: pointer; transition: all .2s; font-family: 'DM Sans', sans-serif; white-space: nowrap; }
  .auth-nav-btn:hover { border-color: var(--accent); color: var(--accent); background: rgba(232,112,154,.06); }
`;

/* ─── Sub-components ──────────────────────────────────────── */

const AlertBox = memo(({ alert }) => {
  if (!alert) return null;
  return (
    <div className={`auth-alert auth-alert-${alert.type}`}>
      <div className="auth-alert-dot" />
      <span>{alert.message}</span>
    </div>
  );
});

const LoginForm = memo(({ loginForm, setLoginForm, showPw, setShowPw, alerts, loading, currentlyFocusedField, setFocused, onLogin, onSwitchToRegister, onGoogleLogin }) => {
  const emailRef   = useRef(null);
  const pwRef      = useRef(null);
  const hasFocused = useRef(false);

  useEffect(() => {
    if (hasFocused.current) return;
    const ref = currentlyFocusedField === 'email' ? emailRef : pwRef;
    if (ref.current) {
      ref.current.focus();
      const l = ref.current.value.length;
      ref.current.setSelectionRange(l, l);
    }
    hasFocused.current = true;
  }, []);

  const handleKeyDown = useCallback((e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      if (currentlyFocusedField === 'email') setFocused('password');
      else onLogin();
    } else if (e.key === 'Tab') {
      e.preventDefault();
      setFocused(f => f === 'email' ? 'password' : 'email');
    }
  }, [currentlyFocusedField, setFocused, onLogin]);

  return (
    <>
      <AlertBox alert={alerts.login} />
      <div className="auth-field">
        <label className="auth-label"><Mail size={12} />Email</label>
        <div className="auth-input-wrap">
          <Mail className="auth-input-icon" />
          <input
            ref={emailRef}
            type="text"
            value={loginForm.email}
            onChange={e => setLoginForm(p => ({ ...p, email: e.target.value }))}
            onKeyDown={handleKeyDown}
            onFocus={() => setFocused('email')}
            className={`auth-input ${currentlyFocusedField === 'email' ? 'focused' : ''}`}
            placeholder="you@example.com"
            autoComplete="email"
          />
        </div>
      </div>
      <div className="auth-field">
        <label className="auth-label"><Lock size={12} />Password</label>
        <div className="auth-input-wrap">
          <Lock className="auth-input-icon" />
          <input
            ref={pwRef}
            type={showPw.login ? 'text' : 'password'}
            value={loginForm.password}
            onChange={e => setLoginForm(p => ({ ...p, password: e.target.value }))}
            onKeyDown={handleKeyDown}
            onFocus={() => setFocused('password')}
            className={`auth-input ${currentlyFocusedField === 'password' ? 'focused' : ''}`}
            placeholder="••••••••"
            autoComplete="current-password"
            style={{ paddingRight: 42 }}
          />
          <button className="auth-pw-toggle" type="button" onClick={() => setShowPw(p => ({ ...p, login: !p.login }))}>
            {showPw.login ? <EyeOff size={16} /> : <Eye size={16} />}
          </button>
        </div>
      </div>
      <button className="auth-submit" onClick={onLogin} disabled={loading.login || loading.google}>
        {loading.login
          ? <Loader size={17} style={{ animation: 'spin 1s linear infinite' }} />
          : <><Cake size={16} />เข้าสู่ระบบ</>}
      </button>
      
      <div className="auth-divider">หรือ</div>
      
      {/* ✅ Google Login Button */}
      <div className="auth-google-wrap" style={{ width: '100%', overflow: 'hidden' }}>
        <GoogleLogin
          onSuccess={onGoogleLogin}
          onError={() => console.log('Google Login Failed')}
          theme="filled_black" // เข้ากับธีม Dark
          shape="pill"
          ux_mode="popup"
          use_fedcm_for_prompt={true}
        />
      </div>

      <div className="auth-switch">
        ยังไม่มีบัญชี?{' '}
        <button className="auth-link" onClick={onSwitchToRegister}>สมัครสมาชิก →</button>
      </div>
    </>
  );
});

const RegisterForm = memo(({ registerForm, setRegisterForm, showPw, setShowPw, alerts, loading, currentlyFocusedField, setFocused, onRegister, onSwitchToLogin, onGoogleLogin }) => {
  const emailRef = useRef(null);
  const pwRef    = useRef(null);

  useEffect(() => {
    const map = { email: emailRef, password: pwRef };
    const ref = map[currentlyFocusedField];
    if (ref?.current) ref.current.focus();
  }, []);

  const handleKeyDown = useCallback((e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      if (currentlyFocusedField === 'email') setFocused('password');
      else onRegister();
    } else if (e.key === 'Tab') {
      e.preventDefault();
      setFocused(f => f === 'email' ? 'password' : 'email');
    }
  }, [currentlyFocusedField, setFocused, onRegister]);

  return (
    <>
      <AlertBox alert={alerts.register} />
      <div className="auth-field">
        <label className="auth-label"><Mail size={12} />Email</label>
        <div className="auth-input-wrap">
          <Mail className="auth-input-icon" />
          <input
            ref={emailRef}
            type="text"
            value={registerForm.email}
            onChange={e => setRegisterForm(p => ({ ...p, email: e.target.value }))}
            onKeyDown={handleKeyDown}
            onFocus={() => setFocused('email')}
            className={`auth-input ${currentlyFocusedField === 'email' ? 'focused' : ''}`}
            placeholder="you@example.com"
            autoComplete="email"
          />
        </div>
      </div>
      <div className="auth-field">
        <label className="auth-label"><Lock size={12} />Password</label>
        <div className="auth-input-wrap">
          <Lock className="auth-input-icon" />
          <input
            ref={pwRef}
            type={showPw.register ? 'text' : 'password'}
            value={registerForm.password}
            onChange={e => setRegisterForm(p => ({ ...p, password: e.target.value }))}
            onKeyDown={handleKeyDown}
            onFocus={() => setFocused('password')}
            className={`auth-input ${currentlyFocusedField === 'password' ? 'focused' : ''}`}
            placeholder="••••••••"
            autoComplete="new-password"
            style={{ paddingRight: 42 }}
          />
          <button className="auth-pw-toggle" type="button" onClick={() => setShowPw(p => ({ ...p, register: !p.register }))}>
            {showPw.register ? <EyeOff size={16} /> : <Eye size={16} />}
          </button>
        </div>
      </div>
      <button className="auth-submit" onClick={onRegister} disabled={loading.register || loading.google}>
        {loading.register
          ? <Loader size={17} style={{ animation: 'spin 1s linear infinite' }} />
          : <><User size={16} />สมัครสมาชิก</>}
      </button>
      
      <div className="auth-divider">หรือ</div>

      {/* ✅ Google Login Button (ใช้สำหรับสมัครง่ายๆ) */}
      <div className="auth-google-wrap" style={{ width: '100%', overflow: 'hidden' }}>
        <GoogleLogin
          onSuccess={onGoogleLogin}
          onError={() => console.log('Google Login Failed')}
          theme="filled_black"
          shape="pill"
          text="signup_with"
          ux_mode="popup"
          use_fedcm_for_prompt={true}
        />
      </div>

      <div className="auth-switch">
        มีบัญชีแล้ว?{' '}
        <button className="auth-link" onClick={onSwitchToLogin}>เข้าสู่ระบบ →</button>
      </div>
    </>
  );
});

const UserProfile = memo(({ currentUser, onLogout, onNavigate, onNavigateAdmin }) => (
  <>
    <div className="auth-profile-info">
      {currentUser?.picture ? (
        <img src={currentUser.picture} alt="Profile" className="auth-profile-avatar" style={{ objectFit: 'cover' }} />
      ) : (
        <div className="auth-profile-avatar">
          {currentUser?.name?.[0]?.toUpperCase() ?? currentUser?.email?.[0]?.toUpperCase() ?? <User size={28} />}
        </div>
      )}
      <div className="auth-profile-email">{currentUser?.name ?? currentUser?.email}</div>
      <div className={`auth-role-badge ${currentUser?.role?.toLowerCase() === 'admin' ? 'auth-role-admin' : 'auth-role-user'}`}>
        {currentUser?.role?.toLowerCase() === 'admin' ? <Shield size={10} /> : <User size={10} />}
        {currentUser?.role}
      </div>
    </div>

    <button className="auth-submit" onClick={onLogout}>
      <LogOut size={16} />ออกจากระบบ
    </button>

    <div className="auth-nav-links">
      <button className="auth-nav-btn" onClick={onNavigate}>
        <Cake size={14} />หน้าจัดการ<ChevronRight size={13} />
      </button>

    </div>
  </>
));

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

  const clearAlerts = useCallback(() => {
    setAlerts({ login: null, register: null });
  }, []);

  const handleLogout = useCallback(async () => {
    addNotification({
      title: 'ออกจากระบบสำเร็จ',
      message: 'แล้วเจอกันใหม่นะ!',
      type: 'info',
    });
    stopWatching();
    await logout();
    setCurrentUser(null);
    setCurrentView('login');
    
    setLoginForm({ email: '', password: '' });
    setRegisterForm({ email: '', password: '' });
  }, [logout, addNotification]);

  const getCurrentUser = useCallback(async () => {
    try {
      const r = await apiFetch('/api/auth/verify');
      setCurrentUser(r.user);
      setAuthUser(r.user);
      setCurrentView('profile');
    } catch {
      setCurrentView('login');
    }
  }, [setAuthUser]);

  useEffect(() => { getCurrentUser(); }, [getCurrentUser]);

  // ✅ ฟังก์ชันรับมือการล็อกอินผ่าน Google
  const handleGoogleSuccess = useCallback(async (credentialResponse) => {
    setLoading(p => ({ ...p, google: true }));
    clearAlerts();
    try {
      // ส่ง token ไปให้ Backend เช็คความถูกต้องและสร้าง Session
      const data = await apiFetch('/api/auth/google', {
        method: 'POST',
        body: JSON.stringify({ token: credentialResponse.credential }),
      });
      setCurrentUser(data.user);
      setAuthUser(data.user);
      showAlert(currentView, 'เข้าสู่ระบบด้วย Google สำเร็จ!', 'success');
      setTimeout(() => setCurrentView('profile'), 900);
    } catch (e) {
      showAlert(currentView, e.message || 'ไม่สามารถเข้าสู่ระบบด้วย Google ได้');
    } finally {
      setLoading(p => ({ ...p, google: false }));
    }
  }, [currentView, clearAlerts, setAuthUser, showAlert]);

  const handleLogin = useCallback(async () => {
    setLoading(p => ({ ...p, login: true }));
    clearAlerts();
    try {
      const data = await apiFetch('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify(loginForm),
      });
      setCurrentUser(data.user);
      setAuthUser(data.user);
      showAlert('login', 'เข้าสู่ระบบสำเร็จ!', 'success');
      setTimeout(() => setCurrentView('profile'), 900);
    } catch (e) {
      showAlert('login', e.message);
    } finally {
      setLoading(p => ({ ...p, login: false }));
    }
  }, [loginForm, clearAlerts, setAuthUser, showAlert]);

  const handleRegister = useCallback(async () => {
    setLoading(p => ({ ...p, register: true }));
    clearAlerts();
    try {
      const r = await apiFetch('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify(registerForm),
      });
      setCurrentUser(r.user);
      setAuthUser(r.user);
      showAlert('register', 'สมัครสมาชิกสำเร็จ!', 'success');
      setTimeout(() => setCurrentView('profile'), 900);
    } catch (e) {
      showAlert('register', e.message);
    } finally {
      setLoading(p => ({ ...p, register: false }));
    }
  }, [registerForm, clearAlerts, setAuthUser, showAlert]);

  const switchToRegister = useCallback(() => { setCurrentView('register'); setFocused('email'); clearAlerts(); }, [clearAlerts]);
  const switchToLogin    = useCallback(() => { setCurrentView('login');    setFocused('email'); clearAlerts(); }, [clearAlerts]);

  const isProfile = currentView === 'profile';

  return (
    <GoogleOAuthProvider clientId={GOOGLE_CLIENT_ID}>
      <style>{styles}</style>
      <style>{`@keyframes spin{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}`}</style>

      <div className="auth-root">
        <div className="auth-orb auth-orb-1" />
        <div className="auth-orb auth-orb-2" />
        <div className="auth-orb auth-orb-3" />

        <div className="auth-card">
          <div className="auth-filmstrip" />

          <div className="auth-header">
            <div className="auth-logo">
              <span className="auth-logo-text" style={{ fontSize: '1.5rem' }}>บ้านกล่องเค้ก-Management</span>
            </div>
            <div className="auth-title">
              {isProfile ? 'ยินดีต้อนรับ' : currentView === 'login' ? 'เข้าสู่ระบบ' : 'สมัครสมาชิก'}
            </div>
            <div className="auth-subtitle">
              {isProfile
                ? 'คุณเข้าสู่ระบบเรียบร้อยแล้ว'
                : currentView === 'login'
                  ? 'จัดการระบบตู้เค้กได้จากทุกที่ทุกเวลา'
                  : 'สร้างบัญชีเพื่อเข้าถึงคอนเทนต์ทั้งหมด'}
            </div>
          </div>

          {!isProfile && (
            <div className="auth-tabs">
              <button
                className={`auth-tab ${currentView === 'login' ? 'active' : ''}`}
                onClick={switchToLogin}
              >เข้าสู่ระบบ</button>
              <button
                className={`auth-tab ${currentView === 'register' ? 'active' : ''}`}
                onClick={switchToRegister}
              >สมัครสมาชิก</button>
            </div>
          )}

          <div className="auth-body">
            {currentView === 'login' && (
              <LoginForm
                loginForm={loginForm}
                setLoginForm={setLoginForm}
                showPw={showPw}
                setShowPw={setShowPw}
                alerts={alerts}
                loading={loading}
                currentlyFocusedField={currentlyFocusedField}
                setFocused={setFocused}
                onLogin={handleLogin}
                onSwitchToRegister={switchToRegister}
                onGoogleLogin={handleGoogleSuccess}
              />
            )}
            {currentView === 'register' && (
              <RegisterForm
                registerForm={registerForm}
                setRegisterForm={setRegisterForm}
                showPw={showPw}
                setShowPw={setShowPw}
                alerts={alerts}
                loading={loading}
                currentlyFocusedField={currentlyFocusedField}
                setFocused={setFocused}
                onRegister={handleRegister}
                onSwitchToLogin={switchToLogin}
                onGoogleLogin={handleGoogleSuccess}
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
          </div>
        </div>
      </div>
    </GoogleOAuthProvider>
  );
};
