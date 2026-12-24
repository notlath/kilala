import { useContext } from 'react'
import { Button } from '@ui-sdk/react/button'
import type { Translate } from '../i18n'
import { Session } from '../session'

export function StorageNotice({ t }: { t: Translate }) {
  const { notice } = useContext(Session)
  return notice && <p role="alert">{t(`recovery.${notice}`)}</p>
}

type RecoveryProps = {
  t: Translate
  retry: () => void
  resume?: () => void
  loading?: boolean
}

export default function Recovery({ t, retry, resume, loading }: RecoveryProps) {
  const session = useContext(Session)
  return <div className="recovery">
    <Button className="primary" onClick={retry}>{t(loading ? 'shell.retry' : 'recovery.retry')}</Button>
    <p>{t('recovery.warning')}</p>
    <Button className="edit" onClick={() => {
      session.start()
      resume?.()
    }}>{t('recovery.start')}</Button>
  </div>
}
