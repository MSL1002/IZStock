import { request } from './client';

export function listLogs({ pg, pgSize, action, sku, from, to }, { signal } = {}) {
    const params = new URLSearchParams({ pg, pgSize });
    if (action) params.set('action', action);
    if (sku) params.set('sku', sku);
    if (from) params.set('from', from);
    if (to) params.set('to', to);
    return request(`/logs?${params}`, { signal });
}