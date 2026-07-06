import { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { ArrowRight, Phone, Shield, RefreshCw } from 'lucide-react';

type Step = 'phone' | 'otp';

export default function Login() {
  const [step, setStep] = useState<Step>('phone');
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [devOtp, setDevOtp] = useState(''); // shown in dev mode
  const [resendCooldown, setResendCooldown] = useState(0);

  const otpRefs = useRef<(HTMLInputElement | null)[]>([]);
  const navigate = useNavigate();
  const { login } = useAuth();

  // Format phone for display
  function formatPhone(val: string) {
    // keep only + and digits
    return val.replace(/[^\d+]/g, '');
  }

  async function handleSendOtp() {
    setError('');
    if (!phone || phone.length < 8) { setError('Please enter a valid phone number with country code (e.g. +919876543210)'); return; }
    setLoading(true);
    try {
      const res = await fetch('/api/auth/send-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone }),
      });
      const data = await res.json();
      if (!res.ok) { setError(data.error || 'Failed to send OTP'); return; }

      if (data.devOtp) setDevOtp(data.devOtp);
      setStep('otp');

      // Start 60s resend cooldown
      setResendCooldown(60);
      const interval = setInterval(() => {
        setResendCooldown((c) => {
          if (c <= 1) { clearInterval(interval); return 0; }
          return c - 1;
        });
      }, 1000);

      // Focus first OTP box
      setTimeout(() => otpRefs.current[0]?.focus(), 100);
    } catch {
      setError('Network error. Is the backend running?');
    } finally {
      setLoading(false);
    }
  }

  async function handleVerifyOtp() {
    const code = otp.join('');
    if (code.length !== 6) { setError('Please enter the 6-digit OTP'); return; }
    setError('');
    setLoading(true);
    try {
      const res = await fetch('/api/auth/verify-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone, otp: code }),
      });
      const data = await res.json();
      if (!res.ok) { setError(data.error || 'Invalid OTP'); return; }

      login(data.token, data.user);
      navigate('/', { replace: true });
    } catch {
      setError('Network error. Is the backend running?');
    } finally {
      setLoading(false);
    }
  }

  function handleOtpInput(index: number, value: string) {
    const digit = value.replace(/\D/g, '').slice(-1);
    const newOtp = [...otp];
    newOtp[index] = digit;
    setOtp(newOtp);
    if (digit && index < 5) {
      otpRefs.current[index + 1]?.focus();
    }
    // Auto-submit when all 6 digits filled
    if (digit && index === 5 && newOtp.every(Boolean)) {
      setTimeout(() => handleVerifyOtp(), 100);
    }
  }

  function handleOtpKeyDown(index: number, e: React.KeyboardEvent) {
    if (e.key === 'Backspace' && !otp[index] && index > 0) {
      otpRefs.current[index - 1]?.focus();
    }
  }

  function handleOtpPaste(e: React.ClipboardEvent) {
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    if (pasted.length === 6) {
      setOtp(pasted.split(''));
      otpRefs.current[5]?.focus();
    }
  }

  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: 'var(--space-lg)',
    }}>
      <div style={{ width: '100%', maxWidth: 420 }}>

        {/* Logo */}
        <div style={{ textAlign: 'center', marginBottom: 'var(--space-2xl)' }} className="fade-up">
          <div style={{
            width: 64,
            height: 64,
            background: 'linear-gradient(135deg, var(--color-indigo), var(--color-indigo-dark))',
            borderRadius: 18,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: 30,
            margin: '0 auto var(--space-md)',
            boxShadow: '0 8px 32px var(--color-indigo-glow)',
          }}>
            💰
          </div>
          <h1 style={{ fontSize: '1.75rem', fontWeight: 800, marginBottom: 6 }}>BudgetBot</h1>
          <p style={{ color: 'var(--color-text-muted)', fontSize: '0.9375rem' }}>
            Track expenses via WhatsApp
          </p>
        </div>

        {/* Card */}
        <div className="card card-body fade-up" style={{ animationDelay: '100ms' }}>

          {step === 'phone' ? (
            <>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 'var(--space-lg)' }}>
                <div style={{
                  width: 36, height: 36, borderRadius: 10,
                  background: 'rgba(99,102,241,0.15)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                }}>
                  <Phone size={17} color="var(--color-indigo-light)" />
                </div>
                <div>
                  <div style={{ fontWeight: 600 }}>Enter your number</div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)' }}>
                    We'll send you an OTP on WhatsApp
                  </div>
                </div>
              </div>

              <div className="form-group" style={{ marginBottom: 'var(--space-md)' }}>
                <label className="form-label">WhatsApp Number</label>
                <input
                  id="phone-input"
                  className="input"
                  type="tel"
                  placeholder="+919876543210"
                  value={phone}
                  onChange={(e) => setPhone(formatPhone(e.target.value))}
                  onKeyDown={(e) => e.key === 'Enter' && handleSendOtp()}
                  autoFocus
                  autoComplete="tel"
                  style={{ fontSize: '1.125rem', letterSpacing: '0.05em' }}
                />
                <div style={{ fontSize: '0.75rem', color: 'var(--color-text-dim)', marginTop: 4 }}>
                  Include country code, e.g. +91 for India
                </div>
              </div>

              {error && (
                <div style={{
                  padding: '10px 14px', marginBottom: 'var(--space-md)',
                  background: 'var(--color-expense-bg)', border: '1px solid rgba(244,63,94,0.2)',
                  borderRadius: 'var(--radius-md)', color: 'var(--color-expense)', fontSize: '0.875rem',
                }}>
                  {error}
                </div>
              )}

              <button
                id="send-otp-btn"
                className="btn btn-primary"
                style={{ width: '100%', justifyContent: 'center', padding: '13px' }}
                onClick={handleSendOtp}
                disabled={loading}
              >
                {loading
                  ? <><RefreshCw size={16} style={{ animation: 'spin 1s linear infinite' }} /> Sending…</>
                  : <>Send OTP on WhatsApp <ArrowRight size={16} /></>}
              </button>
            </>
          ) : (
            <>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 'var(--space-lg)' }}>
                <div style={{
                  width: 36, height: 36, borderRadius: 10,
                  background: 'rgba(16,185,129,0.15)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                }}>
                  <Shield size={17} color="var(--color-income)" />
                </div>
                <div>
                  <div style={{ fontWeight: 600 }}>Enter OTP</div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)' }}>
                    Sent to {phone}
                  </div>
                </div>
              </div>

              {/* 6-digit OTP boxes */}
              <div style={{
                display: 'flex', gap: 10, justifyContent: 'center',
                marginBottom: 'var(--space-lg)',
              }}
                onPaste={handleOtpPaste}
              >
                {otp.map((digit, i) => (
                  <input
                    key={i}
                    id={`otp-${i}`}
                    ref={(el) => { otpRefs.current[i] = el; }}
                    type="text"
                    inputMode="numeric"
                    maxLength={1}
                    value={digit}
                    onChange={(e) => handleOtpInput(i, e.target.value)}
                    onKeyDown={(e) => handleOtpKeyDown(i, e)}
                    style={{
                      width: 48, height: 56,
                      textAlign: 'center',
                      fontSize: '1.5rem',
                      fontWeight: 700,
                      background: digit ? 'rgba(99,102,241,0.1)' : 'rgba(255,255,255,0.05)',
                      border: `1.5px solid ${digit ? 'var(--color-indigo)' : 'var(--color-border)'}`,
                      borderRadius: 'var(--radius-md)',
                      color: 'var(--color-text)',
                      outline: 'none',
                      transition: 'all var(--transition-fast)',
                      caretColor: 'transparent',
                    }}
                  />
                ))}
              </div>

              {/* Dev mode: show OTP */}
              {devOtp && (
                <div style={{
                  padding: '8px 14px', marginBottom: 'var(--space-md)',
                  background: 'rgba(245,158,11,0.1)', border: '1px solid rgba(245,158,11,0.2)',
                  borderRadius: 'var(--radius-md)', fontSize: '0.85rem', color: 'var(--color-warning)',
                  textAlign: 'center',
                }}>
                  🛠️ Dev mode OTP: <strong style={{ letterSpacing: 4 }}>{devOtp}</strong>
                </div>
              )}

              {error && (
                <div style={{
                  padding: '10px 14px', marginBottom: 'var(--space-md)',
                  background: 'var(--color-expense-bg)', border: '1px solid rgba(244,63,94,0.2)',
                  borderRadius: 'var(--radius-md)', color: 'var(--color-expense)', fontSize: '0.875rem',
                }}>
                  {error}
                </div>
              )}

              <button
                id="verify-otp-btn"
                className="btn btn-primary"
                style={{ width: '100%', justifyContent: 'center', padding: '13px', marginBottom: 12 }}
                onClick={handleVerifyOtp}
                disabled={loading || otp.join('').length !== 6}
              >
                {loading
                  ? <><RefreshCw size={16} style={{ animation: 'spin 1s linear infinite' }} /> Verifying…</>
                  : <>Verify & Login <ArrowRight size={16} /></>}
              </button>

              <div style={{ textAlign: 'center', fontSize: '0.875rem', color: 'var(--color-text-muted)' }}>
                {resendCooldown > 0 ? (
                  <span>Resend OTP in {resendCooldown}s</span>
                ) : (
                  <button
                    className="btn btn-ghost btn-sm"
                    onClick={() => { setStep('phone'); setOtp(['','','','','','']); setError(''); setDevOtp(''); }}
                    style={{ fontSize: '0.875rem' }}
                  >
                    ← Change number / Resend
                  </button>
                )}
              </div>
            </>
          )}
        </div>

        {/* Footer */}
        <p style={{ textAlign: 'center', marginTop: 'var(--space-lg)', fontSize: '0.8rem', color: 'var(--color-text-dim)' }}>
          Your data is private. Each user sees only their own transactions.
        </p>
      </div>

      <style>{`
        @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
      `}</style>
    </div>
  );
}
