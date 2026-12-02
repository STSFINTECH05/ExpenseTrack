import {
  API_BASE_URL,
  getAuthToken as getClientAuthToken,
  apiFetch as clientApiFetch,
} from '../apiClient';

/**
 * Centralized API & Authentication Scoping Utility for STS FINTECH PRIVATE LIMITED
 * Ensures all API calls strictly inject the authenticated user's JWT token
 * in the 'Authorization: Bearer <token>' header along with user identification.
 */

export { API_BASE_URL };

/**
 * Retrieve the current authenticated user's JWT token from localStorage
 */
export function getAuthToken() {
  return getClientAuthToken();
}

/**
 * Retrieve the current logged-in user object from localStorage
 */
export function getCurrentUser() {
  try {
    const userStr = localStorage.getItem('sts_user');
    if (userStr) {
      return JSON.parse(userStr);
    }
  } catch (e) {}
  return null;
}

/**
 * Generate standard headers with Authorization Bearer token and user-scoping identifiers
 */
export function getAuthHeaders(extraHeaders = {}) {
  const token = getAuthToken();
  const user = getCurrentUser();

  const headers = {
    'Content-Type': 'application/json',
    ...extraHeaders,
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  if (user?.id || user?.email) {
    headers['x-user-id'] = String(user.id || user.email);
    headers['x-user-email'] = String(user.email || user.id);
  }

  return headers;
}

/**
 * Perform a fetch request pre-configured with user Authorization Bearer token headers
 */
export async function apiFetch(endpoint, options = {}) {
  const headers = getAuthHeaders(options.headers || {});
  return clientApiFetch(endpoint, {
    ...options,
    headers,
  });
}
