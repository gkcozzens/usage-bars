import { expect, test } from 'claude-code/testing'

const PANE = {
  plugin: 'usage-bars',
  component: 'Pane',
  requestId: 'usage-bars',
  props: {
    title: 'Usage', isFocused: false, bodyColumns: 22, placement: 'widget',
    anchoredEdges: [], scroll: { offset: 0, bodyRows: 10 }, view: {},
  },
} as const

test('draws both bars and follows a new measurement', async ($, on) => {
  on('command.register', () => ({ value: { command: 'usage-bars' } }))
  on('ui.open', () => ({ value: { isPlaced: true } }))
  on('session.usage', () => ({
    value: { startedAt: 0, context: { window: 200000 }, rateLimits: [
      { kind: 'five_hour', percentUsed: 23.5 }, { kind: 'seven_day', percentUsed: 61 },
    ] },
  }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('session.measure', (_, e) => ({ changed: e.changed }))

  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  for (const surface of ['terminal', 'desktop', 'vscode', 'mobile'] as const) {
    const ui = await $.ui.mount({ ...PANE, surface })
    expect((await ui.find({ type: 'Text', text: /^Session/ }))?.text).toBe('Session 23.5%')
    expect((await ui.find({ type: 'Text', text: /^Weekly/ }))?.text).toBe('Weekly 61%')
    await ui.unmount()
  }

  await $.session.measure({
    context: { window: 200000 } as never,
    rateLimits: [{ kind: 'five_hour', percentUsed: 95 }, { kind: 'seven_day', percentUsed: 62 }],
    changed: ['rateLimits'],
  })
  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  expect((await ui.find({ type: 'Text', text: /^Session/ }))?.text).toBe('Session 95%')
  await ui.unmount()
})

test('the band above the prompt shows both bars', async ($, on) => {
  on('command.register', () => ({ value: { command: 'usage-bars' } }))
  on('ui.open', () => ({ value: { isPlaced: true } }))
  on('session.usage', () => ({
    value: { startedAt: 0, context: { window: 200000 }, rateLimits: [
      { kind: 'five_hour', percentUsed: 23.5 }, { kind: 'seven_day', percentUsed: 61 },
    ] },
  }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })

  for (const surface of ['terminal', 'desktop', 'vscode', 'mobile'] as const) {
    const ui = await $.ui.mount({
      plugin: 'usage-bars', component: 'AbovePrompt', surface,
      props: { hasSurvey: false, isCollapsed: false, isWorking: false, maxRows: 10,
        bodyColumns: 80, scroll: { offset: 0, bodyRows: 10 }, view: {} },
    })
    expect((await ui.find({ type: 'Text', text: /^Session/ }))?.text).toContain('23.5%')
    expect((await ui.find({ type: 'Text', text: /^Weekly/ }))?.text).toContain('61%')
    await ui.unmount()
  }
})
