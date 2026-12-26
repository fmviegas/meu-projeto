export function checkBounds(min: number, max: number): void {
  if (!Number.isSafeInteger(min) || !Number.isSafeInteger(max) || min < 0 || max < min) {
    throw new RangeError('Expected integer bounds with 0 <= min <= max');
  }
}
