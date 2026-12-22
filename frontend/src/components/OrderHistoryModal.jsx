import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { getApiBaseUrl, getLocalOrders } from '../utils/apiClient';

export default function OrderHistoryModal({ isOpen, onClose }) {
  const { currentUser } = useAuth();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [expandedOrderId, setExpandedOrderId] = useState(null);

  useEffect(() => {
    if (isOpen && currentUser?.email) {
      setLoading(true);
      setError(null);

      const apiBase = getApiBaseUrl();
      if (!apiBase) {
        const local = getLocalOrders(currentUser.email).sort(
          (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
        );
        setOrders(local);
        setLoading(false);
        return;
      }

      fetch(`${apiBase}/api/orders/history?email=${encodeURIComponent(currentUser.email)}`)
        .then((res) => {
          if (!res.ok) throw new Error('Failed to retrieve order history.');
          return res.json();
        })
        .then((data) => {
          if (data.success) {
            const sortedOrders = (data.data || []).sort(
              (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
            );
            setOrders(sortedOrders);
          } else {
            throw new Error(data.message || 'An error occurred fetching orders.');
          }
        })
        .catch((err) => {
          console.warn('[OrderHistory] Falling back to local order records:', err);
          const local = getLocalOrders(currentUser.email).sort(
            (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
          );
          setOrders(local);
        })
        .finally(() => {
          setLoading(false);
        });
    }
  }, [isOpen, currentUser]);

  if (!isOpen) return null;

  const formatDate = (isoString) => {
    try {
      return new Date(isoString).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return isoString;
    }
  };

  return (
    <div
      data-lenis-prevent
      className="fixed inset-0 bg-[#0d1943]/75 backdrop-blur-xs z-[980] flex justify-center items-center p-4"
    >
      <div className="absolute inset-0" onClick={onClose} />

      <div className="bg-white border border-zinc-200 shadow-2xl rounded-2xl w-full max-w-[680px] overflow-hidden relative z-10 p-6 md:p-10 flex flex-col justify-between max-h-[90vh]">
        <div className="flex justify-between items-center border-b border-zinc-100 pb-4 mb-6">
          <div>
            <h2 className="text-xl font-extrabold text-[#0d1943]" style={{ fontFamily: 'var(--f-accent)' }}>
              Archival Order History
            </h2>
            <p className="text-xs text-zinc-500 mt-1">
              Collector Account: <span className="font-semibold text-[#1226aa]">{currentUser?.email}</span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-zinc-400 hover:text-[#0d1943] p-1.5 rounded-full hover:bg-zinc-100"
            aria-label="Close Order History"
          >
            ✕
          </button>
        </div>

        <div className="flex-1 overflow-y-auto space-y-4 mb-6">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-20">
              <div className="w-9 h-9 border-4 border-[#1226aa] border-t-transparent rounded-full animate-spin" />
              <p className="text-zinc-500 text-xs mt-4">Retrieving archival orders...</p>
            </div>
          ) : error ? (
            <div className="text-center py-12 border border-zinc-100 rounded-xl bg-zinc-50">
              <h4 className="text-sm font-bold text-[#0d1943] mb-1">Failed to Load Orders</h4>
              <p className="text-zinc-500 text-xs">{error}</p>
            </div>
          ) : orders.length === 0 ? (
            <div className="text-center py-16 border border-dashed border-zinc-200 rounded-2xl p-6 bg-zinc-50/60">
              <h4 className="text-sm font-bold text-[#0d1943] mb-1">No Archival Orders Yet</h4>
              <p className="text-zinc-500 text-xs max-w-[300px] mx-auto">
                Reserve a vintage piece from the Hang Rail or Archive Rotation and complete checkout to see your invoice history.
              </p>
            </div>
          ) : (
            orders.map((order) => {
              const isExpanded = expandedOrderId === order.orderId;
              return (
                <div
                  key={order.orderId}
                  className={`border rounded-xl overflow-hidden transition-all ${
                    isExpanded ? 'border-[#1226aa]/40 shadow-md bg-white' : 'border-zinc-200 bg-zinc-50/40'
                  }`}
                >
                  <div
                    onClick={() => setExpandedOrderId(isExpanded ? null : order.orderId)}
                    className="p-4 md:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 cursor-pointer"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-mono text-xs font-bold text-[#1226aa] bg-indigo-50 px-2 py-0.5 rounded border border-indigo-100">
                          {order.orderId}
                        </span>
                        <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full border uppercase tracking-wider bg-emerald-50 text-emerald-700 border-emerald-200">
                          {order.status}
                        </span>
                      </div>
                      <p className="text-xs text-zinc-500">Ordered on {formatDate(order.createdAt)}</p>
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-4">
                      <span className="font-mono font-bold text-[#0d1943] text-sm">
                        ${Number(order.totals?.total || 0).toFixed(2)}
                      </span>
                      <span className="text-xs text-zinc-400">{isExpanded ? '▲' : '▼'}</span>
                    </div>
                  </div>

                  {isExpanded && (
                    <div className="border-t border-zinc-200 bg-white p-4 md:p-5 space-y-4">
                      <div>
                        <h4 className="text-xs font-bold text-[#0d1943] uppercase tracking-wider mb-2">Garments</h4>
                        <div className="divide-y divide-zinc-100 border border-zinc-100 rounded-lg">
                          {order.items.map((item, idx) => (
                            <div key={idx} className="p-3 flex items-center justify-between text-xs">
                              <span className="font-medium text-[#0d1943]">
                                {item.title} <span className="text-zinc-400 font-bold ml-1">x{item.quantity}</span>
                              </span>
                              <span className="font-mono text-zinc-600">{item.price}</span>
                            </div>
                          ))}
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-zinc-100 text-xs">
                        <div>
                          <h5 className="font-bold text-[#0d1943] uppercase tracking-wider text-[10px] mb-1">
                            Dispatch Address
                          </h5>
                          <p className="font-semibold text-zinc-800">{order.customer.name}</p>
                          <p className="text-zinc-600">{order.customer.address}</p>
                          <p className="text-zinc-600">
                            {order.customer.city}, {order.customer.zip}
                          </p>
                          <p className="text-zinc-400 mt-1 italic">Thrift Dakaits Archival Studio</p>
                        </div>

                        <div className="bg-zinc-50 border border-zinc-100 rounded-xl p-3.5 space-y-1.5">
                          <div className="flex justify-between text-zinc-500">
                            <span>Subtotal</span>
                            <span className="font-mono">${Number(order.totals?.subtotal || 0).toFixed(2)}</span>
                          </div>
                          {order.totals?.discount > 0 && (
                            <div className="flex justify-between text-[#1226aa] font-semibold">
                              <span>Discount {order.couponCode ? `(${order.couponCode})` : ''}</span>
                              <span className="font-mono">-${Number(order.totals.discount).toFixed(2)}</span>
                            </div>
                          )}
                          <div className="flex justify-between text-[#0d1943] font-bold text-sm border-t border-zinc-200 pt-1.5">
                            <span>Total</span>
                            <span className="font-mono">${Number(order.totals?.total || 0).toFixed(2)}</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>

        <div className="border-t border-zinc-100 pt-4 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 border border-zinc-200 hover:border-[#0d1943] text-[#0d1943] font-bold text-xs uppercase tracking-wider rounded-full transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
