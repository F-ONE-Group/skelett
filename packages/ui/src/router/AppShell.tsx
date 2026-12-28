import { Link, useMatchRoute, useRouter } from '@tanstack/react-router'
import type { LinkProps } from '@tanstack/react-router'
import { use, useRef } from 'react'
import type { ComponentType, ReactNode } from 'react'
import { useMay } from '../ui/components/access'
import type { Requirement } from '../ui/components/access'
import { ActionFeedback } from '../ui/components/action-group/ActionFeedback'
import type { Action } from '../ui/components/action-group'
import { useActionRun } from '../ui/components/action-group/useActionRun'
import { LogOutIcon } from '../ui/components/Icons'
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarRail,
  SidebarTrigger,
  useSidebar,
} from '../ui/components/sidebar'
import { Spinner } from '../ui/components/spinner'
import { LayoutMessagesContext } from '../ui/layouts/messages'
import { PageContainer } from '../ui/layouts/page-container'
import { PageHeader } from '../ui/layouts/page-header'
import styles from './AppShell.module.css'

/** A link of the shell's navigation to one of the app's pages. */
export interface ShellLink {
  /** What the page is called. */
  title: string
  /** The app's icon for it, which also stands for it while the navigation is collapsed. */
  icon?: ComponentType<{ className?: string }>
  /** Where it leads, as the router's Link takes it. */
  to: LinkProps['to']
  params?: LinkProps['params']
  /** Marked as the open page on this page alone, and not on the pages under it. */
  exact?: boolean
  /** The permission the page asks for: whoever does not hold it is shown no link. */
  requires?: Requirement
}

/** Links that belong together, under a heading of their own where they have one. */
export interface ShellSection {
  title?: string
  links: readonly ShellLink[]
}

export interface AppShellProps {
  /** The app's name: what the link home is called, and shown where there is no brand. */
  name: string
  /** The app's logo, at the head of the navigation. */
  brand?: ReactNode
  /** Its mark, which stands for it while the navigation is collapsed to icons. */
  mark?: ReactNode
  /**
   * The app's pages, the most used first. A link that asks for a permission the person does
   * not hold is left out, and so is a section with no link left.
   */
  navigation: readonly ShellSection[]
  /** Under the brand: what every page is of, such as a choice of organization. */
  header?: ReactNode
  /** Above the person's own links, at the foot: such as a switch between live and test. */
  footer?: ReactNode
  /** The person's own pages, at the foot: such as their settings. */
  account?: readonly ShellLink[]
  /** The signed-in person's name, which the button that signs out says. */
  person?: string
  /**
   * Ends the session. Once it has, the shell has the router read the page again, so the route
   * that asks for a session leads to signing in. Where it is refused, the shell says why at the
   * button, as an action does, and the person stays signed in.
   */
  onSignOut?: () => Promise<unknown> | void
  /** Above every page, at the bar's end: what holds for all of them, such as a Badge for test. */
  status?: ReactNode
  /** The open page: the router's Outlet. */
  children: ReactNode
}

/**
 * What stands around every page of a signed-in person: the navigation beside it, in the
 * brand's darkest step, which collapses to icons and is a drawer on a phone, a bar above the
 * page on a phone or where there is a status, and the page in a PageContainer, which scrolls
 * inside it at the whole width beside the navigation. It is the layout of the route the app's
 * pages are under.
 *
 * The shell is one way to frame an app's pages, a list of pages a person moves between. An app
 * whose people keep several pages open at once frames them in a Workspace instead.
 *
 * @example
 * <AppShell
 *   name="Reference"
 *   navigation={[{ links: [{ title: 'Customers', icon: UsersIcon, to: '/customers' }] }]}
 *   person={session.name}
 *   onSignOut={signOut}
 * >
 *   <Outlet />
 * </AppShell>
 */
export function AppShell({ status, children, ...navigation }: AppShellProps) {
  return (
    <SidebarProvider>
      <ShellNavigation {...navigation} />
      <SidebarInset>
        <ShellBar name={navigation.name} status={status} />
        {/* The page scrolls in here: the router keeps each page's place by this id. */}
        <PageContainer data-scroll-restoration-id="page">{children}</PageContainer>
      </SidebarInset>
    </SidebarProvider>
  )
}

/**
 * The app's bar above the page, in its frame's color: on a phone it opens the navigation, which
 * is out of sight there, and beside the navigation it is there only for a status.
 */
function ShellBar({ name, status }: Pick<AppShellProps, 'name' | 'status'>) {
  const { isMobile } = useSidebar()
  if (!isMobile && !status) return null
  return (
    <PageHeader data-frame="" actions={status}>
      {isMobile && (
        <>
          <SidebarTrigger />
          <strong>{name}</strong>
        </>
      )}
    </PageHeader>
  )
}

function ShellNavigation({
  name,
  brand,
  mark,
  navigation,
  header,
  footer,
  account = [],
  person,
  onSignOut,
}: Omit<AppShellProps, 'status' | 'children'>) {
  const messages = use(LayoutMessagesContext).shell
  const router = useRouter()
  const may = useMay()
  const { isMobile, setOpenMobile, state } = useSidebar()
  // Collapsed to icons, the head has room for the mark alone.
  const collapsed = state === 'collapsed' && !isMobile
  // A phone's drawer closes as a page is picked.
  const close = () => setOpenMobile(false)
  const allowed = (links: readonly ShellLink[]) => links.filter((link) => may.meets(link.requires))
  const sections = navigation
    .map((section) => ({ ...section, links: allowed(section.links) }))
    .filter((section) => section.links.length > 0)
  const run = useActionRun()
  const signOutButton = useRef<HTMLButtonElement>(null)
  const signOut: Action = {
    key: 'sign-out',
    label: person ? messages.signOut(person) : messages.signOutUnnamed,
    // The page is read again whether or not the session was ended: where it is gone all the
    // same, as one that had run out is, the route leads to signing in.
    onSelect: async () => {
      try {
        await onSignOut?.()
      } finally {
        await router.invalidate()
      }
    },
  }

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader>
        <SidebarMenu className={styles.head}>
          <SidebarMenuItem className={styles.home}>
            <SidebarMenuButton
              size="lg"
              tooltip={name}
              aria-label={name}
              render={<Link to="/" />}
              onClick={close}
            >
              {(collapsed ? mark : brand) ?? <strong>{collapsed ? name.slice(0, 1) : name}</strong>}
            </SidebarMenuButton>
          </SidebarMenuItem>
          <li>
            <SidebarTrigger />
          </li>
        </SidebarMenu>
        {header}
      </SidebarHeader>
      <SidebarContent>
        <nav aria-label={messages.navigation}>
          {sections.map((section, index) => (
            <SidebarGroup key={section.title ?? index}>
              {section.title && <SidebarGroupLabel>{section.title}</SidebarGroupLabel>}
              <SidebarMenu>
                {section.links.map((link) => (
                  <ShellLinkItem key={link.title} link={link} onNavigate={close} />
                ))}
              </SidebarMenu>
            </SidebarGroup>
          ))}
        </nav>
      </SidebarContent>
      <SidebarFooter>
        {footer}
        <SidebarMenu>
          {allowed(account).map((link) => (
            <ShellLinkItem key={link.title} link={link} onNavigate={close} />
          ))}
          {onSignOut && (
            <SidebarMenuItem>
              <SidebarMenuButton
                ref={signOutButton}
                tooltip={signOut.label}
                onClick={() => run.select(signOut)}
              >
                {run.running ? <Spinner data-icon="" /> : <LogOutIcon data-icon="" />}
                <span>{signOut.label}</span>
              </SidebarMenuButton>
              <ActionFeedback run={run} actions={[signOut]} anchor={signOutButton} />
            </SidebarMenuItem>
          )}
        </SidebarMenu>
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  )
}

function ShellLinkItem({ link, onNavigate }: { link: ShellLink; onNavigate: () => void }) {
  const matchRoute = useMatchRoute()
  // A list's link stays marked on the pages of its records.
  const isActive = !!matchRoute({ to: link.to, params: link.params, fuzzy: !link.exact })
  return (
    <SidebarMenuItem>
      <SidebarMenuButton
        isActive={isActive}
        tooltip={link.title}
        render={
          <Link to={link.to} params={link.params} aria-current={isActive ? 'page' : undefined} />
        }
        onClick={onNavigate}
      >
        {link.icon && <link.icon data-icon="" />}
        <span>{link.title}</span>
      </SidebarMenuButton>
    </SidebarMenuItem>
  )
}
