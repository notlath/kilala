import { request, writeForProfile } from '../store/database'
import { validAllowance, type AllowanceSetting } from '../store/records'

export async function planHeaders(profileId: string, temporary: { current: AllowanceSetting['value'] | null } | null) {
  const day = new Date().toISOString().slice(0, 10)
  const headers = (id: string) => ({
    'Content-Type': 'application/json',
    'x-plan-guest': id,
    'x-plan-request': day + '/' + crypto.randomUUID(),
  })
  if (temporary) {
    if (temporary.current?.day !== day) temporary.current = { day, id: crypto.randomUUID() }
    return headers(temporary.current.id)
  }
  return writeForProfile(profileId, ['settings'], async tx => {
    const settings = tx.objectStore('settings')
    const saved: AllowanceSetting | undefined = await request(settings.get('allowance'))
    if (saved && validAllowance(saved.value) && saved.value.day === day) return headers(saved.value.id)
    const id = crypto.randomUUID()
    await request(settings.put({ key: 'allowance', value: { day, id } } satisfies AllowanceSetting))
    return headers(id)
  })
}
