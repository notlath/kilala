import { useEffect, useState, type ComponentType } from 'react'
import { Button } from '@ui-sdk/react/button'
import type { Translate } from '../i18n'

export function createLazyScreen<Props extends { t: Translate }>(
  load: () => Promise<{ default: ComponentType<Props> }>,
) {
  const cache: { component?: ComponentType<Props> } = {}

  return function LazyScreen(props: Props) {
    const [Screen, setScreen] = useState<ComponentType<Props> | undefined>(() => cache.component)
    const [failed, setFailed] = useState(false)
    const [attempt, setAttempt] = useState(0)

    useEffect(() => {
      if (Screen) return
      const controller = new AbortController()
      load().then(
        module => {
          cache.component = module.default
          if (!controller.signal.aborted) setScreen(() => module.default)
        },
        () => {
          if (!controller.signal.aborted) setFailed(true)
        },
      )
      return () => controller.abort()
    }, [Screen, attempt])

    if (Screen) return <Screen {...props}/>
    if (failed) return <div className="recovery">
      <p role="alert" className="failure">{props.t('shell.viewFailed')}</p>
      <Button className="primary" onClick={() => { setFailed(false); setAttempt(count => count + 1) }}>
        {props.t('shell.retry')}
      </Button>
    </div>
    return <p aria-live="polite">{props.t('shell.loadingView')}</p>
  }
}
