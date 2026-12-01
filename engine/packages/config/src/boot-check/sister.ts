/**
 * The sister site's origin (`GALLERY_ORIGIN` in the shop's app, `SHOP_ORIGIN` in the gallery's —
 * PLAN-V2 §4.3, `../sites/app-hosts`): optional, so never a refusal. A value that is set but
 * malformed is a warning wherever the process runs, since the link it names would silently vanish;
 * an unset one is a warning on a deployed host of a one-app environment, where no two-site list
 * stands in for it. A process that names no app (today's app, or an app that does not say) has
 * each value it sets checked, and is not told about one it leaves unset.
 */
import { sisterOriginProblem } from '../sites/app-hosts'
import { SITE_KEYS, type SiteKey } from '../sites/table'
import type { DeploymentEnvironment, Findings } from './findings'

type Env = Readonly<Record<string, string | undefined>>

export function checkSisterOrigins(
  env: Env,
  environment: DeploymentEnvironment,
  findings: Findings,
  app?: SiteKey,
): void {
  for (const site of app === undefined ? SITE_KEYS : [app]) {
    const problem = sisterOriginProblem(site, env)
    if (problem === null) continue
    if (!problem.absent) findings.warn(problem.subject, problem.message)
    else if (app !== undefined && environment !== 'local') {
      findings.warn(problem.subject, problem.message)
    }
  }
}
