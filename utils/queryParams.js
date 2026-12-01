export function optionalQuery(values, dateKeys = []) {
  return Object.fromEntries(Object.entries(values).flatMap(([key, input]) => {
    const value = typeof input === 'string' ? input.trim() : input;
    if (value == null || value === '') return [];
    if (dateKeys.includes(key)) {
      if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return [];
      const date = new Date(value + 'T00:00:00Z');
      if (!Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== value) return [];
    }
    return [[key, value]];
  }));
}
