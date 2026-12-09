import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/golos-text'
import { App } from './App'
import { browserStorage, readTheme } from './storage'
import './styles.css'

const systemTheme = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
const initialTheme = readTheme(browserStorage, systemTheme)
document.documentElement.dataset.theme = initialTheme

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App initialTheme={initialTheme} />
  </StrictMode>,
)
