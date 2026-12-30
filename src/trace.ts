export function trace(raw: readonly number[]) {
  let stable = 0
  const filtered = raw.map((n, i) => {
    if (i > 0 && raw[i - 1] === n) stable = n
    return stable
  })
  const rises = (values: readonly number[]) =>
    values.flatMap((v, i) => (v === 1 && !values[i - 1] ? [i + 1] : []))
  return { filtered, rawRises: rises(raw), cleanRises: rises(filtered) }
}
