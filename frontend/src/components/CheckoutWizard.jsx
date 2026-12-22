import React, { useState, useEffect } from 'react';
import { useBag } from '../context/BagContext';
import { useAuth } from '../context/AuthContext';
import { deductLocalStock, getApiBaseUrl, saveLocalOrder } from '../utils/apiClient';

export default function CheckoutWizard({ isOpen, onClose, onOrderComplete }) {
  const { bagItems, getSubtotal, getDiscountAmount, getTotal, couponCode, clearBag } = useBag();
  const { currentUser } = useAuth();

  const [step, setStep] = useState(1);
  const [customer, setCustomer] = useState({
    name: '',
    email: '',
    address: '',
    city: '',
    zip: '',
  });
  const [payment, setPayment] = useState({
    cardNumber: '',
    cardExpiry: '',
    cardCvv: '',
  });

  const [orderResult, setOrderResult] = useState(null);
  const [status, setStatus] = useState('idle');
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (isOpen && currentUser) {
      setCustomer((prev) => ({
        ...prev,
        name: currentUser.name || '',
        email: currentUser.email || '',
      }));
      setStep(1);
      setStatus('idle');
      setErrorMsg('');
    }
  }, [isOpen, currentUser]);

  if (!isOpen) return null;

  const handleCustomerChange = (e) => {
    const { id, value } = e.target;
    setCustomer((prev) => ({ ...prev, [id]: value }));
  };

  const handlePaymentChange = (e) => {
    const { id, value } = e.target;
    setPayment((prev) => ({ ...prev, [id]: value }));
  };

  const nextStep = (e) => {
    e.preventDefault();
    setStep((s) => s + 1);
  };

  const prevStep = () => {
    setStep((s) => s - 1);
  };

  const handleSubmitOrder = (e) => {
    e.preventDefault();
    setStatus('loading');
    setErrorMsg('');

    const payload = {
      customer,
      items: bagItems,
      subtotal: getSubtotal(),
      discount: getDiscountAmount(),
      total: getTotal(),
      couponCode: couponCode || null,
    };

    const completeLocalOrder = (statusLabel) => {
      const localOrder = {
        orderId: `TD-${Date.now()}`,
        customer: {
          ...customer,
          email: customer.email.toLowerCase(),
        },
        items: bagItems.map((i) => ({
          id: i.id,
          title: i.title,
          price: i.price,
          quantity: i.quantity,
        })),
        totals: {
          subtotal: getSubtotal(),
          discount: getDiscountAmount(),
          total: getTotal(),
        },
        couponCode: couponCode || null,
        status: statusLabel,
        createdAt: new Date().toISOString(),
      };
      deductLocalStock(bagItems);
      saveLocalOrder(localOrder);
      setOrderResult(localOrder);
      setStatus('success');
      setStep(4);
      clearBag();
      if (onOrderComplete) onOrderComplete();
    };

    const apiBase = getApiBaseUrl();
    if (!apiBase) {
      completeLocalOrder('Authenticated & Reserved (Client Archive)');
      return;
    }

    fetch(`${apiBase}/api/orders`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    })
      .then((res) => res.json())
      .then((data) => {
        if (data.success && data.data) {
          saveLocalOrder(data.data);
          setOrderResult(data.data);
          setStatus('success');
          setStep(4);
          clearBag();
          if (onOrderComplete) onOrderComplete();
        } else {
          setStatus('error');
          setErrorMsg(data.message || 'Failed to submit order.');
        }
      })
      .catch((err) => {
        console.warn('API database offline, generating local archival order receipt.', err);
        completeLocalOrder('Reserved (Offline Receipt)');
      });
  };

  return (
    <div
      data-lenis-prevent
      className="fixed inset-0 bg-[#0d1943]/75 backdrop-blur-xs z-[980] flex justify-center items-center p-4"
    >
      {step !== 4 && <div className="absolute inset-0" onClick={onClose} />}

      <div className="bg-white border border-zinc-200 shadow-2xl rounded-2xl w-full max-w-[600px] overflow-hidden relative z-10 p-6 md:p-10 flex flex-col justify-between max-h-[90vh]">
        <div className="flex justify-between items-center border-b border-zinc-100 pb-4 mb-6">
          <div>
            <h2 className="text-lg font-extrabold text-[#0d1943] uppercase tracking-tight" style={{ fontFamily: 'var(--f-accent)' }}>
              Thrift Dakaits Checkout
            </h2>
            {step < 4 && (
              <p className="text-xs text-zinc-500 mt-1">
                Step {step} of 3 — {step === 1 ? 'Collector Details' : step === 2 ? 'Dispatch Address' : 'Payment Authorization'}
              </p>
            )}
          </div>
          {step < 4 && (
            <button
              type="button"
              onClick={onClose}
              className="text-zinc-400 hover:text-[#0d1943] p-1"
              aria-label="Cancel Checkout"
            >
              ✕
            </button>
          )}
        </div>

        <div className="flex-1 overflow-y-auto mb-2">
          {step === 1 && (
            <form onSubmit={nextStep} className="space-y-4">
              <div>
                <label htmlFor="name" className="text-xs font-bold text-[#0d1943] uppercase mb-2 block">
                  Full Name
                </label>
                <input
                  type="text"
                  id="name"
                  value={customer.name}
                  onChange={handleCustomerChange}
                  className="w-full px-4 py-3 border border-zinc-200 focus:border-[#1226aa] rounded-lg text-sm outline-none"
                  placeholder="Ghansham"
                  required
                />
              </div>
              <div>
                <label htmlFor="email" className="text-xs font-bold text-[#0d1943] uppercase mb-2 block">
                  Email Address
                </label>
                <input
                  type="email"
                  id="email"
                  value={customer.email}
                  onChange={handleCustomerChange}
                  className="w-full px-4 py-3 border border-zinc-200 focus:border-[#1226aa] rounded-lg text-sm outline-none"
                  placeholder="collector@thriftdakaits.com"
                  required
                />
              </div>
              <button
                type="submit"
                className="td-btn-pill w-full uppercase tracking-wider text-xs mt-4"
              >
                Continue to Shipping →
              </button>
            </form>
          )}

          {step === 2 && (
            <form onSubmit={nextStep} className="space-y-4">
              <div>
                <label htmlFor="address" className="text-xs font-bold text-[#0d1943] uppercase mb-2 block">
                  Street / Dispatch Address
                </label>
                <input
                  type="text"
                  id="address"
                  value={customer.address}
                  onChange={handleCustomerChange}
                  className="w-full px-4 py-3 border border-zinc-200 focus:border-[#1226aa] rounded-lg text-sm outline-none"
                  placeholder="Model Town Extension"
                  required
                />
              </div>
              <div className="flex gap-4">
                <div className="flex-1">
                  <label htmlFor="city" className="text-xs font-bold text-[#0d1943] uppercase mb-2 block">
                    City
                  </label>
                  <input
                    type="text"
                    id="city"
                    value={customer.city}
                    onChange={handleCustomerChange}
                    className="w-full px-4 py-3 border border-zinc-200 focus:border-[#1226aa] rounded-lg text-sm outline-none"
                    placeholder="Ludhiana"
                    required
                  />
                </div>
                <div className="w-[140px]">
                  <label htmlFor="zip" className="text-xs font-bold text-[#0d1943] uppercase mb-2 block">
                    Postal Code
                  </label>
                  <input
                    type="text"
                    id="zip"
                    value={customer.zip}
                    onChange={handleCustomerChange}
                    className="w-full px-4 py-3 border border-zinc-200 focus:border-[#1226aa] rounded-lg text-sm outline-none"
                    placeholder="141002"
                    maxLength={10}
                    required
                  />
                </div>
              </div>

              <div className="flex gap-4 pt-4">
                <button
                  type="button"
                  onClick={prevStep}
                  className="flex-1 py-3 border border-zinc-200 text-[#0d1943] font-bold text-xs uppercase tracking-wider rounded-full hover:bg-zinc-50"
                >
                  Back
                </button>
                <button
                  type="submit"
                  className="td-btn-pill flex-1 uppercase tracking-wider text-xs"
                >
                  Continue to Payment →
                </button>
              </div>
            </form>
          )}

          {step === 3 && (
            <form onSubmit={handleSubmitOrder} className="space-y-4">
              <div>
                <label htmlFor="cardNumber" className="text-xs font-bold text-[#0d1943] uppercase mb-2 block">
                  Card Number (Simulated)
                </label>
                <input
                  type="text"
                  id="cardNumber"
                  value={payment.cardNumber}
                  onChange={handlePaymentChange}
                  className="w-full px-4 py-3 border border-zinc-200 focus:border-[#1226aa] rounded-lg text-sm outline-none font-mono"
                  placeholder="4111 2222 3333 4444"
                  maxLength={19}
                  required
                />
              </div>
              <div className="flex gap-4">
                <div className="flex-1">
                  <label htmlFor="cardExpiry" className="text-xs font-bold text-[#0d1943] uppercase mb-2 block">
                    Expiry MM/YY
                  </label>
                  <input
                    type="text"
                    id="cardExpiry"
                    value={payment.cardExpiry}
                    onChange={handlePaymentChange}
                    className="w-full px-4 py-3 border border-zinc-200 focus:border-[#1226aa] rounded-lg text-sm outline-none font-mono"
                    placeholder="12/28"
                    maxLength={5}
                    required
                  />
                </div>
                <div className="w-[120px]">
                  <label htmlFor="cardCvv" className="text-xs font-bold text-[#0d1943] uppercase mb-2 block">
                    CVV
                  </label>
                  <input
                    type="text"
                    id="cardCvv"
                    value={payment.cardCvv}
                    onChange={handlePaymentChange}
                    className="w-full px-4 py-3 border border-zinc-200 focus:border-[#1226aa] rounded-lg text-sm outline-none font-mono"
                    placeholder="123"
                    maxLength={4}
                    required
                  />
                </div>
              </div>

              {status === 'error' && <p className="text-rose-600 text-xs">{errorMsg}</p>}

              <div className="flex gap-4 pt-4">
                <button
                  type="button"
                  disabled={status === 'loading'}
                  onClick={prevStep}
                  className="flex-1 py-3 border border-zinc-200 text-[#0d1943] font-bold text-xs uppercase tracking-wider rounded-full hover:bg-zinc-50 disabled:opacity-50"
                >
                  Back
                </button>
                <button
                  type="submit"
                  disabled={status === 'loading'}
                  className="td-btn-pill flex-1 uppercase tracking-wider text-xs"
                >
                  {status === 'loading' ? 'Authorizing...' : `Pay $${getTotal().toFixed(2)}`}
                </button>
              </div>
            </form>
          )}

          {step === 4 && orderResult && (
            <div className="text-center py-4 space-y-4 animate-fade-in">
              <div className="w-14 h-14 rounded-full bg-emerald-50 border border-emerald-200 flex justify-center items-center mx-auto text-emerald-600 text-2xl font-bold">
                ✓
              </div>
              <h3 className="text-lg font-extrabold text-[#0d1943]">Archival Piece Reserved!</h3>
              <p className="text-xs text-zinc-500 max-w-[380px] mx-auto">
                Your Thrift Dakaits order is confirmed and stock has been allocated. Receipt dispatched to {customer.email}.
              </p>

              <div className="bg-zinc-50 rounded-xl border border-zinc-200 p-5 text-left text-xs text-zinc-600 max-w-[420px] mx-auto space-y-2">
                <div className="flex justify-between font-bold text-[#0d1943] pb-2 border-b border-zinc-200">
                  <span>Order ID</span>
                  <span className="font-mono text-[#1226aa]">{orderResult.orderId}</span>
                </div>
                <div className="pt-1">
                  <span className="font-semibold text-[#0d1943] block mb-1">Dispatch To</span>
                  <p>{customer.name}</p>
                  <p>{customer.address}</p>
                  <p>{customer.city}, {customer.zip}</p>
                </div>
                <div className="pt-2 border-t border-zinc-200">
                  <span className="font-semibold text-[#0d1943] block mb-1">Garments</span>
                  {orderResult.items &&
                    orderResult.items.map((item, idx) => (
                      <div key={idx} className="flex justify-between">
                        <span>
                          {item.title} (x{item.quantity})
                        </span>
                        <span className="font-mono">{item.price}</span>
                      </div>
                    ))}
                </div>
                <div className="flex justify-between font-bold text-[#0d1943] pt-2 border-t border-zinc-200">
                  <span>Total Charged</span>
                  <span className="font-mono">
                    ${Number(orderResult.totals?.total || 0).toFixed(2)}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                className="td-btn-pill uppercase tracking-wider text-xs"
              >
                Continue Exploring Archive
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
