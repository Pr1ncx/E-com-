import { CATALOG_FALLBACK } from '../data/catalogFallback';

const LOCAL_ORDERS_KEY = 'thrift_dakaits_local_orders';
const LOCAL_MEMBERS_KEY = 'thrift_dakaits_local_members';
const LOCAL_STOCK_KEY = 'thrift_dakaits_local_stock';
const LOCAL_USERS_KEY = 'thrift_dakaits_local_users';

export function assetUrl(path) {
  if (!path) return path;
  if (/^(https?:|data:|blob:)/.test(path)) return path;
  const base = import.meta.env.BASE_URL || '/';
  const cleanBase = base.endsWith('/') ? base : `${base}/`;
  const cleanPath = path.replace(/^\/+/, '');
  return `${cleanBase}${cleanPath}`;
}

export function getApiBaseUrl() {
  const configured = import.meta.env.VITE_API_URL;
  if (configured && configured.trim()) {
    return configured.replace(/\/+$/, '');
  }
  if (typeof window !== 'undefined') {
    const host = window.location.hostname;
    if (host === 'localhost' || host === '127.0.0.1') {
      return 'http://localhost:5000';
    }
  }
  return null;
}

export function getLocalCatalogWithStock() {
  let stockMap = {};
  try {
    stockMap = JSON.parse(localStorage.getItem(LOCAL_STOCK_KEY) || '{}');
  } catch {
    stockMap = {};
  }
  return CATALOG_FALLBACK.map((item) =>
    stockMap[item.id] !== undefined ? { ...item, stock: stockMap[item.id] } : item
  );
}

export function deductLocalStock(items) {
  try {
    const stockMap = JSON.parse(localStorage.getItem(LOCAL_STOCK_KEY) || '{}');
    items.forEach((orderItem) => {
      const baseItem = CATALOG_FALLBACK.find((p) => p.id === orderItem.id);
      const currentStock =
        stockMap[orderItem.id] !== undefined
          ? stockMap[orderItem.id]
          : baseItem?.stock ?? 3;
      stockMap[orderItem.id] = Math.max(0, currentStock - orderItem.quantity);
    });
    localStorage.setItem(LOCAL_STOCK_KEY, JSON.stringify(stockMap));
  } catch (e) {
    console.warn('Could not persist local stock update:', e);
  }
}

export function saveLocalOrder(order) {
  try {
    const existing = JSON.parse(localStorage.getItem(LOCAL_ORDERS_KEY) || '[]');
    existing.unshift(order);
    localStorage.setItem(LOCAL_ORDERS_KEY, JSON.stringify(existing));
  } catch (e) {
    console.warn('Could not persist local order:', e);
  }
}

export function getLocalOrders(email) {
  try {
    const existing = JSON.parse(localStorage.getItem(LOCAL_ORDERS_KEY) || '[]');
    if (!email) return existing;
    return existing.filter(
      (o) => o.customer?.email?.toLowerCase() === email.toLowerCase()
    );
  } catch {
    return [];
  }
}

export function saveLocalMember(email) {
  try {
    const existing = JSON.parse(localStorage.getItem(LOCAL_MEMBERS_KEY) || '[]');
    const normalized = email.toLowerCase();
    if (existing.includes(normalized)) {
      return { success: true, message: 'Email already registered on the archival drop list.' };
    }
    existing.push(normalized);
    localStorage.setItem(LOCAL_MEMBERS_KEY, JSON.stringify(existing));
    return { success: true, message: 'Welcome to the Thrift Dakaits drop circle. Early access enabled.' };
  } catch {
    return { success: true, message: 'Welcome to the Thrift Dakaits drop circle.' };
  }
}

export function localAuth({ name, email, password, isSignUp }) {
  try {
    const users = JSON.parse(localStorage.getItem(LOCAL_USERS_KEY) || '[]');
    const normalizedEmail = email.toLowerCase();
    const existing = users.find((u) => u.email === normalizedEmail);

    if (isSignUp) {
      if (existing) {
        return { success: false, message: 'An account with this email is already registered.' };
      }
      const newUser = {
        id: `user-${Date.now()}`,
        name: name || normalizedEmail.split('@')[0],
        email: normalizedEmail,
        password,
      };
      users.push(newUser);
      localStorage.setItem(LOCAL_USERS_KEY, JSON.stringify(users));
      return { success: true, data: { id: newUser.id, name: newUser.name, email: newUser.email } };
    }

    if (existing) {
      if (existing.password !== password) {
        return { success: false, message: 'Invalid email or password combination.' };
      }
      return { success: true, data: { id: existing.id, name: existing.name, email: existing.email } };
    }

    const guestUser = {
      id: `user-${Date.now()}`,
      name: normalizedEmail.split('@')[0],
      email: normalizedEmail,
      password,
    };
    users.push(guestUser);
    localStorage.setItem(LOCAL_USERS_KEY, JSON.stringify(users));
    return { success: true, data: { id: guestUser.id, name: guestUser.name, email: guestUser.email } };
  } catch {
    return {
      success: true,
      data: {
        id: `user-${Date.now()}`,
        name: name || email.split('@')[0],
        email: email.toLowerCase(),
      },
    };
  }
}
