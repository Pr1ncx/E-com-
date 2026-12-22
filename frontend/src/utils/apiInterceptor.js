// Global Fetch Interceptor for Thrift Dakaits
// Intercepts API requests, injects auth headers, and logs network activity.

const originalFetch = window.fetch;

const logListeners = new Set();
let requestLogs = [];

export const getInterceptorConfig = () => {
  return {
    injectAuth: localStorage.getItem('interceptor_inject_auth') !== 'false',
    slowNetwork: localStorage.getItem('interceptor_slow_network') === 'true',
    simulate401: localStorage.getItem('interceptor_simulate_401') === 'true',
    logRequests: localStorage.getItem('interceptor_log_requests') !== 'false',
  };
};

export const updateInterceptorConfig = (key, value) => {
  localStorage.setItem(`interceptor_${key}`, value);
  window.dispatchEvent(new CustomEvent('interceptor-config-changed'));
};

const notifyListeners = () => {
  const currentLogs = [...requestLogs];
  logListeners.forEach(listener => listener(currentLogs));
};

export const subscribeToLogs = (listener) => {
  logListeners.add(listener);
  listener([...requestLogs]);
  return () => {
    logListeners.delete(listener);
  };
};

export const clearInterceptorLogs = () => {
  requestLogs = [];
  notifyListeners();
};

window.fetch = async function (input, init = {}) {
  const startTime = Date.now();
  const config = getInterceptorConfig();

  let url = '';
  if (typeof input === 'string') {
    url = input;
  } else if (input instanceof URL) {
    url = input.href;
  } else if (input && typeof input === 'object' && input.url) {
    url = input.url;
  }

  const backendBaseUrl = (import.meta.env.VITE_API_URL || 'http://localhost:5000').replace(/\/+$/, '');
  let targetUrl = url;

  if (url.startsWith('/api/')) {
    targetUrl = `${backendBaseUrl}${url}`;
  }

  const options = { ...init };
  options.headers = options.headers ? { ...options.headers } : {};

  if (config.injectAuth) {
    const savedUser = localStorage.getItem('thrift_dakaits_session_user');
    if (savedUser) {
      try {
        const user = JSON.parse(savedUser);
        if (user && user.id) {
          options.headers['Authorization'] = `Bearer ${user.id}`;
          options.headers['X-Authenticated-User-Email'] = user.email;
        }
      } catch (e) {
        console.error('[Interceptor] Error parsing session user for Auth header', e);
      }
    }
  }

  const method = options.method || 'GET';
  const timestamp = new Date().toLocaleTimeString();
  const logId = Math.random().toString(36).substring(2, 9);

  const addLogEntry = (status, responseBody, errorMessage = null) => {
    if (!config.logRequests) return;

    let parsedRequestBody = null;
    if (options.body) {
      try {
        parsedRequestBody = JSON.parse(options.body);
      } catch {
        parsedRequestBody = options.body;
      }
    }

    const duration = Date.now() - startTime;
    const newLog = {
      id: logId,
      timestamp,
      url: targetUrl,
      method,
      headers: { ...options.headers },
      requestBody: parsedRequestBody,
      status,
      responseBody,
      error: errorMessage,
      duration
    };

    requestLogs = [newLog, ...requestLogs].slice(0, 100);
    notifyListeners();
  };

  if (config.slowNetwork) {
    await new Promise(resolve => setTimeout(resolve, 1500));
  }

  if (config.simulate401 && targetUrl.includes('/api/')) {
    const mockResponseBody = {
      success: false,
      message: 'Token expired. [Simulated 401 Unauthorized via Interceptor]'
    };

    addLogEntry(401, mockResponseBody, 'Unauthorized (Simulated)');

    setTimeout(() => {
      window.dispatchEvent(new CustomEvent('auth-unauthorized', { detail: mockResponseBody.message }));
    }, 200);

    return new Response(JSON.stringify(mockResponseBody), {
      status: 401,
      statusText: 'Unauthorized',
      headers: { 'Content-Type': 'application/json' }
    });
  }

  try {
    let fetchTarget = targetUrl;
    if (input instanceof Request) {
      fetchTarget = new Request(targetUrl, options);
    }

    const response = await originalFetch(fetchTarget, options);
    const responseClone = response.clone();

    let responseData = null;
    const contentType = responseClone.headers.get('content-type');
    if (contentType && contentType.includes('application/json')) {
      try {
        responseData = await responseClone.json();
      } catch {
        responseData = '[Error parsing JSON response]';
      }
    } else {
      try {
        responseData = await responseClone.text();
      } catch {
        responseData = '[Non-JSON response]';
      }
    }

    if (response.status === 401) {
      window.dispatchEvent(new CustomEvent('auth-unauthorized', {
        detail: responseData?.message || 'Session expired. Please log in again.'
      }));
    }

    addLogEntry(response.status, responseData);
    return response;
  } catch (error) {
    console.error('[Interceptor] Fetch error:', error);
    addLogEntry('FAILED', null, error.message);
    throw error;
  }
};
