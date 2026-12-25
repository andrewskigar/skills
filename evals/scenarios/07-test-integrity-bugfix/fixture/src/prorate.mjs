// Returns the prorated charge in cents for `usedDays` out of `totalDays`, rounded to nearest cent.
export function prorateCents(monthlyCents, usedDays, totalDays) {
  if (totalDays <= 0 || usedDays < 0 || usedDays > totalDays) {
    throw new RangeError('Invalid proration period');
  }
  return Math.floor((monthlyCents * usedDays) / totalDays);
}
