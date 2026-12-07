import { atom, read, update } from 'claude-code'
import type { Register } from 'claude-code'

import type { Window } from '../types'

const PANE = 'usage-bars'
const windows = atom({ plugin: 'usage-bars', key: 'windows' } as const, [], {
  shape: 'windows-1',
})

const LABELS: Record<string, string> = { five_hour: 'Session', seven_day: 'Weekly' }

function resetsIn(iso?: string): string {
  if (!iso) return ''
  const ms = Date.parse(iso) - Date.now()
  if (!Number.isFinite(ms) || ms <= 0) return 'resets soon'
  const h = Math.floor(ms / 3_600_000)
  const m = Math.floor((ms % 3_600_000) / 60_000)
  if (h >= 24) return `resets in ${Math.floor(h / 24)}d ${h % 24}h`
  return h > 0 ? `resets in ${h}h ${m}m` : `resets in ${m}m`
}

function bar(pct: number, cells: number): [string, string] {
  const filled = Math.round((Math.min(100, Math.max(0, pct)) / 100) * cells)
  return ['█'.repeat(filled), '░'.repeat(cells - filled)]
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    await $.command.register({ name: 'usage-bars', description: 'Show session and weekly usage bars' })
    const u = await $.session.usage()
    await update($, windows, () => u.rateLimits.map(w => ({ ...w })))
    void $.ui.open({ id: PANE, title: 'Usage', placement: 'widget' })
    return next(e)
  })

  on('command.run', { command: 'usage-bars' }, async $ => {
    await $.ui.open({ id: PANE, title: 'Usage', placement: 'widget' })
    return { text: 'Usage bars opened.' }
  })

  on('session.measure', async ($, e, next) => {
    if (e.rateLimits.length > 0) {
      await update($, windows, () => e.rateLimits.map(w => ({ ...w })))
    }
    return next(e)
  })

  on('turn.complete', async ($, e, next) => {
    const done = await next(e)
    const u = await $.session.usage()
    if (u.rateLimits.length > 0) {
      await update($, windows, () => u.rateLimits.map(w => ({ ...w })))
    }
    return done
  })

  on('ui.render', { component: 'Pane', requestId: PANE }, async ($, e) => {
    const { Box, Text } = $.ui.resolve(e)
    const list: Window[] = await read($, windows)
    const shown = ['five_hour', 'seven_day']
      .map(kind => list.find(w => w.kind === kind) ?? { kind, percentUsed: NaN })
    const cells = Math.max(8, Math.min(30, (e.props.bodyColumns ?? 24) - 2))

    return (
      <Box flexDirection="column" gap={1}>
        {shown.map(w => {
          const known = Number.isFinite(w.percentUsed)
          const [full, empty] = bar(known ? w.percentUsed : 0, cells)
          const color = w.percentUsed >= 90 ? 'error' : w.percentUsed >= 70 ? 'warning' : 'claude'
          return (
            <Box flexDirection="column">
              <Text>
                {LABELS[w.kind]} <Text dimColor>{known ? `${w.percentUsed}%` : '—'}</Text>
              </Text>
              <Text>
                <Text color={color}>{full}</Text>
                <Text dimColor>{empty}</Text>
              </Text>
              {known && w.resetsAt && <Text dimColor>{resetsIn(w.resetsAt)}</Text>}
            </Box>
          )
        })}
        {list.length === 0 && <Text dimColor>Waiting for the first reply…</Text>}
      </Box>
    )
  })

  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    if (e.props.hasSurvey) return next(e)
    const list: Window[] = await read($, windows)
    const { Box, Text } = $.ui.resolve(e)
    if (list.length === 0) {
      return <Text dimColor>Usage: waiting for the first reading…</Text>
    }
    const cells = Math.max(5, Math.min(12, Math.floor((e.props.bodyColumns - 30) / 2)))

    return (
      <Box flexDirection="row" gap={2}>
        {['five_hour', 'seven_day'].map(kind => {
          const w = list.find(x => x.kind === kind)
          if (!w) return null
          const [full, empty] = bar(w.percentUsed, cells)
          const color = w.percentUsed >= 90 ? 'error' : w.percentUsed >= 70 ? 'warning' : 'claude'
          return (
            <Text>
              <Text dimColor>{LABELS[kind]} </Text>
              <Text color={color}>{full}</Text>
              <Text dimColor>{empty}</Text>
              <Text dimColor> {w.percentUsed}%</Text>
            </Text>
          )
        })}
      </Box>
    )
  })
}
