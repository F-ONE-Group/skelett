import { useEffect } from 'react'
import './brand.css'

// An app's theme declares its brand on the document, so the stories do too.
export function Brand({ brand }: { brand: string }) {
  useEffect(() => {
    if (brand === 'none') return
    document.documentElement.dataset.brand = brand
    return () => {
      delete document.documentElement.dataset.brand
    }
  }, [brand])
  return null
}
