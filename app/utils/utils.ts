/**
 * Utility functions for time formatting
 */

export function formatTime(ms: number, majorLabel = false) {
    const totalSeconds = Math.floor(ms / 1000);
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;

    if (majorLabel && hours) {
        return `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`;
    }
    return `${pad(minutes)}:${pad(seconds)}`;
}

function splitTime(ms: number) {
    const totalSeconds = Math.floor(ms / 1000);

    return {
        hours: Math.floor(totalSeconds / 3600),
        minutes: Math.floor((totalSeconds % 3600) / 60),
        seconds: totalSeconds % 60,
        milliseconds: Math.floor(ms % 1000),
    };
}

/**
 * Libellé mineur de l'axe : n'affiche que l'unité qui varie à l'échelle
 * courante, les unités supérieures étant portées par le libellé majeur.
 */
export function formatTimelineMinorLabel(ms: number, scale?: string) {
    const { hours, minutes, seconds, milliseconds } = splitTime(ms);

    switch (scale) {
        case 'millisecond':
            return `${pad(seconds)}.${pad(milliseconds, 3)}`;
        case 'second':
            return pad(seconds);
        case 'minute':
            // l'heure est portée par le libellé majeur (cf. patchHourlyMajors)
            return `${pad(minutes)}:${pad(seconds)}`;
        default:
            return `${pad(hours)}h`;
    }
}

/**
 * Libellé majeur de l'axe : le contexte commun aux graduations visibles,
 * vide quand l'échelle courante est déjà l'unité la plus grande (l'heure).
 */
export function formatTimelineMajorLabel(ms: number, scale?: string) {


    const { hours, minutes, seconds } = splitTime(ms);

    switch (scale) {
        case 'millisecond':
        case 'second':
            return `${pad(minutes)}:${pad(seconds)}`;
        case 'minute':
            // la bande majeure couvre une heure (cf. patchHourlyMajors)
            return `${pad(hours)}h`;
        default:
            return '';
    }
}

export function formatDate(date:Date){
  return (date.getMilliseconds() / 1000) + date.getSeconds() + (date.getMinutes() * 60) + (date.getUTCHours() * 3600)
}

export function formatTimeDetailed(ms: number) {
    const totalSeconds = Math.floor(ms / 1000);
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;
    const milliseconds = ms % 1000;

    return `${pad(hours)}:${pad(minutes)}:${pad(seconds)}.${pad(milliseconds, 3)}`;
}

function pad(num, size = 2) {
    return num.toString().padStart(size, '0');
}

/**
 * Extrait la version semver (X.Y.Z) d'une chaîne de dépendance npm.
 * Ex: "^2.1.20-152-pxa-775-2" => "2.1.20"
 * Ex: "file:libs/amalia-2.1.24.tgz" => "2.1.24"
 * @param versionString La chaîne de version npm
 * @returns La version semver ou null si non trouvée
 */
export function extractSemver(versionString: string): string | null {
    const match = versionString.match(/(\d{1,9}\.\d{1,9}\.\d{1,9})/);
    return match ? match[1] : null;
}

export const formatSize = (size: number) => {
    if (size < 1024) return `${size} B`
    return `${Math.round(size / 1024)} KB`
}