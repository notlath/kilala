import { Session, useDraftSession } from '../session'
import Recovery from '../components/Recovery'
import { useContext, useState } from 'react'
import { Button } from '@ui-sdk/react/button'
import LanguageControl, { type LanguageProps } from '../components/LanguageControl'
import ProfileFields from '../components/ProfileFields'
import { createGuest, type Guest, type ProfileDetails } from '../store'

export default function Welcome({ onCreated, ...language }: LanguageProps & { onCreated: (guest: Guest) => void }) {
  const session = useContext(Session)
  const { t } = language
  const [started, setStarted] = useState(false)
  if (started) return <GuestForm t={t} onCreated={onCreated}/>
  return <section className="welcome">
    <h1>{t('welcome.title')}</h1>
    <p>{t('welcome.purpose')}</p>
    <ul>
      <li>{t('welcome.adults')}</li>
      {session.temporary ? <li>{t('recovery.active')}</li> : <>
        <li>{t('welcome.visibility')}</li>
        <li>{t('welcome.loss')}</li>
      </>}
    </ul>
    <LanguageControl {...language}/>
    <Button className="primary" onClick={() => setStarted(true)}>{t('welcome.start')}</Button>
  </section>
}

function GuestForm({ t, onCreated }: Pick<LanguageProps, 't'> & { onCreated: (guest: Guest) => void }) {
  const [details, setDetails] = useState<ProfileDetails>({ nickname: '', pronouns: null })
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<'invalid' | 'storage-failure' | null>(null)

  const session = useDraftSession()
  const create = async (temporary = session.temporary) => {
    setSaving(true)
    setError(null)
    const result = await createGuest(details, temporary)
    setSaving(false)
    if (result.status === 'committed' || result.status === 'temporary') return onCreated(result.guest)
    setError(result.status)
  }

  return <form className="welcome" noValidate onSubmit={event => {
    event.preventDefault()
    if (!saving) create()
  }}>
    <h1>{t('welcome.formTitle')}</h1>
    <ProfileFields t={t} details={details} invalid={error === 'invalid'} autoFocus onChange={setDetails}/>
    {error === 'storage-failure' ? <>
      <p role="alert" className="failure">{t('welcome.saveFailed')}</p>
      <Recovery t={t} retry={() => create()} resume={() => create(true)}/>
    </> : <Button type="submit" className="primary" disabled={saving} focusableWhenDisabled>{t('welcome.continue')}</Button>}
  </form>
}
