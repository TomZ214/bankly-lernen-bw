import React, { useEffect, useState } from 'react'
import {
  getSettings,
  handleAuthCallback,
  onAuthChange,
  login,
  signup,
  oauthLogin,
  requestPasswordRecovery,
  updateUser,
  acceptInvite,
} from '@netlify/identity'
import {
  Cloud,
  CloudDownload,
  CloudUpload,
  UserRound,
  LogOut,
  Trash2,
  ArrowRight,
  RefreshCw,
} from 'lucide-react'
import { plural, restore, sum } from './model'
import { decode } from './backup'
import { Dialog } from './session'
import { endLogin, isKept, keepLogin, lastLogin, renewLogin } from './keep-login'

export function useAccount() {
  const [account, set] = useState({ ready: false })
  useEffect(() => {
    let active = true,
      off
    async function load() {
      let callback = null,
        user = null,
        error = ''
      try {
        if (new URLSearchParams(location.hash.slice(1)).has('error')) throw Error()
        callback = await handleAuthCallback()
        user = callback?.user || (await lastLogin())
      } catch {
        if (location.hash) history.replaceState(null, '', location.pathname + location.search)
        error = 'Die Anmeldung ist fehlgeschlagen oder der Link ist abgelaufen. Bitte melde dich erneut an.'
        user = await lastLogin().catch(() => null)
      }
      if (!active) return
      keepLogin()
      set({ ready: true, open: !!callback || !!error, user, error, callback })
      off = onAuthChange((event, user) => {
        // Logging out can itself trigger a final SDK refresh. It isn't a new sign-in.
        if (event === 'token_refresh' && !isKept()) return
        keepLogin()
        // The SDK also says "logout" when only the network was missing.
        if (event === 'logout' && isKept()) return
        if (event === 'login' || event === 'logout') set({ ready: true, open: true, user })
        else set((a) => ({ ...a, user }))
      })
    }
    // Phones stop the app in the background, so an old session is renewed as soon as somebody looks at it again.
    async function renew() {
      if (document.hidden || !isKept()) return
      if ((await renewLogin().catch(() => undefined)) === null && active && !isKept())
        set({ ready: true, user: null, error: 'Deine Anmeldung ist abgelaufen. Bitte melde dich erneut an.' })
    }
    load().then(renew)
    addEventListener('online', renew)
    document.addEventListener('visibilitychange', renew)
    return () => {
      active = false
      off?.()
      removeEventListener('online', renew)
      document.removeEventListener('visibilitychange', renew)
    }
  }, [])
  return { ...account, clearCallback: () => set((a) => ({ ...a, error: '', callback: null })) }
}

const labels = {
  login: 'Anmelden',
  signup: 'Konto erstellen',
  reset: 'Link anfordern',
  recovery: 'Neues Passwort speichern',
  invite: 'Einladung annehmen',
}
function Login({ account }) {
  const initial = account.callback?.type
  const [mode, setMode] = useState(['invite', 'recovery'].includes(initial) ? initial : 'login')
  const [notice, notify] = useState(account.error),
    [busy, wait] = useState(false)
  const [settings, configure] = useState()
  const [email, setEmail] = useState('')
  const change = (m) => {
    setMode(m)
    notify('')
  }
  const setup = () => {
    configure(undefined)
    getSettings()
      .then(configure)
      .catch(() => configure(null))
  }
  const special = mode === 'recovery' || mode === 'invite'
  useEffect(() => {
    if (!special) setup()
  }, [special])
  async function submit(e) {
    e.preventDefault()
    if (busy) return
    const password = new FormData(e.currentTarget).get('password')
    wait(true)
    notify('')
    try {
      if (mode === 'login') await login(email.trim(), password)
      if (mode === 'signup') {
        await signup(email.trim(), password)
        change('login')
        notify('Schau in dein Postfach und bestätige deine E-Mail-Adresse über den Link von Bankly.')
      }
      if (mode === 'reset') {
        await requestPasswordRecovery(email.trim())
        change('login')
        notify('Falls ein Konto zur Adresse existiert, erhältst du einen Link zum Zurücksetzen.')
      }
      if (mode === 'recovery') {
        await updateUser({ password })
        account.clearCallback()
      }
      if (mode === 'invite') await acceptInvite(account.callback.token, password)
    } catch (e) {
      notify(
        e.status === 429
          ? 'Zu viele Versuche. Bitte warte einen Moment.'
          : mode === 'login'
            ? 'Anmeldung fehlgeschlagen. Prüfe E-Mail, Passwort und die Bestätigung deiner Adresse.'
            : mode === 'signup'
              ? 'Konto konnte nicht erstellt werden. Prüfe deine Angaben oder fordere einen neuen Passwort-Link an.'
              : 'Das hat nicht geklappt. Versuch es erneut oder fordere einen neuen Link an.',
      )
    } finally {
      wait(false)
    }
  }
  const google = () => {
    try {
      oauthLogin('google')
    } catch (e) {
      if (e.message !== 'Redirecting to OAuth provider') notify('Google-Anmeldung derzeit nicht möglich.')
    }
  }
  const emailEnabled = special || settings?.providers.email
  return (
    <>
      <h3 className="withicon">
        <UserRound /> {special ? labels[mode] : 'Dein Bankly-Konto'}
      </h3>
      {!special && (
        <p>
          Du lernst als Gast auf diesem Gerät. Mit einem Konto kannst du deinen Lernstand sichern und auf ein
          anderes Gerät mitnehmen.
        </p>
      )}
      {notice && (
        <p className="account-note" role="status">
          {notice}
        </p>
      )}
      {!special && settings === undefined && <p role="status">Anmeldung wird geladen …</p>}
      {!special && settings !== undefined && !settings?.providers.google && !emailEnabled && (
        <>
          <p>Der Kontodienst ist gerade nicht erreichbar. Du kannst als Gast weiterlernen.</p>
          <button className="secondary" onClick={setup}>
            <RefreshCw size={17} />
            Erneut versuchen
          </button>
        </>
      )}
      {settings?.providers.google && mode !== 'reset' && (
        <button className="secondary wide" disabled={busy} onClick={google}>
          Mit Google fortfahren <ArrowRight size={17} />
        </button>
      )}
      {emailEnabled && (
        <form key={mode} onSubmit={submit}>
          {!special && mode !== 'reset' && !settings.disableSignup && (
            <div className="login-tabs">
              {['login', 'signup'].map((m) => (
                <button
                  type="button"
                  disabled={busy}
                  key={m}
                  aria-pressed={mode === m}
                  onClick={() => change(m)}
                >
                  {m === 'login' ? 'Anmelden' : 'Registrieren'}
                </button>
              ))}
            </div>
          )}
          {mode === 'reset' && <strong>Passwort zurücksetzen</strong>}
          {!special && (
            <label>
              E-Mail-Adresse
              <input
                type="email"
                autoComplete="email"
                name="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </label>
          )}
          {mode !== 'reset' && (
            <label>
              {mode === 'login' ? 'Passwort' : 'Neues Passwort · mindestens 10 Zeichen'}
              <input
                type="password"
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                name="password"
                minLength={mode === 'login' ? 1 : 10}
                required
              />
            </label>
          )}
          <button type="submit" className="primary wide" disabled={busy}>
            {busy ? 'Einen Moment …' : labels[mode]}
          </button>
          {mode === 'login' && (
            <button type="button" className="account-link" disabled={busy} onClick={() => change('reset')}>
              Passwort vergessen?
            </button>
          )}
          {mode === 'reset' && (
            <button type="button" className="account-link" disabled={busy} onClick={() => change('login')}>
              Zurück zur Anmeldung
            </button>
          )}
        </form>
      )}
      <small>
        Netlify Identity verwaltet die Anmeldung und speichert dafür Sitzungsdaten im Browser. Dein Gastprofil
        bleibt getrennt. Nur wenn du „Im Konto sichern“ wählst, wird dein Lernstand hochgeladen.
      </small>
    </>
  )
}

function describe(data) {
  return sum(data.days) + ' XP · ' + plural(Object.keys(data.done).length, 'Lektion', 'Lektionen')
}
async function request(user, method, revision, data) {
  await renewLogin().catch(() => undefined)
  const headers = { 'X-Bankly-Account': user.id }
  if (revision) headers['X-Bankly-Revision'] = revision
  if (data) headers['Content-Type'] = 'application/json'
  const res = await fetch('/.netlify/functions/lernstand', {
    method,
    headers,
    cache: 'no-store',
    credentials: 'same-origin',
    body: data ? JSON.stringify({ version: 2, profile: data }) : undefined,
  })
  if (!res.ok) throw res.status
  return res.json()
}
function Storage({ account: { user, callback }, data, update }) {
  const [guest] = useState(() => restore())
  const [snapshot, setSnapshot] = useState()
  const [busy, wait] = useState(false)
  const [action, ask] = useState(null)
  const [notice, notify] = useState(
    callback?.type === 'confirmation' ? 'Deine E-Mail-Adresse ist bestätigt.' : '',
  )
  const saved = snapshot?.profile
  async function run(method) {
    wait(true)
    ask(null)
    try {
      if (method === 'logout') return await endLogin()
      const file = await request(user, method, snapshot?.revision, method === 'PUT' ? data : undefined)
      const profile = method === 'PUT' ? data : file.backup ? decode(JSON.stringify(file.backup)) : null
      setSnapshot({ ...file, profile })
      if (method === 'PUT') notify('Im Konto gesichert. Änderungen sicherst du erneut per Knopfdruck.')
      if (method === 'DELETE') notify('Sicherung im Konto gelöscht. Der lokale Stand bleibt erhalten.')
    } catch (error) {
      if (method === 'logout') {
        notify('Abmelden fehlgeschlagen. Bitte versuche es erneut.')
        return
      }
      setSnapshot(undefined)
      notify(
        error === 409
          ? 'Auf einem anderen Gerät wurde eine neuere Sicherung gespeichert. Bitte lade die Übersicht neu.'
          : [401, 403].includes(error)
            ? 'Bitte melde dich erneut an, um auf die Sicherung zuzugreifen.'
            : 'Die Sicherung ist gerade nicht verfügbar. Dein lokaler Stand bleibt erhalten.',
      )
    } finally {
      wait(false)
    }
  }
  useEffect(() => {
    run('GET')
  }, [])
  const confirm = (task, title, body) => ask({ task, title, body })
  const take = (source, title) =>
    confirm(
      () => {
        update(source)
        ask(null)
        notify('Lernstand auf diesem Gerät übernommen.')
      },
      title,
      'Der gesicherte Lernstand (' + describe(source) + ') ersetzt den Lernstand auf diesem Gerät (' +
        describe(data) + '). Du übernimmst auch die gesicherten Einstellungen. Dein Gastprofil und die Online-Sicherung bleiben unverändert.',
    )
  return (
    <>
      <div className="between">
        <h3 className="withicon">
          <UserRound />
          Dein Konto
        </h3>
        <button className="account-link" disabled={busy} onClick={() => run('logout')}>
          <LogOut size={16} />
          Abmelden
        </button>
      </div>
      <strong>{user.email}</strong>
      <p>Auf diesem Gerät · {describe(data)}</p>
      {(Object.keys(guest.days).length > 0 || guest.subjects.length > 0) && (
        <button
          className="secondary wide"
          disabled={busy}
          onClick={() => take(guest, 'Gastfortschritt übernehmen?')}
        >
          Gastfortschritt übernehmen · {sum(guest.days)} XP
        </button>
      )}
      <section className="cloud-section">
        <h3 className="withicon">
          <Cloud />
          Online-Sicherung
        </h3>
        <p>
          Deine Lernaktivität, Prüfungsergebnisse und Einstellungen werden nur auf Knopfdruck bei Netlify
          gesichert. Nach der Anmeldung auf einem anderen Gerät kannst du sie hier laden.
        </p>
        {snapshot && (
          <strong>
            {saved
              ? describe(saved) +
                ' · ' +
                new Date(snapshot.savedAt).toLocaleString('de-DE', { dateStyle: 'short', timeStyle: 'short' })
              : 'Noch keine Sicherung im Konto'}
          </strong>
        )}
        {busy && <p role="status">Einen Moment …</p>}
        {notice && (
          <p className="account-note" role="status">
            {notice}
          </p>
        )}
        {!busy && !snapshot && (
          <button className="secondary" onClick={() => run('GET')}>
            <RefreshCw size={17} />
            Übersicht neu laden
          </button>
        )}
        {snapshot && (
          <button
            className="primary wide"
            disabled={busy}
            onClick={() =>
              saved
                ? confirm(
                    () => run('PUT'),
                    'Online-Sicherung ersetzen?',
                    describe(data) + ' ersetzen deine bisherige Online-Sicherung (' + describe(saved) + ').',
                  )
                : run('PUT')
            }
          >
            <CloudUpload size={19} />
            Im Konto sichern
          </button>
        )}
        {saved && (
          <>
            <button
              className="secondary wide"
              disabled={busy}
              onClick={() => take(saved, 'Vom Konto laden?')}
            >
              <CloudDownload size={19} />
              Vom Konto laden
            </button>
            <button
              className="account-link"
              disabled={busy}
              onClick={() =>
                confirm(
                  () => run('DELETE'),
                  'Online-Sicherung löschen?',
                  'Der gesicherte Lernstand wird dauerhaft aus deinem Konto entfernt. Die Daten in diesem Browser bleiben erhalten.',
                )
              }
            >
              <Trash2 size={16} />
              Online-Sicherung löschen
            </button>
          </>
        )}
      </section>
      <small>
        Dein Kontoprofil bleibt nach dem Abmelden lokal in diesem Browser gespeichert. Verwende dafür ein
        eigenes Gerät.
      </small>
      {action && (
        <Dialog close={() => ask(null)}>
          <h2 id="dialogtitle">{action.title}</h2>
          <p>{action.body}</p>
          <button className="primary wide" onClick={action.task}>
            {action.title.slice(0, -1)}
          </button>
          <button className="secondary wide" onClick={() => ask(null)}>
            Abbrechen
          </button>
        </Dialog>
      )}
    </>
  )
}

export function Account(props) {
  const { account } = props
  return (
    <article className="box account">
      {account.user && account.callback?.type !== 'recovery' ? (
        <Storage {...props} />
      ) : (
        <Login account={account} />
      )}
    </article>
  )
}
