// Parse numbers and arithmetic only. Fractions keep decimal comparisons exact.
// Bound input and nesting before doing any BigInt arithmetic.
function value(raw) {
  if (!raw || raw.length > 256) return null
  const tokens = raw.match(/\d+(?:\.\d+)?|[()+*/-]/g) ?? []
  if (tokens.join('') !== raw.replace(/[ \t]/g, '')) return null
  let i = 0
  function atom() {
    let sign = 1n
    if (tokens[i] === '-' || tokens[i] === '+') sign = tokens[i++] === '-' ? -1n : 1n
    if (tokens[i] === '(') {
      i++
      const [n, d] = sum()
      if (tokens[i++] !== ')') throw Error()
      return [sign * n, d]
    }
    const token = tokens[i++]
    if (!token || !/^\d/.test(token)) throw Error()
    return [sign * BigInt(token.replace('.', '')), 10n ** BigInt(token.split('.')[1]?.length ?? 0)]
  }
  function product() {
    let [n, d] = atom()
    while (tokens[i] === '*' || tokens[i] === '/') {
      const divide = tokens[i++] === '/'
      const [a, b] = atom()
      n *= divide ? b : a
      d *= divide ? a : b
      if (!d) throw Error()
    }
    return [n, d]
  }
  function sum() {
    let [n, d] = product()
    while (tokens[i] === '+' || tokens[i] === '-') {
      const sign = tokens[i++] === '-' ? -1n : 1n
      const [a, b] = product()
      n = n * b + sign * a * d
      d *= b
    }
    return [n, d]
  }
  try {
    const result = sum()
    return i === tokens.length ? result : null
  } catch { return null }
}

export function verifyEvidence(note, evidence) {
  const issues = []
  let equations = 0, tests = 0, skipped = 0
  for (const [source, text] of [['result', note], ['review', evidence]]) {
    const lines = (text ?? '').normalize('NFKC').replace(/[×·]/g, '*').replace(/÷/g, '/')
      .replace(/−/g, '-').split(/\r?\n/)
    const counts = {}
    for (const raw of lines) {
      const line = raw.replace(/^\s*(?:[-*]|\d+[.)])\s+/, '').replace(/\*\*|\x60/g, '')
        .replace(/(?<=\d),(?=\d{3}(?:\D|$))/g, '')
      const count = line.trim().match(/^#\s*(tests|pass|fail|skipped|todo|cancelled)\s+(\d+)$/i)
      if (count) counts[count[1].toLowerCase()] = Number(count[2])
      const summary = line.trim().match(/^(?:#\s*(?:fail|pass|tests)|exit(?:[ _-]?code)?|退出码|失败数)\s*[:=]?\s*(-?\d+)\s*$/i)
      if (summary) {
        tests++
        if (!/^\s*#\s*(pass|tests)/i.test(line) && Number(summary[1]) !== 0)
          issues.push({ source, expression: line.trim(), expected: '0' })
        continue
      }
      const failures = line.match(/\b(\d+)\s+(failed|failures?)\b/i)
      if (failures || /^\s*not ok\s+\d+/i.test(line)) {
        tests++
        if (!failures || Number(failures[1])) issues.push({ source, expression: line.trim().slice(0,160), expected: '0 failures' })
      }
      for (const match of line.matchAll(/[\d.()+*/= \t-]+/g)) {
        const expression = match[0].trim().replace(/\.$/, '')
        if (!expression.includes('=') || !/\d/.test(expression)) continue
        const parts = expression.split('=').map(s => s.trim())
        const values = parts.map(value)
        for (let i = 1; i < values.length; i++) {
          const left = values[i-1], right = values[i]
          if (!left || !right) { skipped++; continue }
          equations++
          const [n, d] = left
          if (n * right[1] !== d * right[0]) {
            issues.push({ source, expression: parts[i-1] + ' = ' + parts[i],
              expected: n % d === 0n ? String(n / d) : String(n) + '/' + String(d) })
          }
        }
      }
    }
    if (counts.tests !== undefined && counts.pass !== undefined && counts.fail !== undefined) {
      const total = counts.pass + counts.fail + (counts.skipped ?? 0) + (counts.todo ?? 0) + (counts.cancelled ?? 0)
      if (total !== counts.tests || counts.tests === 0)
        issues.push({ source, expression: '# tests ' + counts.tests, expected: total ? String(total) : '> 0' })
    }
  }
  return { equations, tests, skipped, issues: issues.slice(0, 8) }
}
