/**
 * Isolated, device-only walkthrough for a checkout without Supabase settings.
 * Anyone controlling this browser can change its storage. Use fictional data only.
 * Neither identities nor documents are ever transferred to a cloud account.
 */
export interface Account {
  id: string
  name: string
  email: string
}
type RecordOnDevice = Account & { salt: string; verifier: string }

const prefix = 'derun:preview:v1:'
const activeKey = prefix + 'active'
const accountKey = (email: string) => prefix + 'account:' + email.toLowerCase()
const identity = ({ id, email, name }: Account): Account => ({ id, email, name })

function find(email: string): RecordOnDevice | null {
  return JSON.parse(localStorage.getItem(accountKey(email)) ?? 'null')
}

/** Keep the session tab-scoped, but keep the sample account across visits. */
export function restorePreview(): Account | null {
  const email = sessionStorage.getItem(activeKey)
  const account = email && find(email)
  return account ? identity(account) : null
}

async function verifier(password: string, salt: string) {
  const encoder = new TextEncoder()
  const material = await crypto.subtle.importKey('raw', encoder.encode(password), 'PBKDF2', false, [
    'deriveBits',
  ])
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt: encoder.encode(salt), iterations: 600000, hash: 'SHA-256' },
    material,
    256,
  )
  return btoa(String.fromCharCode(...new Uint8Array(bits)))
}

/** Derive a verifier with a unique salt. The form password is never stored. */
export async function openPreview(email: string, password: string, newName?: string): Promise<Account> {
  if (!globalThis.crypto?.subtle) throw new Error('Use localhost or HTTPS to run the local preview.')
  email = email.trim().toLowerCase()
  let record = find(email)
  if (newName !== undefined) {
    if (record) throw new Error('A local account already uses this address.')
    const salt = crypto.randomUUID()
    const hash = await verifier(password, salt)
    if (find(email)) throw new Error('A local account already uses this address.')
    record = {
      id: crypto.randomUUID(),
      email,
      name: newName.trim() || email.split('@')[0],
      salt,
      verifier: hash,
    }
    localStorage.setItem(accountKey(email), JSON.stringify(record))
  } else if (!record || record.verifier !== (await verifier(password, record.salt))) {
    throw new Error('Incorrect preview email or password.')
  }
  sessionStorage.setItem(activeKey, email)
  return identity(record)
}

export function renamePreview(account: Account, name: string) {
  const old = find(account.email)
  if (!old || old.id !== account.id) throw new Error('The local account is unavailable.')
  localStorage.setItem(accountKey(old.email), JSON.stringify({ ...old, name }))
  return { ...account, name }
}

export function closePreview() {
  sessionStorage.removeItem(activeKey)
}
