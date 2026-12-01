import { useCallback, useEffect, useState } from 'react';
import { listLogs } from '../../api/logs';

export function useLogs({ pg, pgSize, action, sku, from, to, refreshKey }) {
    const [data, setData] = useState({ logs: [], total: 0 });
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [tick, setTick] = useState(0);
    const refresh = useCallback(() => setTick((t) => t + 1), []);

    useEffect(() => {
        const ctrl = new AbortController();
        setLoading(true);
        setError(null);
        listLogs({ pg, pgSize, action, sku, from, to }, { signal: ctrl.signal })
        .then((res) => setData({ logs: res.items ?? [], total: res.total ?? 0 }))
        .catch((err) => { if (err.name !== 'AbortError') setError(err); })
        .finally(() => { if (!ctrl.signal.aborted) setLoading(false); });
        return () => ctrl.abort();
    }, [pg, pgSize, action, sku, from, to, refreshKey, tick]);

    return { ...data, loading, error, refresh };
}