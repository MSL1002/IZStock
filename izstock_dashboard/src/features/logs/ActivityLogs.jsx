// src/features/logs/ActivityLog.jsx
import { useEffect, useMemo, useState } from 'react';
import { Alert, Badge, Button, Card, Form, ListGroup, Spinner } from 'react-bootstrap';
import { useDebouncedValue } from '../../hooks/useDebounceValue';
import { useStoreLocations } from '../inventory/useStoreLocations';
import { ACTIONS, actionMeta, describe, formatTime } from './describe';
import { useLogs } from './useLogs';

const PAGE_SIZE = 20;

// <input type="date"> gives "YYYY-MM-DD" in local time. Cover the whole local day.
const dayStart = (d) => (d ? new Date(`${d}T00:00:00`).toISOString() : undefined);
const dayEnd = (d) => (d ? new Date(`${d}T23:59:59.999`).toISOString() : undefined);

export default function ActivityLog({ refreshKey }) {
    const [action, setAction] = useState('');
    const [skuInput, setSkuInput] = useState('');
    const sku = useDebouncedValue(skuInput.trim());
    const [fromDay, setFromDay] = useState('');
    const [toDay, setToDay] = useState('');
    const [pg, setPage] = useState(1);

    const rangeInvalid = Boolean(fromDay && toDay && fromDay > toDay);
    const from = rangeInvalid ? undefined : dayStart(fromDay);
    const to = rangeInvalid ? undefined : dayEnd(toDay);

    const { logs, total, loading, error, refresh } = useLogs({
        pg, pgSize: PAGE_SIZE, action: action || undefined, sku: sku || undefined, from, to, refreshKey,
    });
    const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

    // any filter change starts over at page 1
    useEffect(() => { setPage(1); }, [action, sku, from, to]);

    // shelf IDs are UUIDs, so look up readable names from the map (best effort)
    const locations = useStoreLocations();
    const shelfLabel = useMemo(() => {
        const names = new Map();
        locations.aisles.forEach((a) =>
        a.shelves.forEach((s) => names.set(s.id, `Aisle ${a.number}, ${s.label}`))
        );
        return (id) => names.get(id);
    }, [locations.aisles]);

    const filtering = Boolean(action || sku || fromDay || toDay);
    const clear = () => { setAction(''); setSkuInput(''); setFromDay(''); setToDay(''); };

    return (
        <Card>
        <Card.Header className="d-flex align-items-center">
            <h2 className="h5 mb-0 me-auto">Activity log</h2>
            <Button size="sm" variant="outline-secondary" onClick={refresh} disabled={loading}>
            Refresh
            </Button>
        </Card.Header>

        <Card.Body className="border-bottom">
            <Form.Select
            size="sm" className="mb-2" aria-label="Filter by action"
            value={action} onChange={(e) => setAction(e.target.value)}
            >
            <option value="">All actions</option>
            {ACTIONS.map((a) => <option key={a.value} value={a.value}>{a.label}</option>)}
            </Form.Select>
            <Form.Control
            size="sm" className="mb-2" placeholder="Filter by SKU" aria-label="Filter by SKU"
            value={skuInput} onChange={(e) => setSkuInput(e.target.value)}
            />
            <div className="d-flex gap-2">
            <Form.Control size="sm" type="date" aria-label="From date" value={fromDay}
                            isInvalid={rangeInvalid} max={toDay || undefined}
                            onChange={(e) => setFromDay(e.target.value)} />
            <Form.Control size="sm" type="date" aria-label="To date" value={toDay}
                            isInvalid={rangeInvalid} min={fromDay || undefined}
                            onChange={(e) => setToDay(e.target.value)} />
            </div>
            {rangeInvalid && <div className="text-danger small mt-1">"From" must be on or before "To".</div>}
            {filtering && (
            <Button size="sm" variant="link" className="px-0 mt-1" onClick={clear}>Clear filters</Button>
            )}
        </Card.Body>

        <ListGroup variant="flush" style={{ maxHeight: '50vh', overflowY: 'auto' }}>
            {logs.map((entry) => {
            const meta = actionMeta(entry.action);
            return (
                <ListGroup.Item key={entry.id} className="small">
                <div className="d-flex align-items-center gap-2 mb-1">
                    <Badge bg={meta.variant} text={meta.variant === 'warning' ? 'dark' : undefined}>
                    {meta.label}
                    </Badge>
                    {entry.entityType === 'item' && (
                    <span className="font-monospace text-truncate">{entry.entityId}</span>
                    )}
                    <span className="ms-auto text-muted text-nowrap">{formatTime(entry.performedAt)}</span>
                </div>
                <div>{describe(entry, shelfLabel)}</div>
                <div className="text-muted">by {entry.performedBy}</div>
                </ListGroup.Item>
            );
            })}

            {!loading && !error && logs.length === 0 && (
            <ListGroup.Item className="text-center text-muted py-4">
                {filtering ? 'No activity matches these filters.' : 'No activity yet.'}
            </ListGroup.Item>
            )}
            {loading && (
            <ListGroup.Item className="text-center">
                <Spinner animation="border" size="sm" role="status" aria-label="Loading activity" />
            </ListGroup.Item>
            )}
        </ListGroup>

        {error && (
            <Alert variant="danger" className="m-3 mb-0 d-flex align-items-center" role="alert">
            <span className="me-auto">{error.message}</span>
            <Button size="sm" variant="outline-danger" onClick={refresh}>Retry</Button>
            </Alert>
        )}

        <Card.Footer className="d-flex align-items-center gap-2">
            <span className="text-muted small me-auto">{total} entr{total === 1 ? 'y' : 'ies'}</span>
            <Button size="sm" variant="outline-secondary" disabled={pg <= 1}
                    onClick={() => setPage((p) => p - 1)}>Newer</Button>
            <span className="small">{pg} / {totalPages}</span>
            <Button size="sm" variant="outline-secondary" disabled={pg >= totalPages}
                    onClick={() => setPage((p) => p + 1)}>Older</Button>
        </Card.Footer>
        </Card>
    );
}