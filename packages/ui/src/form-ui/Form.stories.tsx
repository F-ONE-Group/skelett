import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState } from 'react'
import { fn } from 'storybook/test'
import { Badge, Button, ListItem, ListPanel, Panel, Row } from '../public'
import type { BadgeOption, SelectOption } from '../public'
import { createAppForm } from '../public/form'
import type { Annotations } from '../public/form'

// An app builds its forms the same way, adding its own components, such as a router guard.
const { useRecordForm } = createAppForm()

/** A row of a list inside the order; new rows get their id on the client when added. */
type ConsignmentDraft = {
  id: string
  description: string | null
  pallets: number | null
  weight: string | null
}

/** An order-like draft, shaped like the API body so server issue paths match field names. */
type OrderDraft = {
  customerId: string | null
  currencyCode: string | null
  services: string[]
  instructions: string | null
  externalReference: string | null
  price: string | null
  pallets: number | null
  weight: string | null
  pickupDate: string | null
  deliveryDate: string | null
  pickupFrom: string | null
  pickupTo: string | null
  shipperId: string | null
  pickupPlaceId: string | null
  handling: Record<string, boolean>
  consignments: ConsignmentDraft[]
}

const emptyOrder: OrderDraft = {
  customerId: null,
  currencyCode: 'EUR',
  services: [],
  instructions: null,
  externalReference: null,
  price: null,
  pallets: null,
  weight: null,
  pickupDate: null,
  deliveryDate: null,
  pickupFrom: null,
  pickupTo: null,
  shipperId: null,
  pickupPlaceId: null,
  handling: {},
  consignments: [],
}

const existingOrder: OrderDraft = {
  customerId: 'cust_huber',
  currencyCode: 'EUR',
  services: ['loading', 'customs'],
  instructions: 'Ring at gate 3.\nForklift available until 14:00, afterwards hand unloading only.',
  externalReference: 'PO-2026-10-4471',
  price: '1240.50',
  pallets: 33,
  weight: '12.4',
  pickupDate: '2026-10-28',
  deliveryDate: '2026-10-29',
  pickupFrom: '07:00',
  pickupTo: '10:00',
  shipperId: 'shp_huber',
  pickupPlaceId: 'plc_wels',
  handling: { adr: true, express: true },
  consignments: [
    { id: 'cons_a1', description: 'Furniture, wrapped', pallets: 20, weight: '7.8' },
    { id: 'cons_b2', description: 'Spare parts', pallets: 13, weight: '4.6' },
  ],
}

/** A shipper with a place it ships from; picking one sets both fields. Value: "shipper place". */
const shipperPlaces: SelectOption[] = [
  { value: 'shp_huber plc_wels', label: 'Huber Logistik — Wels depot', description: '14× before' },
  { value: 'shp_huber plc_linz', label: 'Huber Logistik — Linz port', description: '3× before' },
  { value: 'shp_steiner plc_graz', label: 'Steiner Spedition — Graz', description: 'Their site' },
]

// In an app these come from a live query over the customers collection.
const customers: (SelectOption & { country: string })[] = [
  { value: 'cust_huber', label: 'Huber Logistik GmbH', description: 'Wels', country: 'AT' },
  { value: 'cust_alpen', label: 'Alpentrans AG', description: 'Innsbruck', country: 'AT' },
  { value: 'cust_donau', label: 'Donau Spedition', description: 'Linz', country: 'AT' },
  { value: 'cust_tauern', label: 'Tauern Cargo', description: 'Salzburg', country: 'AT' },
  { value: 'cust_brenner', label: 'Brenner Express', description: 'Bozen', country: 'IT' },
  { value: 'cust_moser', label: 'Möbel Moser KG', description: 'Wöls', country: 'AT' },
  { value: 'cust_bayern', label: 'Bayern Fracht GmbH', description: 'Passau', country: 'DE' },
]

const currencies: SelectOption[] = [
  { value: 'EUR', label: 'EUR', description: 'Euro' },
  { value: 'CHF', label: 'CHF', description: 'Swiss franc' },
  { value: 'CZK', label: 'CZK', description: 'Czech koruna' },
  { value: 'HUF', label: 'HUF', description: 'Hungarian forint' },
]

const services: SelectOption[] = [
  { value: 'loading', label: 'Loading assistance' },
  { value: 'unloading', label: 'Unloading assistance' },
  { value: 'customs', label: 'Customs clearance' },
  { value: 'insurance', label: 'Cargo insurance' },
  { value: 'storage', label: 'Interim storage' },
  { value: 'avis', label: 'Delivery notice (Avis)' },
]

const handlingOptions: BadgeOption[] = [
  { value: 'adr', label: 'ADR', intent: 'danger' },
  { value: 'cooled', label: 'Cooled', intent: 'info' },
  { value: 'express', label: 'Express', intent: 'warning' },
  { value: 'tail-lift', label: 'Tail lift' },
]

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

/** Stands in for creating a customer, which in an app saves a record or opens a dialog. */
const createCustomer = async (name: string): Promise<SelectOption> => {
  await wait(500)
  return {
    value: `cust_${name.toLowerCase().replace(/\W+/g, '_')}`,
    label: name,
    description: 'New customer',
  }
}

const required = ({ value }: { value: unknown }) =>
  value === null || value === '' ? 'Required' : undefined

/** The rate agreed with every customer here; in an app it comes from the agreements. */
const agreedRate = '1100.00'

interface OrderFormProps {
  initial: OrderDraft
  /** Stands in for the API call; resolves with the saved order or throws a rejection. */
  save: (order: OrderDraft) => Promise<OrderDraft>
  /** Not stored yet, so it saves as it is; once saved, it is stored. */
  isNew?: boolean
}

/**
 * One form for entering and editing an order, laid out with Panel and Row. Rules run as
 * fields change and again on Save; annotations flag what to check without blocking the save;
 * the backend's issues land on the fields.
 */
function OrderForm({ initial, save, isNew = false }: OrderFormProps) {
  const [stored, setStored] = useState(!isNew)
  // Each save makes the saved order what the form compares with, so the form is clean again.
  const { form } = useRecordForm({
    initial,
    required: ['customerId', 'currencyCode', 'price', 'pickupDate', 'deliveryDate'],
    // A rule across fields: reported on the field the user should fix.
    rules: (order) =>
      order.pickupDate && order.deliveryDate && order.deliveryDate < order.pickupDate
        ? { fields: { deliveryDate: 'Delivery is before pickup' } }
        : undefined,
    save: async (order) => {
      const saved = await save(order)
      setStored(true)
      return saved
    },
  })

  // What to check, derived from the values: each note goes away once its rule no longer applies.
  const annotate = (values: OrderDraft): Annotations => {
    const customer = customers.find((c) => c.value === values.customerId)
    return {
      customerId: customer && {
        adornment: (
          <Badge variant="outline" intent="neutral">
            {customer.country}
          </Badge>
        ),
        side: 'end',
      },
      price:
        values.price !== null && Number(values.price) > Number(agreedRate)
          ? {
              intent: 'warning',
              placement: 'below',
              message: 'Above the agreed rate of €\u00a01.100,00',
              actions: [
                {
                  label: 'Use agreed rate',
                  onAction: () => form.setFieldValue('price', agreedRate),
                },
              ],
            }
          : undefined,
      pallets:
        values.pallets !== null && values.pallets > 30
          ? { intent: 'info', message: 'Nearly a full trailer: check the loading metres' }
          : undefined,
    }
  }

  return (
    <form.AppForm>
      <form.Annotate with={annotate}>
        <form.Form style={{ display: 'grid', gap: '1.5rem' }}>
          <div style={sideBySide}>
            <Panel title="Order">
              <form.AppField name="customerId">
                {(field) => (
                  <field.InlineField
                    type="select"
                    label="Customer"
                    options={customers}
                    onCreate={createCustomer}
                  />
                )}
              </form.AppField>
              <Row>
                <form.AppField name="externalReference">
                  {(field) => <field.InlineField type="string" label="Reference" />}
                </form.AppField>
                <form.AppField name="currencyCode">
                  {(field) => (
                    <field.InlineField type="select" label="Currency" options={currencies} />
                  )}
                </form.AppField>
              </Row>
              <Row>
                <form.AppField name="price">
                  {(field) => <field.InlineField type="currency" label="Price" currency="EUR" />}
                </form.AppField>
                <form.AppField name="services">
                  {(field) => (
                    <field.InlineField type="multiSelect" label="Services" options={services} />
                  )}
                </form.AppField>
              </Row>
              <form.AppField name="instructions">
                {(field) => <field.InlineField type="longText" label="Driver instructions" />}
              </form.AppField>
            </Panel>

            <Panel title="Transport">
              <form.JoinedField
                type="select"
                label="Shipper at pickup"
                options={shipperPlaces}
                names={{ shipper: 'shipperId', place: 'pickupPlaceId' }}
                join={({ shipper, place }) => (shipper && place ? `${shipper} ${place}` : null)}
                split={(value) => {
                  const [shipper, place] = value.split(' ')
                  return { shipper, place }
                }}
              />
              <Row>
                <form.AppField name="pickupDate">
                  {(field) => <field.InlineField type="date" label="Pickup" />}
                </form.AppField>
                <form.AppField name="pickupFrom">
                  {(field) => <field.InlineField type="time" label="From" />}
                </form.AppField>
                <form.AppField name="pickupTo">
                  {(field) => <field.InlineField type="time" label="To" />}
                </form.AppField>
                <form.AppField name="deliveryDate">
                  {(field) => <field.InlineField type="date" label="Delivery" />}
                </form.AppField>
              </Row>
              <Row>
                <form.AppField
                  name="pallets"
                  validators={{
                    onChange: ({ value }) =>
                      value === null
                        ? 'Required'
                        : value < 1 || value > 33
                          ? 'A trailer takes 1 to 33 pallets'
                          : undefined,
                  }}
                >
                  {(field) => <field.InlineField type="integer" label="Pallets" />}
                </form.AppField>
                <form.AppField name="weight">
                  {(field) => (
                    <field.InlineField type="decimal" label="Weight (t)" fractionDigits={1} />
                  )}
                </form.AppField>
              </Row>
              <form.AppField name="handling">
                {(field) => (
                  <field.InlineField type="badges" label="Handling" options={handlingOptions} />
                )}
              </form.AppField>
            </Panel>
          </div>

          {/* A list inside the order: rows are added and removed; each row's fields bind by index. */}
          <form.AppField
            name="consignments"
            mode="array"
            validators={{
              onChange: ({ value }) =>
                value.length === 0 ? 'Add at least one consignment' : undefined,
            }}
          >
            {(list) => (
              <div style={sideBySide}>
                <Panel
                  title={`Consignments (${list.state.value.length})`}
                  actions={
                    <Button
                      type="button"
                      variant="ghost"
                      intent="neutral"
                      size="sm"
                      onClick={() =>
                        list.pushValue({
                          id: crypto.randomUUID(),
                          description: null,
                          pallets: null,
                          weight: null,
                        })
                      }
                    >
                      Add
                    </Button>
                  }
                >
                  {list.state.value.map((consignment, index) => (
                    <Row key={consignment.id} columns={[3, 1, 1, 'auto']}>
                      <form.AppField name={`consignments[${index}].description`}>
                        {(field) => (
                          <field.InlineField
                            type="string"
                            aria-label={`Consignment ${index + 1}: description`}
                            placeholder="Description"
                          />
                        )}
                      </form.AppField>
                      <form.AppField
                        name={`consignments[${index}].pallets`}
                        validators={{ onChange: required }}
                      >
                        {(field) => (
                          <field.InlineField
                            type="integer"
                            aria-label={`Consignment ${index + 1}: pallets`}
                            placeholder="Pallets"
                          />
                        )}
                      </form.AppField>
                      <form.AppField name={`consignments[${index}].weight`}>
                        {(field) => (
                          <field.InlineField
                            type="decimal"
                            aria-label={`Consignment ${index + 1}: weight (t)`}
                            placeholder="Weight (t)"
                            fractionDigits={1}
                          />
                        )}
                      </form.AppField>
                      <Button
                        type="button"
                        variant="outline"
                        intent="neutral"
                        size="sm"
                        onClick={() => list.removeValue(index)}
                      >
                        Remove
                      </Button>
                    </Row>
                  ))}
                  <list.FieldError />
                </Panel>
              </div>
            )}
          </form.AppField>

          <form.FormActions isNew={!stored} />
        </form.Form>
      </form.Annotate>
    </form.AppForm>
  )
}

/** Panels beside each other where they fit: the story's own arrangement, as an app has its own. */
const sideBySide = {
  display: 'grid',
  gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 24rem), 1fr))',
  alignItems: 'start',
  gap: 'var(--part-gap)',
}

const meta = {
  title: 'Skelett/Form',
  component: OrderForm,
} satisfies Meta<typeof OrderForm>

export default meta
type Story = StoryObj<typeof meta>

const saveAfter = (ms: number) =>
  fn(async (order: OrderDraft) => {
    await wait(ms)
    return order
  })

/** A new order: nothing is flagged until a field is edited or Save is pressed. */
export const NewOrder: Story = {
  args: { initial: emptyOrder, save: saveAfter(800) },
}

/**
 * A new order proposed with its values, such as one read from a message: Save is there before
 * any change, since nothing is stored yet. Discard comes with the first change, as ever.
 */
export const ProposedOrder: Story = {
  args: { initial: existingOrder, save: saveAfter(800), isNew: true },
}

/**
 * An existing order. It offers neither Save nor Discard until a value changes; then "Unsaved
 * changes" shows with both. Discard restores the loaded order, Save makes the edited one the new
 * baseline, and fields are read-only while it saves. The price
 * is above the agreed rate and 33 pallets nearly fill a trailer: both are annotated, and neither
 * blocks saving. Move delivery before pickup for the cross-field rule, or type "abc" into
 * Pallets and save: the save waits and the field gets focus.
 */
export const EditOrder: Story = {
  args: { initial: existingOrder, save: saveAfter(800) },
}

/**
 * The backend rejects every save, as with a 422: issues land on Price and on the second
 * consignment's weight, one names a field this form does not show, and one is about the order
 * as a whole. Price gets focus; editing a field clears its error. Any error carrying issues
 * works; an app's API client throws its own.
 */
export const ServerRejects: Story = {
  args: {
    initial: existingOrder,
    save: fn(async () => {
      await wait(800)
      throw Object.assign(new Error('Validation failed'), {
        detail: 'Validation failed',
        issues: [
          { path: ['price'], message: 'Exceeds the credit limit' },
          { path: ['consignments', 1, 'weight'], message: 'Over the axle limit' },
          { path: ['carrierId'], message: 'Does not exist' },
          { path: [], message: 'Order is already dispatched' },
        ],
      })
    }),
  },
}

const roles: SelectOption[] = [
  { value: 'member', label: 'Member' },
  { value: 'manager', label: 'Manager' },
]

/** Stands in for the API: a person who is in already is refused on the field that names them. */
async function invitePerson({ email }: { email: string }) {
  await wait(900)
  if (email.startsWith('anna')) {
    throw Object.assign(new Error('409'), {
      detail: 'Invitation refused',
      issues: [{ path: ['email'], message: 'Is a member already' }],
    })
  }
}

/** A form of its own, made as the dialog opens, so each opening starts a fresh one. */
function InviteDialog({ onClose }: { onClose: () => void }) {
  const { form } = useRecordForm({
    initial: { email: '', role: 'member' as string | null },
    required: ['email', 'role'],
    rules: ({ email }) =>
      email && !email.includes('@') ? { fields: { email: 'Not an email address' } } : undefined,
    save: invitePerson,
  })
  return (
    <form.AppForm>
      <form.Dialog
        title="Invite a person"
        description="They get a mail with a link into the organization."
        submitLabel="Send invitation"
        done="Invitation sent"
        onClose={onClose}
      >
        <Panel>
          <form.AppField name="email">
            {(field) => <field.InlineField type="string" label="Email" width="100%" />}
          </form.AppField>
          <form.AppField name="role">
            {(field) => (
              <field.InlineField type="select" label="Role" width="100%" options={roles} />
            )}
          </form.AppField>
        </Panel>
      </form.Dialog>
    </form.AppForm>
  )
}

/**
 * A short task of its own in a dialog: form.Dialog is the form, its heading and its buttons.
 * Send it empty for Required, with "anna@…" for the server's refusal on the field, and with any
 * other address to send it: the dialog cannot be closed meanwhile, then closes and says so.
 */
export const InADialog: Story = {
  args: { initial: emptyOrder, save: saveAfter(0) },
  render: function Render() {
    const [inviting, setInviting] = useState(false)
    return (
      <>
        <ListPanel
          title="People"
          actions={
            <Button size="sm" onClick={() => setInviting(true)}>
              Invite
            </Button>
          }
        >
          <ListItem>Anna Huber</ListItem>
        </ListPanel>
        {inviting && <InviteDialog onClose={() => setInviting(false)} />}
      </>
    )
  },
}

/** A record two people may have open: its revision counts its saves, as the backend's does. */
type CustomerDraft = {
  revision: number
  name: string
  contact: string | null
  creditLimit: string | null
}

/** Stands in for the API: it holds the customer, and refuses a save of an older revision. */
function customerApi() {
  let stored: CustomerDraft = {
    revision: 1,
    name: 'Huber Logistik',
    contact: 'Anna Huber',
    creditLimit: '5000.00',
  }
  return {
    read: async () => {
      await wait(300)
      return stored
    },
    save: async (customer: CustomerDraft) => {
      await wait(500)
      if (customer.revision !== stored.revision) {
        throw Object.assign(new Error('409'), {
          detail: 'Somebody else has saved this since it was opened.',
          code: 'stale',
          issues: [],
        })
      }
      stored = { ...customer, revision: stored.revision + 1 }
      return stored
    },
    /** A colleague, at their own screen, raises the limit and saves. */
    colleagueSaves: () => {
      stored = { ...stored, creditLimit: '8000.00', revision: stored.revision + 1 }
    },
  }
}

function CustomerForm({ api, reads }: { api: ReturnType<typeof customerApi>; reads: boolean }) {
  const { form, saved } = useRecordForm({
    initial: { revision: 1, name: 'Huber Logistik', contact: 'Anna Huber', creditLimit: '5000.00' },
    required: ['name'],
    save: api.save,
    read: reads ? api.read : undefined,
  })
  return (
    <form.AppForm>
      <form.Form style={{ display: 'grid', gap: '1.5rem', maxWidth: '24rem' }}>
        <Panel
          title={saved.name}
          actions={
            <Button size="sm" variant="outline" onClick={api.colleagueSaves}>
              A colleague saves
            </Button>
          }
        >
          <form.AppField name="name">
            {(field) => <field.InlineField type="string" label="Name" />}
          </form.AppField>
          <form.AppField name="contact">
            {(field) => <field.InlineField type="string" label="Contact" />}
          </form.AppField>
          <form.AppField name="creditLimit">
            {(field) => (
              <field.InlineField type="decimal" label="Credit limit (€)" fractionDigits={2} />
            )}
          </form.AppField>
        </Panel>
        <form.FormActions />
      </form.Form>
    </form.AppForm>
  )
}

/**
 * Two people have the same customer open. Change the contact, press "A colleague saves", which
 * raises the credit limit at their screen, then Save: the save is refused, the form takes the
 * colleague's record, so the limit reads 8.000, and keeps the contact as changed. Save again
 * stores both. Change the limit as well before saving, and it stays as entered, with theirs
 * said under it: Save stores it over theirs, Discard shows theirs.
 */
export const SomebodyElseSaved: Story = {
  args: { initial: emptyOrder, save: saveAfter(0) },
  render: function Render() {
    const [api] = useState(customerApi)
    return <CustomerForm api={api} reads />
  },
}

/**
 * The same without a way to read the record again: the form says that nothing was saved, and
 * the page has to be loaded again.
 */
export const SomebodyElseSavedUnread: Story = {
  args: { initial: emptyOrder, save: saveAfter(0) },
  render: function Render() {
    const [api] = useState(customerApi)
    return <CustomerForm api={api} reads={false} />
  },
}

/** Stands in for the API: it refuses a number that is no customer's, and the customer "0000". */
const askForACallback = async ({ customerNumber }: { customerNumber: string; phone: string }) => {
  await wait(600)
  if (customerNumber === '0000') {
    throw { detail: 'This customer takes no callbacks.', issues: [] }
  }
  if (!/^\d{4}$/.test(customerNumber)) {
    throw { issues: [{ path: ['customerNumber'], message: 'No customer has this number' }] }
  }
}

function CallbackForm() {
  const [asked, setAsked] = useState(false)
  const { form } = useRecordForm({
    initial: { customerNumber: '', phone: '' },
    required: ['customerNumber', 'phone'],
    save: async (values) => {
      await askForACallback(values)
      setAsked(true)
    },
  })
  if (asked) return <Panel title="We call you back today" />
  return (
    <form.AppForm>
      <form.Form style={{ display: 'grid', gap: '1rem', maxWidth: '24rem' }}>
        <form.AppField name="customerNumber">
          {(field) => (
            <field.TextField label="Customer number" inputMode="numeric">
              Four digits, as on your invoice
            </field.TextField>
          )}
        </form.AppField>
        <form.AppField name="phone">
          {(field) => <field.TextField label="Phone" type="tel" autoComplete="tel" />}
        </form.AppField>
        <form.FormError />
        <div>
          <form.SubmitButton>Ask for a callback</form.SubmitButton>
        </div>
      </form.Form>
    </form.AppForm>
  )
}

/**
 * A form done once on a page, typed into as it is: each field.TextField is a label over its
 * input, with what explains it under it until an error stands there, form.SubmitButton sends
 * the form, as Enter in a field does, and form.FormError says what was refused of no field.
 * Send it empty for Required, with "12" for the server's refusal on the field, with "0000" for
 * one of the whole form, and with any other four digits to send it.
 */
export const SentOnce: Story = {
  args: { initial: emptyOrder, save: saveAfter(0) },
  render: () => <CallbackForm />,
}
