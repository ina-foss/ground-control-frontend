/**
 * Utility functions for time formatting
 */

export function formatTime(ms: number, majorLabel = false) {
    const totalSeconds = Math.floor(ms / 1000);
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;

    if (majorLabel) {
        return `${pad(hours)}:${pad(minutes)}`;
    }
    return `${pad(minutes)}:${pad(seconds)}`;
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
