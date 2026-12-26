// M · payment-service through the gateway (Med Omar Selmi). Read only: payments come from RabbitMQ events
// (card.recharged -> RECHARGE, visit.closed -> DEBIT).
import { get, query } from '/shared/api.js';

export const listPayments = ({ type, uid, limit = 100 } = {}) => get(`/api/payments${query({ type, uid, limit })}`);
export const summary = () => get('/api/payments/summary');           // { recharges, debits, net }
