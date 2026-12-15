import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState } from 'react'
import {
  Workspace,
  WorkspaceBar,
  WorkspaceEmpty,
  WorkspacePane,
  WorkspacePanes,
  WorkspaceTab,
  WorkspaceTabs,
} from './Workspace'
import {
  WorkspaceMenu,
  WorkspaceMenuAction,
  WorkspaceMenuActions,
  WorkspaceMenuContent,
  WorkspaceMenuFooter,
  WorkspaceMenuItem,
  WorkspaceMenuSection,
  WorkspaceMenuSections,
  WorkspaceMenuTrigger,
} from './WorkspaceMenu'
import { PlusIcon } from '../Icons'

const meta = {
  title: 'Skelett/Components/Workspace',
  component: Workspace,
  parameters: { layout: 'fullscreen' },
} satisfies Meta<typeof Workspace>

export default meta
type Story = StoryObj<typeof meta>

const sections = {
  Operations: ['Dispatch', 'Orders', 'Tours'],
  Fleet: ['Trucks', 'Trailers', 'Drivers'],
  'Master data': ['Customers', 'Carriers'],
}

interface Page {
  name: string
  preview?: boolean
  unsaved?: boolean
}

function WorkspaceExample({ initial }: { initial: Page[] }) {
  const [pages, setPages] = useState(initial)
  const [active, setActive] = useState(initial.at(0)?.name)
  const open = (name: string) => {
    if (!pages.some((page) => page.name === name)) setPages([...pages, { name }])
    setActive(name)
  }
  const close = (name: string) => {
    const left = pages.filter((page) => page.name !== name)
    setPages(left)
    if (active === name) setActive(left.at(-1)?.name)
  }
  const keep = (name: string) =>
    setPages(pages.map((page) => (page.name === name ? { ...page, preview: false } : page)))

  return (
    // The story's frame is the size container the workspace fills.
    <div style={{ blockSize: '28rem', containerType: 'size' }}>
      <Workspace>
        <WorkspaceBar>
          <WorkspaceMenu>
            <WorkspaceMenuTrigger aria-label="Menu">
              <PlusIcon data-icon="" />
            </WorkspaceMenuTrigger>
            <WorkspaceMenuContent aria-label="Menu">
              <WorkspaceMenuActions label="New">
                <WorkspaceMenuAction onClick={() => open('New order')}>
                  <PlusIcon data-icon="inline-start" />
                  Order
                </WorkspaceMenuAction>
              </WorkspaceMenuActions>
              <WorkspaceMenuSections>
                {Object.entries(sections).map(([title, names]) => (
                  <WorkspaceMenuSection key={title} title={title}>
                    {names.map((name) => (
                      <WorkspaceMenuItem key={name} onClick={() => open(name)}>
                        {name}
                      </WorkspaceMenuItem>
                    ))}
                  </WorkspaceMenuSection>
                ))}
              </WorkspaceMenuSections>
              <WorkspaceMenuFooter>Everything here opens as a tab.</WorkspaceMenuFooter>
            </WorkspaceMenuContent>
          </WorkspaceMenu>
          <WorkspaceTabs label="Open pages">
            {pages.map(({ name, preview, unsaved }) => (
              <WorkspaceTab
                key={name}
                id={`tab-${name}`}
                paneId={`pane-${name}`}
                active={name === active}
                preview={preview}
                unsaved={unsaved}
                label={name}
                onSelect={() => setActive(name)}
                onClose={() => close(name)}
                onKeep={() => keep(name)}
              />
            ))}
          </WorkspaceTabs>
        </WorkspaceBar>
        <WorkspacePanes>
          {pages.length === 0 && <WorkspaceEmpty>No page is open.</WorkspaceEmpty>}
          {pages.map(({ name }) => (
            <WorkspacePane
              key={name}
              id={`pane-${name}`}
              tabId={`tab-${name}`}
              active={name === active}
            >
              {/* What is typed here is still there when the tab is shown again. */}
              <label style={{ padding: '1rem' }}>
                {name} <input placeholder="Type, switch tabs, come back" />
              </label>
            </WorkspacePane>
          ))}
        </WorkspacePanes>
      </Workspace>
    </div>
  )
}

/**
 * Tabs opened from the menu, each keeping its page while another is in sight. The tab in italics
 * is a preview, which a double click keeps; the dot marks unsaved changes.
 */
export const Basic: Story = {
  render: () => (
    <WorkspaceExample
      initial={[
        { name: 'Dispatch' },
        { name: 'Orders' },
        { name: 'Order 874101/00', unsaved: true },
        { name: 'Order 874102/00', preview: true },
      ]}
    />
  ),
}

/** No tab is open: the panes' area says so. */
export const Empty: Story = {
  render: () => <WorkspaceExample initial={[]} />,
}
