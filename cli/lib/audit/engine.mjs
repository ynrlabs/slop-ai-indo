import { buildAuditContext } from './context.mjs'
import { scoreAuditResults } from './scoring.mjs'
import { writeAuditArtifacts, renderAuditMarkdown } from './reporter.mjs'
import { analyzeSecurity } from './analyzers/security.mjs'
import { analyzeCodeQuality } from './analyzers/code-quality.mjs'
import { analyzeArchitecture } from './analyzers/architecture.mjs'
import { analyzeDatabase } from './analyzers/database.mjs'
import { analyzeTesting } from './analyzers/testing.mjs'
import { analyzePerformance } from './analyzers/performance.mjs'
import { analyzeMaintainability } from './analyzers/maintainability.mjs'
import { analyzeBestPractices } from './analyzers/best-practices.mjs'
import { analyzeDocumentation } from './analyzers/documentation.mjs'

export function runProjectAudit(targetDir = process.cwd(), options = {}) {
  const ctx = buildAuditContext(targetDir, options)

  const categoryResults = [
    analyzeSecurity(ctx),
    analyzeCodeQuality(ctx),
    analyzeArchitecture(ctx),
    analyzeTesting(ctx),
    analyzeDatabase(ctx),
    analyzePerformance(ctx),
    analyzeMaintainability(ctx),
    analyzeBestPractices(ctx),
    analyzeDocumentation(ctx),
  ]

  const scored = scoreAuditResults(categoryResults)

  const report = {
    schemaVersion: 1,
    generatedAt: new Date().toISOString(),
    project: {
      name: ctx.projectName,
      rootDir: ctx.rootDir,
      stack: ctx.stack.id,
      stackName: ctx.stack.name,
      architecture: ctx.architectureId,
      mode: ctx.mode,
      stats: {
        totalFiles: ctx.files.length,
        totalDirectories: ctx.dirCount,
        productionCodeFiles: ctx.productionCodeFiles.length,
        testCodeFiles: ctx.testCodeFiles.length,
      },
    },
    ...scored,
  }

  let written = {}
  if (options.writeArtifacts !== false) {
    written = writeAuditArtifacts(ctx.rootDir, report, {
      format: options.format || 'both',
      output: options.output || 'PROJECT_AUDIT_REPORT.md',
    })
  }

  return {
    report,
    written,
    markdown: renderAuditMarkdown(report),
  }
}
