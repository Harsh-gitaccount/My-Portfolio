// Camera rail: monotone cubic interpolation, so holds stay perfectly still and nothing overshoots.
export function rail(keys) {
  const t = keys.map((k) => k[0])
  const n = keys.length, dim = keys[0][1].length
  const m = keys.map(() => new Float64Array(dim))
  for (let d = 0; d < dim; d++) {
    const s = []
    for (let i = 0; i < n - 1; i++) s.push((keys[i + 1][1][d] - keys[i][1][d]) / (t[i + 1] - t[i]))
    for (let i = 0; i < n; i++) {
      if (i === 0) m[i][d] = s[0]
      else if (i === n - 1) m[i][d] = s[n - 2]
      else if (s[i - 1] * s[i] <= 0) m[i][d] = 0
      else {
        const h0 = t[i] - t[i - 1], h1 = t[i + 1] - t[i]
        const w1 = 2 * h1 + h0, w2 = h1 + 2 * h0
        m[i][d] = (w1 + w2) / (w1 / s[i - 1] + w2 / s[i])
      }
    }
  }
  const out = new Float64Array(dim)
  return (x) => {
    let i = 0
    while (i < n - 2 && x > t[i + 1]) i++
    const h = t[i + 1] - t[i]
    const u = Math.min(1, Math.max(0, (x - t[i]) / h)), u2 = u * u, u3 = u2 * u
    for (let d = 0; d < dim; d++) {
      out[d] = (2 * u3 - 3 * u2 + 1) * keys[i][1][d] + (u3 - 2 * u2 + u) * h * m[i][d]
        + (3 * u2 - 2 * u3) * keys[i + 1][1][d] + (u3 - u2) * h * m[i + 1][d]
    }
    return out
  }
}
