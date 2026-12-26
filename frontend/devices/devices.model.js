// M · device-service through the gateway (Youssef Timoumi). Devices register themselves with their heartbeat.
import { get, patch, del } from '/shared/api.js';

export const TYPES = ['GATE', 'SENSOR', 'OTHER'];

export const listDevices = () => get('/api/devices');
export const updateDevice = (id, data) => patch(`/api/devices/${encodeURIComponent(id)}`, data);
export const deleteDevice = (id) => del(`/api/devices/${encodeURIComponent(id)}`);
