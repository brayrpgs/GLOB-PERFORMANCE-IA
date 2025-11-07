export function isDateExpired(prevDate: Date): boolean {
    const currentDate = Date.now();
    const prevTime = prevDate.getTime();

    // Ms diff
    const diff = currentDate - prevTime;

    // 8h on ms
    const eightHours = 8 * 60 * 60 * 1000;

    // See if 8h has passed since prevDate was set
    return diff > eightHours;
}