import { Children, Fragment } from 'react'
import type { ReactElement } from 'react'
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbSeparator,
} from './Breadcrumb'

export interface PageTrailProps {
  /** A link to each page above this one, outermost first: a router's Link, or an <a>. */
  children: ReactElement | ReactElement[]
}

/**
 * The pages above this one, such as "Customers › Dachser", as links before the page's title:
 * what a page archetype takes as its trail. The page itself is not among them, as its title
 * follows the last separator.
 */
export function PageTrail({ children }: PageTrailProps) {
  return (
    <Breadcrumb>
      <BreadcrumbList>
        {Children.map(children, (link) => (
          <Fragment key={link.key}>
            <BreadcrumbItem>
              <BreadcrumbLink render={link} />
            </BreadcrumbItem>
            <BreadcrumbSeparator />
          </Fragment>
        ))}
      </BreadcrumbList>
    </Breadcrumb>
  )
}
