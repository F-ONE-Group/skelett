import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState } from 'react'
import {
  SidebarProvider,
  Sidebar,
  SidebarHeader,
  SidebarContent,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarInset,
  SidebarTrigger,
} from './Sidebar'

const meta = { title: 'Skelett/Components/Sidebar', component: Sidebar } satisfies Meta<
  typeof Sidebar
>
export default meta
type Story = StoryObj<typeof meta>

function SidebarExample() {
  const [section, setSection] = useState('Orders')

  return (
    <SidebarProvider>
      <Sidebar>
        <SidebarHeader>Dispatch</SidebarHeader>
        <SidebarContent>
          <SidebarGroup>
            <SidebarGroupLabel>Operations</SidebarGroupLabel>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton
                  render={<a href="#orders" />}
                  isActive={section === 'Orders'}
                  onClick={(event) => {
                    event.preventDefault()
                    setSection('Orders')
                  }}
                >
                  Orders
                </SidebarMenuButton>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton
                  render={<a href="#shipments" />}
                  isActive={section === 'Shipments'}
                  onClick={(event) => {
                    event.preventDefault()
                    setSection('Shipments')
                  }}
                >
                  Shipments
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroup>
        </SidebarContent>
      </Sidebar>
      <SidebarInset>
        <SidebarTrigger />
        <p>{section}</p>
      </SidebarInset>
    </SidebarProvider>
  )
}

export const Default: Story = { render: () => <SidebarExample /> }
