import React, { useState } from 'react';
import { useBag } from '../context/BagContext';
import { useAuth } from '../context/AuthContext';
import { assetUrl } from '../utils/apiClient';

export default function CartDrawer({ onOpenCheckout }) {
  const {
    bagItems,
    removeFromBag,
    increaseQuantity,
    decreaseQuantity,
    getSubtotal,
    getDiscountAmount,
    getShipping,
    getTax,
    getTotal,
    isBagOpen,
    setIsBagOpen,
    couponCode,
    applyCoupon,
    removeCoupon,
  } = useBag();

  const { currentUser, setIsAuthModalOpen } = useAuth();
  const [promoInput, setPromoInput] = useState('');
  const [promoMsg, setPromoMsg] = useState({ type: '', text: '' });

  const handleApplyPromo = (e) => {
    e.preventDefault();
    if (!promoInput.trim()) return;
    const res = applyCoupon(promoInput);
    if (res.success) {
      setPromoMsg({ type: 'success', text: res.message });
      setPromoInput('');
    } else {
      setPromoMsg({ type: 'error', text: res.message });
    }
  };

  const handleCheckoutClick = () => {
    if (!currentUser) {
      setIsAuthModalOpen(true);
    } else {
      setIsBagOpen(false);
      onOpenCheckout();
    }
  };

  const freeShippingThreshold = 150;
  const subtotal = getSubtotal();
  const progressPercent = Math.min((subtotal / freeShippingThreshold) * 100, 100);
  const remainingForFreeShipping = Math.max(0, freeShippingThreshold - subtotal);

  return (
    <>
      {/* Royal Blue Translucent Backdrop */}
      <div
        onClick={() => setIsBagOpen(false)}
        style={{ backgroundColor: 'rgba(18, 38, 170, 0.86)' }}
        className={`fixed inset-0 backdrop-blur-[2px] z-[950] transition-opacity duration-300 ${
          isBagOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
      />

      {/* Slide-out Basket Drawer */}
      <aside
        aria-label="Shopping cart drawer"
        data-lenis-prevent
        className={`fixed top-0 right-0 w-full max-w-[440px] h-screen bg-white border-l border-zinc-200 shadow-2xl z-[960] flex flex-col transition-transform duration-500 ease-out ${
          isBagOpen ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        {/* Header */}
        <div className="px-7 py-6 border-b border-zinc-200 flex justify-between items-center">
          <h3 className="text-lg font-bold text-[#1a1a4e] flex items-center gap-2" style={{ fontFamily: 'var(--f-accent)' }}>
            Cart
            <span className="text-sm font-mono font-medium text-zinc-500">
              ({bagItems.reduce((acc, i) => acc + i.quantity, 0)})
            </span>
          </h3>
          <button
            type="button"
            onClick={() => setIsBagOpen(false)}
            className="text-[#0d1943] hover:opacity-60 p-1.5 rounded-full border border-zinc-200 transition-opacity"
            aria-label="Close cart drawer"
          >
            ✕
          </button>
        </div>

        {/* Free Shipping Bar */}
        {subtotal > 0 && (
          <div className="px-7 py-3.5 bg-indigo-50/70 border-b border-zinc-100">
            <p className="text-xs text-[#0d1943] font-medium mb-2">
              {remainingForFreeShipping > 0 ? (
                <>
                  Add <span className="font-bold">${remainingForFreeShipping.toFixed(2)}</span> more for{' '}
                  <span className="font-bold">FREE GLOBAL SHIPPING</span>
                </>
              ) : (
                <span className="text-emerald-700 font-bold">
                  Unlocked: Free Global Shipping on this drop!
                </span>
              )}
            </p>
            <div className="w-full h-1.5 bg-zinc-200 rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-500 ${
                  remainingForFreeShipping > 0 ? 'bg-[#1226aa]' : 'bg-emerald-500'
                }`}
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>
        )}

        {/* Basket Items */}
        <div className="flex-1 overflow-y-auto px-7 py-2 flex flex-col">
          {bagItems.length === 0 ? (
            <div className="text-center py-24 text-zinc-400">
              <h4 className="text-sm font-bold text-[#0d1943] uppercase mb-1 tracking-wider">
                Your thrift basket is empty
              </h4>
              <p className="text-xs text-zinc-500">
                Browse the hang rail or archive rotation to reserve a vintage piece.
              </p>
            </div>
          ) : (
            bagItems.map((item) => {
              const dotColor = item.dots?.[0] || '#0d1943';
              return (
                <div key={item.id} className="flex gap-4 py-5 border-b border-zinc-200 items-start">
                  <div
                    className="w-24 h-24 rounded-md flex items-center justify-center p-2 flex-shrink-0 overflow-hidden"
                    style={{ backgroundColor: item.stageBg || '#f4f4f5' }}
                  >
                    <img
                      className="max-h-full max-w-full object-contain"
                      src={assetUrl(item.cutoutImg || item.image)}
                      alt={item.title}
                    />
                  </div>

                  <div className="flex-1 flex flex-col gap-1">
                    <button
                      type="button"
                      onClick={() => removeFromBag(item.id)}
                      className="text-[11px] text-[#0d1943] underline hover:opacity-60 self-start"
                    >
                      Remove from basket
                    </button>
                    <h4 className="text-sm font-bold text-[#1a1a4e] leading-snug">{item.title}</h4>
                    <div className="flex items-center gap-1.5 text-[11px] text-zinc-500">
                      <span
                        className="w-2.5 h-2.5 rounded-full border border-black/15 flex-shrink-0"
                        style={{ backgroundColor: dotColor }}
                      />
                      <span>{item.shortVariant || item.category}</span>
                    </div>
                    <div className="text-xs font-mono font-bold text-[#0d1943] mt-0.5">
                      ${(Number(item.priceVal || 0) * item.quantity).toFixed(2)}
                    </div>

                    <div className="inline-flex items-center border border-zinc-200 mt-2 self-start h-8">
                      <button
                        type="button"
                        onClick={() => decreaseQuantity(item.id)}
                        className="w-8 h-full hover:bg-zinc-100 text-[#0d1943] flex justify-center items-center"
                        aria-label="Decrease quantity"
                      >
                        −
                      </button>
                      <span className="px-2.5 text-xs font-bold text-[#1a1a4e]">{item.quantity}</span>
                      <button
                        type="button"
                        onClick={() => increaseQuantity(item.id)}
                        className="w-8 h-full hover:bg-zinc-100 text-[#0d1943] flex justify-center items-center"
                        aria-label="Increase quantity"
                      >
                        +
                      </button>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Summary & Checkout */}
        {bagItems.length > 0 && (
          <div className="px-7 py-6 border-t border-zinc-200 bg-zinc-50 space-y-3.5">
            <form onSubmit={handleApplyPromo} className="flex gap-2">
              <input
                type="text"
                placeholder="PROMO CODE (e.g. ARCHIVE10)"
                value={promoInput}
                onChange={(e) => setPromoInput(e.target.value)}
                className="flex-1 text-xs border border-zinc-200 rounded-lg px-3 py-2 text-[#0d1943] bg-white placeholder-zinc-400 focus:outline-none focus:border-[#1226aa]"
              />
              <button
                type="submit"
                className="px-4 py-2 bg-[#0d1943] text-white text-xs font-bold rounded-lg hover:bg-[#1226aa] transition-colors uppercase tracking-wider"
              >
                Apply
              </button>
            </form>

            {promoMsg.text && (
              <p className={`text-[11px] font-medium ${promoMsg.type === 'success' ? 'text-emerald-700' : 'text-rose-600'}`}>
                {promoMsg.text}
              </p>
            )}

            {couponCode && (
              <div className="flex justify-between items-center bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2">
                <span className="text-xs font-bold text-emerald-800 uppercase">Code Active: {couponCode}</span>
                <button
                  type="button"
                  onClick={removeCoupon}
                  className="text-xs text-emerald-700 hover:text-rose-600 underline font-semibold"
                >
                  Remove
                </button>
              </div>
            )}

            <div className="text-xs text-zinc-600 space-y-1.5 pt-1">
              <div className="flex justify-between">
                <span>Subtotal</span>
                <span className="font-mono font-semibold text-[#0d1943]">${subtotal.toFixed(2)}</span>
              </div>
              {getDiscountAmount() > 0 && (
                <div className="flex justify-between text-emerald-700 font-medium">
                  <span>Discount</span>
                  <span className="font-mono">-${getDiscountAmount().toFixed(2)}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span>Shipping</span>
                <span className="font-mono font-semibold text-[#0d1943]">
                  {getShipping() === 0 ? 'FREE' : `$${getShipping().toFixed(2)}`}
                </span>
              </div>
              <div className="flex justify-between">
                <span>Est. Tax (8%)</span>
                <span className="font-mono font-semibold text-[#0d1943]">${getTax().toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-sm font-extrabold text-[#0d1943] pt-2 border-t border-zinc-200">
                <span>Total</span>
                <span className="font-mono">${getTotal().toFixed(2)}</span>
              </div>
            </div>

            {!currentUser && (
              <p className="text-[11px] text-amber-700 text-center font-semibold bg-amber-50 border border-amber-200 rounded py-2">
                Sign in to finalize archival order &amp; reserve stock.
              </p>
            )}

            <button
              type="button"
              onClick={handleCheckoutClick}
              className="td-btn-pill w-full uppercase tracking-wider text-xs"
            >
              <span>{currentUser ? 'Go to Checkout' : 'Sign In to Checkout'}</span>
              <span>→</span>
            </button>
          </div>
        )}
      </aside>
    </>
  );
}
