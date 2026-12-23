import React from 'react'
import { day, key } from './model'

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
