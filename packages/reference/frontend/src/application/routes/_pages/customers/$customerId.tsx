import { ActionGroup, History, PageTrail, Panel, Row, Section } from '@f-one/skelett'
import type { Action } from '@f-one/skelett'
import { loadRecord, useOpenCreated } from '@f-one/skelett/router'
import { createFileRoute, Link, useNavigate } from '@tanstack/react-router'
import { useMay } from '../../../data/access'
import {
  getCustomer,
  getCustomerHistory,
  newCustomer,
  removeCustomer,
  saveCustomer,
  sendStatement,
} from '../../../data/customers'
import { RecordPage } from '../../../layouts/RecordPage'
import { useRecordForm } from '../../../skelett-adapter/form'

export const Route = createFileRoute('/_pages/customers/$customerId')({
  // "new" is a new customer, an id the stored one with its history, any other id is not found.
  loader: async ({ params }) => {
    const loaded = await loadRecord(params.customerId, { create: newCustomer, read: getCustomer })
    return { ...loaded, history: loaded.isNew ? [] : await getCustomerHistory(params.customerId) }
  },
  // The form starts from the customer as stored, not from a copy kept from an earlier visit.
  gcTime: 0,
  // Keyed, so another customer starts a fresh form, and so does a new one once it is saved.
  component: function CustomerRoute() {
    return <CustomerPage key={Route.useParams().customerId} />
  },
})

function CustomerPage() {
  const { record, isNew, history } = Route.useLoaderData()
  const navigate = useNavigate()
  const openCreated = useOpenCreated()
  const may = useMay()
  const { form, saved } = useRecordForm({
    initial: record,
    required: ['name'],
    save: saveCustomer,
    // Somebody else's save in between is taken under this person's changes, and nothing is lost.
    read: () => getCustomer(record.id),
    onCreated: isNew
      ? (customer) =>
          openCreated({ to: '/customers/$customerId', params: { customerId: customer.id } })
      : undefined,
  })
  const mayWrite = may('customer.write')

  // What is done to a stored customer. Each says what it does and whom it is for: the group
  // asks first, shows it running and why it was refused, and leaves out what the person may not.
  const actions: Action[] = [
    {
      key: 'statement',
      label: 'Send statement',
      requires: 'customer.write',
      onSelect: () => sendStatement(record.id),
      done: 'The statement was sent',
    },
    {
      key: 'remove',
      label: 'Remove',
      intent: 'danger',
      requires: 'customer.remove',
      confirm: {
        title: `Remove ${saved.name}?`,
        description: 'Its history is kept.',
      },
      onSelect: async () => {
        await removeCustomer(record.id)
        await navigate({ to: '/customers' })
      },
    },
  ]

  return (
    <form.AppForm>
      <form.Form>
        <form.UnsavedChangesGuard />
        <RecordPage
          title={isNew ? 'New customer' : saved.name}
          trail={
            <PageTrail>
              <Link to="/customers">Customers</Link>
            </PageTrail>
          }
          actions={
            <>
              {!isNew && <ActionGroup actions={actions} />}
              {mayWrite && <form.FormActions isNew={isNew} />}
            </>
          }
          aside={
            !isNew && (
              <Section title="History" count={history.length}>
                <History entries={history} fields={{ credit_limit: 'Credit limit' }} />
              </Section>
            )
          }
        >
          <Panel title="Customer">
            <form.AppField name="name">
              {(field) => <field.InlineField type="string" label="Name" readOnly={!mayWrite} />}
            </form.AppField>
            <Row>
              <form.AppField name="contact">
                {(field) => (
                  <field.InlineField type="string" label="Contact" readOnly={!mayWrite} />
                )}
              </form.AppField>
              <form.AppField name="city">
                {(field) => <field.InlineField type="string" label="City" readOnly={!mayWrite} />}
              </form.AppField>
            </Row>
          </Panel>
          <Panel title="Terms">
            <form.AppField name="creditLimit">
              {(field) => (
                <field.InlineField
                  type="currency"
                  currency="EUR"
                  label="Credit limit"
                  readOnly={!mayWrite}
                />
              )}
            </form.AppField>
            <form.JoinedField
              type="badges"
              label="Status"
              names={{ isActive: 'isActive' }}
              options={[{ value: 'isActive', label: 'Active' }]}
              disabled={!mayWrite}
            />
          </Panel>
        </RecordPage>
      </form.Form>
    </form.AppForm>
  )
}
