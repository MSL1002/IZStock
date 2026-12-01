export const ACTIONS = [
    { value: 'create', label: 'Created', variant: 'success' },
    { value: 'update', label: 'Edited', variant: 'primary' },
    { value: 'delete', label: 'Deleted', variant: 'danger' },
    { value: 'batch_delete', label: 'Batch deleted', variant: 'danger' },
    { value: 'move', label: 'Moved', variant: 'warning' },
    { value: 'move_shelf', label: 'Shelves moved', variant: 'warning' },
    { value: 'move_aisle', label: 'Aisles renumbered', variant: 'warning' },
];

const BY_VALUE = Object.fromEntries(ACTIONS.map((a) => [a.value, a]));
export const actionMeta = (action) => BY_VALUE[action] ?? { label: action, variant: 'secondary' };

// SQLite's datetime('now') has no timezone ("2026-11-30 14:05:00"), and JS would read
// that as local time. The server should send ISO with a Z, but this tolerates both.
export function parseTime(s) {
    const iso = /[zZ]|[+-]\d\d:?\d\d$/.test(s) ? s : `${s.replace(' ', 'T')}Z`;
    return new Date(iso);
}

export const formatTime = (s) =>
    parseTime(s).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' });

const FIELD = { name: 'name', price: 'price', quantity: 'quantity', imageUrl: 'image' };
const show = (v) => (v === null || v === undefined ? 'none' : String(v));

// shelfLabel(id) -> readable text or undefined, deleted shelves fall back to "a shelf".
export function describe(entry, shelfLabel = () => undefined) {
    const d = entry.details ?? {};
    const shelf = (id) => shelfLabel(id) ?? 'a shelf';

    switch (entry.action) {
        case 'create':
            console.log(d.name ? `${d.name}` : 'no name');
            console.log(`Added ${d.name ? `${d.name}` : 'an item'}`);
            return `Added ${d.name ? `${d.name}` : 'an item'}`;
        case 'update': {
            const parts = Object.entries(d.changes ?? {}).map(
                ([f, c]) => `${FIELD[f] ?? f}: ${show(c.from)} → ${show(c.to)}`
            );
            return parts.length ? `Changed ${parts.join(', ')}` : 'Edited the item';
        }
        case 'delete':
            return `Deleted ${d.name ? `"${d.name}"` : 'the item'}`;
        case 'batch_delete':
            return `Deleted ${d.skus?.length ?? 'several'} items`;
        case 'move':
            return `Moved from ${shelf(d.from)} to ${shelf(d.to)}`;
        case 'move_shelf':
            return `Moved ${d.moves?.length ?? 'some'} shelf(s) to other aisles`;
        case 'move_aisle':
            return `Renumbered ${d.moves?.length ?? 'some'} aisle(s)`;
        default:
            return entry.entityType === 'map'
                ? `Saved the store map${d.version ? ` (version ${d.version})` : ''}`
                : entry.action;
    }
}