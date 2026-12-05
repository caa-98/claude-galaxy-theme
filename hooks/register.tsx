import type { Register } from 'claude-code'
import { BASE, FULL, NO_SOUND, PAINT_PROBLEM, SCENE, SCENE_ALT, SCENE_NAME } from './look'

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    if (PAINT_PROBLEM !== undefined) {
      $.ui.log(`galaxy-theme: ${PAINT_PROBLEM}`)
    }

    // A build that doesn't know `sound` or `style` refuses the whole set, so
    // step down until one is taken.
    for (const look of [FULL, NO_SOUND, BASE]) {
      try {
        const set = await $.theme.set(look)
        if (!set.isDrawn) {
          // The terminal and VS Code draw no look: expected there, so keep it off screen.
          const isPainted = e.surface === 'desktop' || e.surface === 'mobile'
          $.ui.log(`galaxy-theme: ${set.reason}`, { to: isPainted ? 'transcript' : 'debug' })
        }
        break
      } catch (error) {
        $.ui.log(`galaxy-theme: ${String(error)}`)
      }
    }

    return next(e)
  })

  on('ui.render', { component: 'Backdrop' }, ($, e, next) => {
    // Every plugin's hook hears every backdrop: draw only the one this mod set.
    const isOurs = e.props.plugin === 'galaxy-theme' && e.props.scene === SCENE_NAME
    if ((e.surface !== 'desktop' && e.surface !== 'mobile') || !isOurs) {
      return next(e)
    }

    const { Svg } = $.ui.resolve(e)

    return <Svg source={SCENE} alt={SCENE_ALT} isInteractive />
  })
}
