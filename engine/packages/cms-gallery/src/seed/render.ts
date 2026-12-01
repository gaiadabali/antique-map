/** The gallery seed's report as the CLI prints it (DATA.md §4): one block per layer. */
import { render } from '@engine/cms-core/import/report'
import { renderDerivatives } from '@engine/cms-core/seed/derivatives'

import { renderMasters } from './gallery/masters'
import type { GallerySeedRun } from './run'
import { renderGalleryVocabulary } from './vocabulary/seed'

/** A run's lines; `brief` drops the one line per new, updated or unchanged row. */
export function renderGallerySeedRun(
  run: GallerySeedRun,
  options: { brief?: boolean } = {},
): string {
  const lines: string[] = [`[${run.layer}]`]
  if (run.vocabulary) lines.push(...renderGalleryVocabulary(run.vocabulary))
  for (const report of run.imports) lines.push(render(report).trimEnd())
  if (run.marked !== undefined) {
    lines.push(`review marks carried into legacy.categories: ${run.marked} work(s)`)
  }
  if (run.masters) lines.push(renderMasters(run.masters))
  if (run.pictures) lines.push(renderDerivatives(run.pictures))
  const all = lines.join('\n').split('\n')
  return (
    options.brief
      ? all.filter((line) => !/^Row \d+ .*\) (new|updated|unchanged)\b/.test(line))
      : all
  ).join('\n')
}
