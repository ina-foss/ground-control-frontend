/**
 * Capitalizes the first letter of a string
 */
export function capitalize(value?: string | null): string {
    if (!value) return '';
    return value.charAt(0).toUpperCase() + value.slice(1);
}

/**
 * format and capitalise ptoject title "mon-projet" -> "Mon projet"
 */
export function formatTitle(value?: string | null): string {
    if (!value) return '';
    const cleaned = value.includes('-') ? value.replace(/-/g, ' ') : value;
    return capitalize(cleaned);
}

/**
 * Returns the first `count` letters of a string in uppercase
 */
export function getInitials(value?: string | null, count = 2, fallback = '?'): string {
    if (!value) return fallback;
    return value.slice(0, count).toUpperCase();
}
