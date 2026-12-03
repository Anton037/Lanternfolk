// Round fractional emissions probabilistically, preserving the rate at any frame cap.
export function particleCount(rate, dt) {
  const expected = Math.max(0, rate * dt);
  const whole = Math.floor(expected);
  return whole + Number(Math.random() < expected - whole);
}
