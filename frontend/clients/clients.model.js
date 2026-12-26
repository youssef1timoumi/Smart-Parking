// M · client-service through the gateway (Med Mohamed Ammari).
import { get, post, put, del, query } from '/shared/api.js';

export const listClients = ({ q, page = 1, limit = 20, active } = {}) =>
  get(`/api/clients${query({ q, page, limit, active })}`);          // { items, total, page, limit }

export const getClient = (id) => get(`/api/clients/${id}`);         // + cards (from card-service)
export const createClient = (data) => post('/api/clients', data);
export const updateClient = (id, data) => put(`/api/clients/${id}`, data);
export const deleteClient = (id) => del(`/api/clients/${id}`);       // deactivates; refused while cards are active

// Only send what the form filled: empty optional fields are left out.
export function clean({ firstName, lastName, email, phone, notes, active }) {
  const out = { firstName, lastName };
  if (email) out.email = email;
  if (phone) out.phone = phone;
  if (notes) out.notes = notes;
  if (active !== undefined) out.active = active;
  return out;
}
