import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { getApiBaseUrl, localAuth } from '../utils/apiClient';

export default function AuthModal() {
  const { isAuthModalOpen, setIsAuthModalOpen, loginUser } = useAuth();
  const [isSignUp, setIsSignUp] = useState(false);
  const [formData, setFormData] = useState({ name: '', email: '', password: '' });
  const [status, setStatus] = useState('idle');
  const [message, setMessage] = useState('');

  if (!isAuthModalOpen) return null;

  const handleChange = (e) => {
    const { id, value } = e.target;
    setFormData((prev) => ({ ...prev, [id]: value }));
  };

  const handleClose = () => {
    setIsAuthModalOpen(false);
    setStatus('idle');
    setMessage('');
    setFormData({ name: '', email: '', password: '' });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setStatus('loading');
    setMessage('');

    const apiBase = getApiBaseUrl();
    if (!apiBase) {
      const res = localAuth({
        name: formData.name,
        email: formData.email,
        password: formData.password,
        isSignUp,
      });
      if (res.success && res.data) {
        loginUser(res.data);
        setStatus('success');
        setTimeout(() => handleClose(), 600);
      } else {
        setStatus('error');
        setMessage(res.message);
      }
      return;
    }

    const endpoint = isSignUp ? '/api/auth/signup' : '/api/auth/login';
    const payload = isSignUp
      ? { name: formData.name, email: formData.email, password: formData.password }
      : { email: formData.email, password: formData.password };

    fetch(`${apiBase}${endpoint}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    })
      .then((res) => res.json())
      .then((res) => {
        if (res.success && res.data) {
          loginUser(res.data);
          setStatus('success');
          setTimeout(() => {
            handleClose();
          }, 900);
        } else {
          setStatus('error');
          setMessage(res.message || 'Authentication failed.');
        }
      })
      .catch((err) => {
        console.warn('Authentication API offline, creating local collector session.', err);
        const res = localAuth({
          name: formData.name,
          email: formData.email,
          password: formData.password,
          isSignUp,
        });
        if (res.success && res.data) {
          loginUser(res.data);
          setStatus('success');
          setTimeout(() => handleClose(), 700);
        } else {
          setStatus('error');
          setMessage(res.message);
        }
      });
  };

  return (
    <div
      data-lenis-prevent
      className="fixed inset-0 bg-[#0d1943]/75 backdrop-blur-xs z-[980] flex justify-center items-center p-4"
    >
      <div className="absolute inset-0" onClick={handleClose} />

      <div className="bg-white border border-zinc-200 shadow-2xl rounded-2xl w-full max-w-[420px] overflow-hidden relative z-10 p-6 md:p-8">
        <button
          type="button"
          onClick={handleClose}
          className="absolute top-4 right-4 text-zinc-400 hover:text-[#0d1943] p-1.5 rounded-full"
          aria-label="Close Auth Modal"
        >
          ✕
        </button>

        <div className="text-center mb-6">
          <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#1226aa] block mb-1">
            THRIFT DAKAITS COLLECTOR CIRCLE
          </span>
          <h2 className="text-lg font-extrabold text-[#0d1943]" style={{ fontFamily: 'var(--f-accent)' }}>
            {isSignUp ? 'Create Collector Account' : 'Sign In to Archive'}
          </h2>
          <p className="text-xs text-zinc-500 mt-1">
            {isSignUp
              ? 'Register to track archival orders and reserve 1-of-1 vintage drops'
              : 'Enter your credentials to access checkout and order history'}
          </p>
        </div>

        {status === 'success' ? (
          <div className="text-center py-8 space-y-3">
            <div className="w-12 h-12 rounded-full bg-emerald-50 text-emerald-600 border border-emerald-200 flex justify-center items-center mx-auto font-bold">
              ✓
            </div>
            <h4 className="text-sm font-bold text-[#0d1943]">Authenticated</h4>
            <p className="text-xs text-zinc-500">Welcome back to Thrift Dakaits.</p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4 text-left">
            {isSignUp && (
              <div>
                <label htmlFor="name" className="text-xs font-bold text-[#0d1943] uppercase mb-1.5 block">
                  Full Name
                </label>
                <input
                  type="text"
                  id="name"
                  value={formData.name}
                  onChange={handleChange}
                  className="w-full px-4 py-3 border border-zinc-200 focus:border-[#1226aa] rounded-lg text-sm outline-none bg-white"
                  placeholder="Ghansham"
                  required={isSignUp}
                />
              </div>
            )}

            <div>
              <label htmlFor="email" className="text-xs font-bold text-[#0d1943] uppercase mb-1.5 block">
                Email Address
              </label>
              <input
                type="email"
                id="email"
                value={formData.email}
                onChange={handleChange}
                className="w-full px-4 py-3 border border-zinc-200 focus:border-[#1226aa] rounded-lg text-sm outline-none bg-white"
                placeholder="collector@thriftdakaits.com"
                required
              />
            </div>

            <div>
              <label htmlFor="password" className="text-xs font-bold text-[#0d1943] uppercase mb-1.5 block">
                Password
              </label>
              <input
                type="password"
                id="password"
                value={formData.password}
                onChange={handleChange}
                className="w-full px-4 py-3 border border-zinc-200 focus:border-[#1226aa] rounded-lg text-sm outline-none bg-white"
                placeholder="••••••••"
                required
              />
            </div>

            {status === 'error' && <p className="text-rose-600 text-xs">{message}</p>}

            <button
              type="submit"
              disabled={status === 'loading'}
              className="td-btn-pill w-full uppercase tracking-wider text-xs"
            >
              {status === 'loading' ? 'Authenticating...' : isSignUp ? 'Sign Up' : 'Sign In'}
            </button>

            <div className="text-center mt-5 pt-4 border-t border-zinc-100 text-xs">
              <span className="text-zinc-500">
                {isSignUp ? 'Already registered? ' : 'New to Thrift Dakaits? '}
              </span>
              <button
                type="button"
                onClick={() => {
                  setIsSignUp(!isSignUp);
                  setMessage('');
                }}
                className="text-[#1226aa] hover:underline font-bold"
              >
                {isSignUp ? 'Sign In' : 'Create Account'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
