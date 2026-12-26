import { expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'

// As the backend's seed has them.
const PASSWORD = 'reference-password'

async function signIn(page: Page, login: string, password = PASSWORD) {
  await page.getByLabel('Email').fill(login)
  await page.getByLabel('Password').fill(password)
  await page.getByRole('button', { name: 'Sign in' }).click()
}

/** Types into a field that edits in place: a click opens its editor, Enter commits. */
async function enter(page: Page, label: string, text: string) {
  await page.getByRole('button', { name: label, exact: true }).click()
  await page.keyboard.press('ControlOrMeta+a')
  await page.keyboard.type(text)
  await page.keyboard.press('Enter')
}

test('a signed-out person is sent to sign in, and goes on to the page they asked for', async ({
  page,
}) => {
  await page.goto('/customers/cust_huberlogis')
  await expect(page.getByRole('heading', { name: 'Reference' })).toBeVisible()

  await signIn(page, 'admin@example.test', 'not-the-password')
  await expect(page.getByText('The login or the password is wrong.')).toBeVisible()

  await signIn(page, 'admin@example.test')
  await expect(page.getByRole('heading', { name: 'Huber Logistik' })).toBeVisible()
  await expect(page).toHaveURL(/\/customers\/cust_huberlogis$/)

  await page.getByRole('button', { name: 'Sign out Ada Admin' }).click()
  await expect(page.getByRole('heading', { name: 'Reference' })).toBeVisible()
})

test('a customer is made, changed, refused, acted on and removed', async ({ page }) => {
  const name = `Testfracht ${Date.now()}`
  await page.goto('/')
  await signIn(page, 'admin@example.test')
  await expect(page.getByRole('link', { name: 'Huber Logistik' })).toBeVisible()

  // Made: the stored customer's page takes the new one's place.
  await page.getByRole('button', { name: 'New customer' }).click()
  await enter(page, 'Name', name)
  await page.getByRole('button', { name: 'Save' }).click()
  await expect(page.getByRole('heading', { name })).toBeVisible()
  await expect(page).toHaveURL(/\/customers\/cust_[a-z0-9]{10}$/)
  const id = page.url().split('/').at(-1)!

  // What the operation refuses comes back on the field it names.
  await enter(page, 'Credit limit', '2500')
  await page.getByRole('button', { name: 'Active' }).click()
  await page.getByRole('button', { name: 'Save' }).click()
  await expect(page.getByText('Leave empty for a customer that is not active')).toBeVisible()
  await page.getByRole('button', { name: 'Active' }).click()
  await page.getByRole('button', { name: 'Save' }).click()
  await expect(page.getByText('Unsaved changes')).toBeHidden()

  // An action that is refused says why where it was started.
  await page.getByRole('button', { name: 'Send statement' }).click()
  await expect(page.getByText('There is nobody to send it to')).toBeVisible()

  // Somebody else saves in between: their change is taken, this person's is kept.
  const theirs = await page.request.get(`/api/customers/${id}`)
  await page.request.put(`/api/customers/${id}`, {
    data: { ...(await theirs.json()), contact: 'Anna Huber' },
  })
  await enter(page, 'City', 'Graz')
  await page.getByRole('button', { name: 'Save' }).click()
  await expect(page.getByText('Anna Huber')).toBeVisible()
  await page.getByRole('button', { name: 'Save' }).click()
  await expect(page.getByText('Unsaved changes')).toBeHidden()

  // With a contact the statement goes out, and the history has all of it.
  await page.getByRole('button', { name: 'Send statement' }).click()
  await expect(page.getByText('The statement was sent')).toBeVisible()
  const history = page.getByRole('region', { name: 'History' })
  await expect(history.getByText('Statement sent')).toBeVisible()
  await expect(history.getByText('Graz')).toBeVisible()

  // Removed, after being asked.
  await page.getByRole('button', { name: 'Remove' }).click()
  await page.getByRole('alertdialog').getByRole('button', { name: 'Remove' }).click()
  await expect(page.getByRole('heading', { name: 'Customers' })).toBeVisible()
  await expect(page.getByRole('link', { name })).toBeHidden()
})

test("a grid's view is saved for the person, and is there when they come back", async ({
  page,
}) => {
  const view = `Southward ${Date.now()}`
  await page.goto('/customers')
  await signIn(page, 'admin@example.test')
  await page.getByRole('button', { name: 'Standard' }).click()
  await page.getByRole('menuitem', { name: 'Save as new view…' }).click()
  await page.getByRole('textbox', { name: 'Name' }).fill(view)
  await page.getByRole('button', { name: 'Save', exact: true }).click()
  await expect(page.getByRole('button', { name: view })).toBeVisible()

  await page.reload()
  await page.getByRole('button', { name: 'Standard' }).click()
  await expect(page.getByRole('menuitemradio', { name: view })).toBeVisible()
})

test('a viewer reads, and is shown nothing they may not do', async ({ page }) => {
  await page.goto('/')
  await signIn(page, 'viewer@example.test')
  await expect(page.getByRole('link', { name: 'Huber Logistik' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'New customer' })).toBeHidden()

  await page.getByRole('link', { name: 'Huber Logistik' }).click()
  await expect(page.getByRole('heading', { name: 'Huber Logistik' })).toBeVisible()
  for (const name of ['Save', 'Send statement', 'Remove']) {
    await expect(page.getByRole('button', { name })).toBeHidden()
  }
  // What the pages hide, the API refuses.
  const refused = await page.request.delete('/api/customers/cust_huberlogis')
  expect(refused.status()).toBe(403)
})

test('a person is invited, chooses a password by the mailed link, and is locked out again', async ({
  page,
  browser,
}) => {
  const login = `ina${Date.now()}@example.test`
  await page.goto('/')
  await signIn(page, 'admin@example.test')
  await page.getByRole('link', { name: 'People' }).click()
  await page.getByRole('button', { name: 'Invite a person' }).click()
  // The form's dialog, apart from a toast, which is a dialog to a screen reader too.
  const dialog = page.locator('[data-slot="dialog-content"]')
  await dialog.getByLabel('Email').fill(login)
  await dialog.getByLabel('Name').fill('Ina Invited')
  await dialog.getByRole('button', { name: 'Roles' }).click()
  await page.getByRole('option', { name: 'Viewer' }).click()
  await page.keyboard.press('Escape')
  await dialog.getByRole('button', { name: 'Send invitation' }).click()
  await expect(page.getByText('The invitation was mailed')).toBeVisible()
  await expect(page.getByRole('cell', { name: login })).toBeVisible()

  // What the app mailed her: the link, which she follows in a browser of her own.
  const [mail] = await (await page.request.get('/api/outbox')).json()
  expect(mail).toMatchObject({ to: login, purpose: 'invitation' })
  const hers = await (await browser.newContext()).newPage()
  await hers.goto(new URL(mail.url).pathname)
  await expect(hers.getByRole('heading', { name: 'Welcome, Ina Invited' })).toBeVisible()
  await hers.getByLabel('Password', { exact: true }).fill('a password of her own')
  await hers.getByLabel('Once more').fill('a password of her own')
  await hers.getByRole('button', { name: 'Set password and sign in' }).click()
  // Signed in, with what a viewer holds: the customers, and no way to add one.
  await expect(hers.getByRole('heading', { name: 'Customers' })).toBeVisible()
  await expect(hers.getByRole('button', { name: 'New customer' })).toBeHidden()
  await expect(hers.getByRole('link', { name: 'People' })).toBeHidden()

  // The link opens nothing a second time.
  const again = await (await browser.newContext()).newPage()
  await again.goto(new URL(mail.url).pathname)
  await expect(again.getByRole('heading', { name: 'This link no longer works' })).toBeVisible()

  // Locked, she is signed out at once.
  await page.getByRole('button', { name: 'Ina Invited: actions' }).last().click()
  await page.getByRole('menuitem', { name: 'Name, roles and lock…' }).click()
  await dialog.getByRole('button', { name: 'Locked' }).click()
  await dialog.getByRole('button', { name: 'Save' }).click()
  await expect(dialog).toBeHidden()
  await hers.reload()
  await expect(hers.getByRole('heading', { name: 'Reference' })).toBeVisible()
})
