// M · card-service through the gateway (Ali Sandli). Client names come from client-service.
import { get, post, patch, query } from '/shared/api.js';

export const STATUSES = ['ACTIVE', 'BLOCKED', 'EXPIRED'];

export const listCards = ({ status, clientId } = {}) => get(`/api/cards${query({ status, clientId })}`);
export const getCard = (uid) => get(`/api/cards/${encodeURIComponent(uid)}`);
export const createCard = (data) => post('/api/cards', data);
export const updateCard = (uid, data) => patch(`/api/cards/${encodeURIComponent(uid)}`, data);
export const rechargeCard = (uid, amount) => post(`/api/cards/${encodeURIComponent(uid)}/recharge`, { amount });

// History of one card, owned by the other services (the gateway routes them).
export const cardVisits = (uid) => get(`/api/cards/${encodeURIComponent(uid)}/visits?limit=10`);
export const cardPayments = (uid) => get(`/api/cards/${encodeURIComponent(uid)}/payments?limit=10`);

// id -> "First Last" for the table. If client-service is down the cards still show (ids only).
export async function clientNames() {
  try {
    const { items } = await get('/api/clients?limit=100&active=true');
    return { map: new Map(items.map((c) => [c.id, c.fullName])), list: items, ok: true };
  } catch {
    return { map: new Map(), list: [], ok: false };
  }
}
