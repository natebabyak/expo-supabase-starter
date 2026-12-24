/** Whether version `current` comes before `minimum`. Both look like "1.2.3". */
export function isOlder(current: string, minimum: string) {
  const a = current.split(".").map(Number);
  const b = minimum.split(".").map(Number);
  for (let part = 0; part < 3; part += 1) {
    const difference = (a[part] ?? 0) - (b[part] ?? 0);
    if (difference !== 0) return difference < 0;
  }
  return false;
}
