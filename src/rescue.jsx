import React from 'react'
import { day, key } from './model'

export function DamagedProgress({ raw, settings }) {
  function download() {
    const link = document.createElement('a')
    link.href = URL.createObjectURL(new Blob([raw], { type: 'text/plain;charset=utf-8' }))
    link.download = 'Bankly-Rohdaten-' + day() + '.txt'
    link.click()
    setTimeout(() => URL.revokeObjectURL(link.href), 60000)
  }
  return (
    <section className="box">
      <h2 role="alert">Dein lokaler Lernstand ist beschädigt</h2>
      <p>
        Deine bisherigen Daten bleiben erhalten. Neue Fortschritte gelten nur für diese Sitzung, bis du
        in den Einstellungen eine Sicherung übernimmst oder den Lernstand zurücksetzt.
      </p>
      <button className="secondary wide" onClick={download}>Rohdaten herunterladen</button>
      {settings && <button className="primary wide" onClick={settings}>Zu den Einstellungen</button>}
    </section>
  )
}

// Keeps the saved progress reachable if the app fails to render.
export class Rescue extends React.Component {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  download = () => {
    const saved = Object.keys(localStorage)
      .filter((name) => name.startsWith(key))
      .map((name) => [name, localStorage.getItem(name)])
    const link = document.createElement('a')
    link.href = URL.createObjectURL(
      new Blob([JSON.stringify(Object.fromEntries(saved))], { type: 'application/json' }),
    )
    link.download = 'Bankly-Notfall-' + day() + '.json'
    link.click()
    setTimeout(() => URL.revokeObjectURL(link.href), 60000)
  }
  render() {
    if (!this.state.failed) return this.props.children
    return (
      <main className="session center" role="alert">
        <h1>Da ist etwas schiefgelaufen</h1>
        <p>Dein Lernstand ist noch in diesem Browser gespeichert. Lade Bankly neu, um weiterzulernen.</p>
        <button className="primary wide" onClick={() => location.reload()}>
          Neu laden
        </button>
        <button className="secondary wide" onClick={this.download}>
          Gespeicherte Daten herunterladen
        </button>
      </main>
    )
  }
}
