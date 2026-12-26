// M · auth-service users through the gateway (Arij Abidi). ADMIN only.
import { get, post, put, del } from '/shared/api.js';

export const ROLES = ['ADMIN', 'AGENT'];

export const listUsers = () => get('/api/users');
export const createUser = (data) => post('/api/users', data);
export const updateUser = (id, data) => put(`/api/users/${id}`, data);
export const deleteUser = (id) => del(`/api/users/${id}`);
