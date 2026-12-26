// M · visit-service through the gateway (Asitou Diakite). Read only: visits are written by the gate (POST /api/access).
import { get, query } from '/shared/api.js';

export const STATUSES = ['OPEN', 'CLOSED', 'DENIED'];

export const listVisits = ({ status, uid, limit = 100 } = {}) => get(`/api/visits${query({ status, uid, limit })}`);
export const getVisit = (id) => get(`/api/visits/${id}`);
