import { LocaleContext, SkelettProvider } from '@f-one/skelett'
import { RouterProvider } from '@tanstack/react-router'
import { router } from './router'

export default function App() {
  return (
    <SkelettProvider>
      <LocaleContext value="en-GB">
        <RouterProvider router={router} />
      </LocaleContext>
    </SkelettProvider>
  )
}
