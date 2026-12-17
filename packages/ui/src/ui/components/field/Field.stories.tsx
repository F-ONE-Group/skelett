import type { Meta, StoryObj } from '@storybook/react-vite'
import { Button } from '../button'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '../card'
import { Input } from '../input'
import { Field } from './Field'

const meta = { title: 'Skelett/Components/Field', component: Field } satisfies Meta<typeof Field>
export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  args: { label: 'E-mail address', htmlFor: 'email', children: <Input id="email" type="email" /> },
}

/** A sign-in card, as narrow as a phone: each label over its input, the fields apart. */
export const SignIn: Story = {
  args: Default.args,
  render: () => (
    <Card style={{ maxWidth: 320 }}>
      <CardHeader>
        <CardTitle>Sign in</CardTitle>
        <CardDescription>Sign in to manage organizations and declarations.</CardDescription>
      </CardHeader>
      <CardContent>
        <Field label="E-mail address" htmlFor="sign-in-email">
          <Input id="sign-in-email" type="email" autoComplete="username" />
        </Field>
        <Field label="Password" htmlFor="sign-in-password">
          <Input id="sign-in-password" type="password" aria-describedby="password-rule" />
          <CardDescription id="password-rule">At least 10 characters</CardDescription>
        </Field>
      </CardContent>
      <CardFooter>
        <Button>Sign in</Button>
        <Button variant="ghost">Forgot your password?</Button>
        <Button variant="ghost">Sign up your company</Button>
      </CardFooter>
    </Card>
  ),
}
