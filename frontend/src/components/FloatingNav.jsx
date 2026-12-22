import React from 'react';
import { useBag } from '../context/BagContext';
import { useAuth } from '../context/AuthContext';

export default function FloatingNav({ onNavigateSection, onOpenOrderHistory, isPdpOpen }) {
  const { getItemsCount, setIsBagOpen } = useBag();
  const { currentUser, logoutUser, setIsAuthModalOpen } = useAuth();
  const count = getItemsCount();

  return (
    <div className="floating-nav-wrap" aria-label="Primary navigation and cart">
      <div className="floating-pill">
        {!isPdpOpen && (
          <>
            <button
              type="button"
              onClick={() => onNavigateSection('#view-hero')}
              className="hover:text-[#1226aa] transition-colors"
            >
              Home
            </button>
            <span className="text-zinc-300">|</span>
            <button
              type="button"
              onClick={() => onNavigateSection('#view-collection')}
              className="hover:text-[#1226aa] transition-colors"
            >
              Rack
            </button>
            <span className="text-zinc-300">|</span>
            <button
              type="button"
              onClick={() => onNavigateSection('#archive-catalog')}
              className="hover:text-[#1226aa] transition-colors"
            >
              Archive
            </button>
            <span className="text-zinc-300">|</span>
          </>
        )}
        {currentUser ? (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onOpenOrderHistory}
              className="hover:text-[#1226aa] transition-colors"
            >
              Orders
            </button>
            <span className="text-zinc-300">·</span>
            <button
              type="button"
              onClick={logoutUser}
              className="text-rose-600 hover:text-rose-700 transition-colors"
              title={`Signed in as ${currentUser.name}`}
            >
              Sign Out
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setIsAuthModalOpen(true)}
            className="hover:text-[#1226aa] transition-colors"
          >
            Sign In
          </button>
        )}
      </div>

      <button
        type="button"
        onClick={() => setIsBagOpen(true)}
        className="floating-cart"
        aria-label="Open cart drawer"
      >
        <svg
          width="21"
          height="21"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.9"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M6 2L3 6v14a2 2 0 002 2h14a2 2 0 002-2V6l-3-4z" />
          <line x1="3" y1="6" x2="21" y2="6" />
          <path d="M16 10a4 4 0 01-8 0" />
        </svg>
        <span className={`floating-cart__count ${count > 0 ? 'visible' : ''}`}>
          {count}
        </span>
      </button>
    </div>
  );
}
