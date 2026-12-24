import { useState } from 'react'
import { Button } from '@ui-sdk/react/button'
import type { Translate } from '../i18n'
import { useDraftSession } from '../session'
import { saveProfile, type Profile, type ProfileDetails, type SaveProfileResult } from '../store'
import ProfileFields from './ProfileFields'
import Recovery from './Recovery'

type ProfileFormProps = {
  t: Translate
  profile: Profile
  onSaved: (profile: Profile) => void
  // The guest kept the details another tab stored.
  onKeep: () => void
}

export default function ProfileForm({ t, profile, onSaved, onKeep }: ProfileFormProps) {
  const session = useDraftSession()
  // The profile this draft started from, so a change in another tab is noticed.
  const [started] = useState(profile)
  const [details, setDetails] = useState<ProfileDetails>({ nickname: profile.nickname, pronouns: profile.pronouns })
  const [busy, setBusy] = useState(false)
  const [failure, setFailure] = useState<Exclude<SaveProfileResult, { profile: Profile }> | null>(null)

  const save = async (expected = started, temporary = session.temporary) => {
    setBusy(true)
    setFailure(null)
    const result = await saveProfile(expected, details, temporary)
    setBusy(false)
    if (result.status === 'committed' || result.status === 'temporary') return onSaved(result.profile)
    setFailure(result)
  }

  return <form className="profile" noValidate onSubmit={event => {
    event.preventDefault()
    if (!busy && failure?.status !== 'conflict') save()
  }}>
    <ProfileFields t={t} details={details} invalid={failure?.status === 'invalid'} onChange={setDetails}/>
    {failure?.status === 'storage-failure' && <>
      <p role="alert" className="failure">{t('welcome.saveFailed')}</p>
      <Recovery t={t} retry={() => save()} resume={() => save(started, true)}/>
    </>}
    {failure?.status === 'conflict' && <>
      <p role="alert" className="failure">{t('settings.conflict')}</p>
      <section aria-label={t('settings.compare')} className="comparison">
        <strong>{t('recovery.stored')}</strong>
        <span>{describe(t, failure.current)}</span>
        <Button className="edit" onClick={onKeep}>{t('settings.keep')}</Button>
        <strong>{t('recovery.draft')}</strong>
        <span>{describe(t, details)}</span>
        <Button className="primary" onClick={() => save(failure.current)}>{t('recovery.replace')}</Button>
      </section>
    </>}
    {failure?.status !== 'storage-failure' && failure?.status !== 'conflict' &&
      <Button type="submit" className="primary" disabled={busy} focusableWhenDisabled>{t('settings.save')}</Button>}
  </form>
}

function describe(t: Translate, { nickname, pronouns }: ProfileDetails) {
  return pronouns ? `${nickname} · ${t(`pronouns.${pronouns}`)}` : nickname
}
