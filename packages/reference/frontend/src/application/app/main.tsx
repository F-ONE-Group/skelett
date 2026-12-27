import { initializeAppearance } from '@f-one/skelett'
import { createRoot } from 'react-dom/client'
import '../skelett-adapter/theme/brand.css'
import App from './App'

initializeAppearance()
createRoot(document.getElementById('root')!).render(<App />)
