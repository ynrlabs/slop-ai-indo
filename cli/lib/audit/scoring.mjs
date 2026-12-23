import { readKnowledgeJson } from '../knowledge.mjs'

export function scoreAuditResults(categoryResults) {
  const rubric = readKnowledgeJson('audit', 'rubric.json')
  const rubricMap = new Map(rubric.categories.map((c) => [c.id, c]))

  const evaluated = []
  const allFindings = []
  const allUnverified = []
  const capsApplied = []

  let findingCounter = 1
  for (const res of categoryResults) {
    const meta = rubricMap.get(res.id)
    if (!meta) continue

    const applicable = res.applicable !== false
    const checks = Array.isArray(res.checks) ? res.checks : []
    const findings = (Array.isArray(res.findings) ? res.findings : []).map((f) => {
      const id = `AUD-${String(findingCounter++).padStart(3, '0')}`
      return {
        id,
        category: res.id,
        categoryName: meta.name,
        priority: f.priority || 'P2',
        status: f.priority === 'P0' || f.priority === 'P1' ? 'FAIL' : 'WARNING',
        title: f.title,
        file: f.file || null,
        line: f.line ?? null,
        evidence: f.evidence,
        impact: f.impact || 'Mengurangi kualitas, keamanan, atau keandalan produksi.',
        recommendation: f.recommendation,
      }
    })

    const unverifiedItems = checks
      .filter((c) => c.status === 'NOT VERIFIED')
      .map((c) => ({
        category: res.id,
        categoryName: meta.name,
        checkId: c.id,
        title: c.title,
        reason: c.reason || 'Tidak dapat diverifikasi secara statis.',
        howToVerify: c.howToVerify || 'Lakukan verifikasi manual atau melalui AI Agent (slop-ai-indo-audit).',
      }))

    allFindings.push(...findings)
    allUnverified.push(...unverifiedItems)

    if (!applicable) {
      evaluated.push({
        id: meta.id,
        name: meta.name,
        description: meta.description,
        weight: meta.weight,
        effectiveWeight: 0,
        applicable: false,
        score: null,
        status: 'N/A',
        verifiedChecks: 0,
        totalChecks: checks.length,
        unverifiedChecks: 0,
        checks,
        findingsCount: 0,
        notes: res.notes || ['Kategori tidak berlaku untuk tipe proyek ini; bobot didistribusikan secara proporsional.'],
      })
      continue
    }

    const totalChecks = checks.length
    const unverifiedCount = unverifiedItems.length
    const verifiedCount = Math.max(0, totalChecks - unverifiedCount)
    const unverifiedRatio = totalChecks > 0 ? unverifiedCount / totalChecks : 1

    const p0Count = findings.filter((f) => f.priority === 'P0').length
    const p1Count = findings.filter((f) => f.priority === 'P1').length
    const p2Count = findings.filter((f) => f.priority === 'P2').length
    const p3Count = findings.filter((f) => f.priority === 'P3').length

    const rawPenalty =
      p0Count * rubric.penalties.P0 +
      p1Count * rubric.penalties.P1 +
      p2Count * rubric.penalties.P2 +
      p3Count * rubric.penalties.P3

    let score = Math.max(0, 100 - rawPenalty)
    const notes = [...(res.notes || [])]

    if (verifiedCount === 0) {
      score = Math.min(score, rubric.caps.categoryUnverifiedOnly)
      notes.push(`Seluruh pemeriksaan belum terverifikasi; skor dibatasi maksimal ${rubric.caps.categoryUnverifiedOnly}.`)
    } else if (unverifiedRatio > rubric.caps.unverifiedRatioThreshold) {
      score = Math.min(score, rubric.caps.categoryWithHighUnverified)
      notes.push(
        `Cakupan verifikasi parsial (${Math.round((1 - unverifiedRatio) * 100)}%); skor dibatasi maksimal ${rubric.caps.categoryWithHighUnverified} untuk mencegah inflasi skor.`,
      )
    }

    if (p0Count > 0) {
      score = Math.min(score, rubric.caps.categoryWithP0)
      notes.push(`Terdapat ${p0Count} temuan P0 Critical; skor kategori dibatasi maksimal ${rubric.caps.categoryWithP0}.`)
    }

    let status = 'PASS'
    if (verifiedCount === 0) status = 'NOT VERIFIED'
    else if (p0Count > 0 || p1Count > 0 || score < 60) status = 'FAIL'
    else if (unverifiedRatio > rubric.caps.unverifiedRatioThreshold) status = 'PARTIAL'
    else if (p2Count > 0 || p3Count > 0 || score < 85) status = 'WARNING'

    evaluated.push({
      id: meta.id,
      name: meta.name,
      description: meta.description,
      weight: meta.weight,
      effectiveWeight: meta.weight,
      applicable: true,
      score: Math.round(score),
      status,
      verifiedChecks: verifiedCount,
      totalChecks,
      unverifiedChecks: unverifiedCount,
      checks,
      findingsCount: findings.length,
      notes,
    })
  }

  // Renormalize weights transparently if any category is N/A
  const applicableCategories = evaluated.filter((c) => c.applicable)
  const weightSum = applicableCategories.reduce((acc, c) => acc + c.weight, 0)
  for (const c of applicableCategories) {
    c.effectiveWeight = weightSum > 0 ? Math.round((c.weight / weightSum) * 1000) / 10 : 0
  }

  let overallScore = applicableCategories.reduce((acc, c) => acc + (c.score * (c.effectiveWeight / 100)), 0)
  overallScore = Math.round(overallScore * 10) / 10

  const counts = {
    P0: allFindings.filter((f) => f.priority === 'P0').length,
    P1: allFindings.filter((f) => f.priority === 'P1').length,
    P2: allFindings.filter((f) => f.priority === 'P2').length,
    P3: allFindings.filter((f) => f.priority === 'P3').length,
    totalFindings: allFindings.length,
    unverified: allUnverified.length,
  }

  const totalChecksAll = applicableCategories.reduce((acc, c) => acc + c.totalChecks, 0)
  const verifiedChecksAll = applicableCategories.reduce((acc, c) => acc + c.verifiedChecks, 0)
  const verificationCoverage = totalChecksAll > 0 ? Math.round((verifiedChecksAll / totalChecksAll) * 100) : 0

  if (counts.P0 > 0 && overallScore > rubric.caps.overallWithP0) {
    overallScore = rubric.caps.overallWithP0
    capsApplied.push(`Overall score capped at ${rubric.caps.overallWithP0} due to ${counts.P0} P0 Critical finding(s).`)
  }
  if (verificationCoverage < 60 && overallScore > 74) {
    overallScore = 74
    capsApplied.push(`Overall score capped at 74 due to low verification coverage (${verificationCoverage}%).`)
  }

  const band = rubric.gradingBands.find((b) => overallScore >= b.min && overallScore <= b.max) || rubric.gradingBands[rubric.gradingBands.length - 1]

  let verdict = rubric.verdicts.needsImprovement
  if (counts.P0 > 0 || overallScore < 50) {
    verdict = rubric.verdicts.rejected
  } else if (overallScore >= 90 && counts.P1 === 0 && verificationCoverage >= 80) {
    verdict = rubric.verdicts.approved
  } else if (overallScore >= 75) {
    verdict = rubric.verdicts.conditional
  }

  const roadmap = {
    P0: allFindings.filter((f) => f.priority === 'P0'),
    P1: allFindings.filter((f) => f.priority === 'P1'),
    P2: allFindings.filter((f) => f.priority === 'P2'),
    P3: allFindings.filter((f) => f.priority === 'P3'),
  }

  return {
    summary: {
      overallScore,
      grade: band.label,
      verdict,
      verificationCoverage,
      capsApplied,
      counts,
    },
    categories: evaluated,
    findings: allFindings,
    unverified: allUnverified,
    roadmap,
  }
}
