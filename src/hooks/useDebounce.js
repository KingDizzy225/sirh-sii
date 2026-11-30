import { useState, useEffect } from 'react';

/**
 * Retarde la propagation d'une valeur (ex. champ de recherche) pour éviter
 * des recalculs ou filtrages synchrones à chaque frappe clavier.
 */
export function useDebounce(value, delay = 180) {
    const [debouncedValue, setDebouncedValue] = useState(value);

    useEffect(() => {
        const timer = setTimeout(() => setDebouncedValue(value), delay);
        return () => clearTimeout(timer);
    }, [value, delay]);

    return debouncedValue;
}
