import type { CSSProperties, ReactNode } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { Button } from '../button'
import { Switch } from './Switch'

const meta = {
  title: 'Skelett/Components/Switch',
  component: Switch,
} satisfies Meta<typeof Switch>
export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  render: () => (
    <label>
      <Switch defaultChecked /> Notifications
    </label>
  ),
}

function Row({ children }: { children: ReactNode }) {
  return (
    <div
      style={{
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        gap: '1rem',
      }}
    >
      {children}
    </div>
  )
}

function Controls() {
  return (
    <div style={{ display: 'grid', gap: '1rem' }}>
      <Row>
        <label>
          <Switch /> Off
        </label>
        <label>
          <Switch defaultChecked /> On
        </label>
        <label>
          <Switch size="sm" defaultChecked /> Small
        </label>
        <label>
          <Switch disabled defaultChecked /> Disabled
        </label>
        <label>
          <Switch aria-invalid="true" /> Invalid
        </label>
      </Row>
      <Row>
        <Button variant="outline">Button</Button>
        <label>
          <Switch defaultChecked /> Beside a button
        </label>
      </Row>
    </div>
  )
}

/** The track takes the theme's control corner, as buttons do, and the thumb follows it. */
export const FollowsTheTheme: Story = {
  render: () => (
    <div style={{ display: 'grid', gap: '2rem' }}>
      <section>
        <p>Skelett's corners</p>
        <Controls />
      </section>
      <section style={{ '--radius-control': '0' } as CSSProperties}>
        <p>An app with square controls</p>
        <Controls />
      </section>
    </div>
  ),
}
