import { createRoot } from 'react-dom/client'
import { Component, type ReactNode } from 'react'
import { App } from './App'
import './styles/app.css'

/** A crash should never strand someone away from their records. */
class Guard extends Component<{ children: ReactNode }, { e: boolean }> {
  state = { e: false }
  static getDerivedStateFromError() { return { e: true } }
  render() { return this.state.e ? <main className="flow"><h1>Something went wrong</h1><p className="soft">Your records are still saved on this device.</p><button className="btn gold" onClick={() => { location.hash = 'today'; location.reload() }}>Reload</button></main> : this.props.children }
}
createRoot(document.getElementById('root')!).render(<Guard><App /></Guard>)
