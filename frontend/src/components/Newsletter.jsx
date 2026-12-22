import React, { useState } from 'react';
import { getApiBaseUrl, saveLocalMember } from '../utils/apiClient';

export default function Newsletter() {
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState('idle');
  const [msg, setMsg] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    setStatus('loading');
    setMsg('');

    const apiBase = getApiBaseUrl();
    if (!apiBase) {
      const res = saveLocalMember(email);
      setStatus('success');
      setMsg(res.message);
      setEmail('');
      return;
    }

    fetch(`${apiBase}/api/members`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ email }),
    })
      .then((res) => res.json())
      .then((data) => {
        if (data.success) {
          setStatus('success');
          setMsg(data.message);
          setEmail('');
        } else {
          setStatus('error');
          setMsg(data.message || 'Subscription failed.');
        }
      })
      .catch((err) => {
        console.warn('API connection offline, simulating local drop circle signup.', err);
        const res = saveLocalMember(email);
        setStatus('success');
        setMsg(res.message);
        setEmail('');
      });
  };

  return (
    <section className="bg-[#1226aa] text-white py-20 px-4 md:px-8 text-center">
      <div className="max-w-[640px] mx-auto space-y-5">
        <span className="inline-block text-[11px] font-bold tracking-[0.2em] uppercase bg-white/10 border border-white/20 px-4 py-1.5 rounded-full">
          GIVE CLOTHES A SECOND CHANCE
        </span>
        <h2
          className="text-2xl md:text-4xl font-extrabold tracking-tight uppercase"
          style={{ fontFamily: 'var(--f-accent)' }}
        >
          Join the Archival Drop List
        </h2>
        <p className="text-white/75 text-sm md:text-base leading-relaxed">
          Get early access to curated 90s–2000s drops, 1-of-1 storefront arrivals, and collector discount codes like{' '}
          <span className="font-mono font-bold text-[#fdf699]">ARCHIVE10</span>.
        </p>

        {status !== 'success' ? (
          <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-3 max-w-[490px] mx-auto pt-3">
            <input
              type="email"
              placeholder="Enter your email address"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="flex-1 px-4 py-3.5 rounded-full text-sm text-[#0d1943] placeholder-zinc-400 bg-white outline-none"
              required
            />
            <button
              type="submit"
              disabled={status === 'loading'}
              className="px-7 py-3.5 bg-[#0d1943] hover:bg-black text-white font-bold text-xs tracking-wider uppercase rounded-full transition-colors"
            >
              {status === 'loading' ? 'Joining...' : 'Join Drop →'}
            </button>
          </form>
        ) : (
          <div className="bg-white/15 border border-white/25 rounded-2xl p-4 max-w-[440px] mx-auto text-white text-sm font-semibold animate-fade-in">
            {msg}
          </div>
        )}

        {status === 'error' && <p className="text-amber-300 text-xs mt-2">{msg}</p>}
      </div>
    </section>
  );
}
