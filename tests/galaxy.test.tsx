import { expect, test } from 'claude-code/testing'
import { SCENE, SCENE_NAME } from '../hooks/look'

const GLASS = { blur: 18, tint: '#0c0b1d', opacity: 0.5 }

const BACKDROP = {
  plugin: 'galaxy-theme',
  component: 'Backdrop',
  requestId: 'galaxy',
} as const

test('session start sets the full look once: colors, backdrop, style, sound', async ($, on) => {
  // Nothing sits beneath the plugin: these hooks stand for the engine.
  const sets: unknown[] = []
  const logs: string[] = []
  on('ui.log', (_, e) => {
    logs.push(e.text)

    return { value: undefined }
  })
  on('theme.set', (_, e) => {
    sets.push(e)

    return { value: { isDrawn: true, requestId: 'galaxy' } }
  })
  on('session.start', (_, e) => ({ cwd: e.cwd }))

  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })

  expect(logs).toEqual([])
  expect(sets).toHaveLength(1)
  expect(sets[0]).toMatchObject({ backdrop: { scene: SCENE_NAME } })
  const look = sets[0] as Record<string, unknown>
  expect(look.sound).toBeDefined()
  expect(look.style).toBeDefined()
  expect(look.colors).toBeDefined()
})

test('a build that refuses sound gets the look without it', async ($, on) => {
  const sets: Record<string, unknown>[] = []
  const logs: string[] = []
  on('ui.log', (_, e) => {
    logs.push(e.text)

    return { value: undefined }
  })
  on('theme.set', (_, e) => {
    sets.push(e as Record<string, unknown>)
    if ('sound' in e) {
      throw new Error('sound refused')
    }

    return { value: { isDrawn: true, requestId: 'galaxy' } }
  })
  on('session.start', (_, e) => ({ cwd: e.cwd }))

  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })

  // The kit skips a hook that throws, so the refusal reaches the mod as a
  // rejected $.theme.set, which it logs once before stepping down.
  expect(logs).toHaveLength(1)
  expect(sets).toHaveLength(2)
  expect(sets[1]?.sound).toBeUndefined()
  expect(sets[1]?.style).toBeDefined()
})

test('the galaxy backdrop draws as one Svg on desktop and mobile', async $ => {
  for (const surface of ['desktop', 'mobile'] as const) {
    const ui = await $.ui.mount({
      ...BACKDROP,
      surface,
      props: { scene: SCENE_NAME, plugin: 'galaxy-theme', glass: GLASS },
    })

    // drawn() rejects with the surface's refusal when it won't take the scene.
    expect(await ui.drawn()).toMatchObject({ type: 'Svg' })
    const svg = await ui.find({ type: 'Svg' })
    expect(svg).toBeDefined()
    expect(svg?.props.source).toBe(SCENE)
    await ui.unmount()
  }
})

test("another plugin's backdrop is left alone", async $ => {
  const ui = await $.ui.mount({
    ...BACKDROP,
    surface: 'desktop',
    props: { scene: SCENE_NAME, plugin: 'someone-else', glass: GLASS },
  })

  expect(await ui.find({ type: 'Svg' })).toBeUndefined()
  await ui.unmount()
})

test('the scene stays inside what a backdrop accepts', () => {
  expect(SCENE.length).toBeLessThan(55_000)
  for (const banned of ['href', '<image', '<use', 'CDATA', '<!DOCTYPE', '<?', '\\']) {
    expect(SCENE.includes(banned)).toBe(false)
  }
  // No character references and no bare ampersand anywhere.
  expect(SCENE.includes('&')).toBe(false)
  // Every url() points at a local fragment.
  for (const match of SCENE.matchAll(/url\(([^)]*)\)/g)) {
    expect(match[1]?.startsWith('#')).toBe(true)
  }
})
