import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState } from 'react'
import { Badge } from '../../components/badge'
import { Button } from '../../components/button'
import { Choices } from '../../components/choices'
import { FileField } from '../../components/file-field'
import type { FileFieldFile } from '../../components/file-field'
import { InlineField } from '../../components/inline-field'
import { Notice } from '../../components/notice'
import {
  Sheet,
  SheetBody,
  SheetContent,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '../../components/sheet'
import { SummaryItem } from '../../components/summary-item'
import { PageContainer } from '../page-container'
import { Panel } from '../panel'
import { Question } from '../question'
import { Timeline, TimelineStep } from '../timeline'
import { FlowPage } from './FlowPage'

const meta = {
  title: 'Skelett/Layouts/FlowPage',
  component: FlowPage,
  parameters: { layout: 'fullscreen' },
  // Framed as an app frames a page: a PageContainer in a column of a set height.
  decorators: [
    (Story) => (
      <div style={{ display: 'flex', flexDirection: 'column', blockSize: '100dvh' }}>
        <PageContainer>{Story()}</PageContainer>
      </div>
    ),
  ],
} satisfies Meta<typeof FlowPage>

export default meta
type Story = StoryObj<typeof meta>

type Step = 'trip' | 'needs' | 'check' | 'file'

/**
 * A truck's crossing, as a dispatcher prepares it: which way and what it carries, then what
 * the crossing needs, each item settled in a sheet, then a check, then filing. A step after one
 * not answered cannot be reached.
 */
export const Crossing: Story = {
  args: { title: '', steps: [], step: '', onStep: () => {}, action: null },
  render: function Render() {
    const [step, setStep] = useState<Step>('trip')
    const [way, setWay] = useState<string | null>(null)
    const [cargo, setCargo] = useState<string | null>(null)
    const answered = way !== null && cargo !== null
    const steps = [
      { key: 'trip' as const, label: 'Trip' },
      { key: 'needs' as const, label: 'What you need', disabled: !answered },
      { key: 'check' as const, label: 'Check', disabled: !answered },
      { key: 'file' as const, label: 'File', disabled: !answered },
    ]
    const next = steps[steps.findIndex((s) => s.key === step) + 1]
    return (
      <FlowPage
        title="Tour 48300"
        actions={<Badge intent="neutral">Papers to add</Badge>}
        steps={steps}
        step={step}
        onStep={setStep}
        notice={
          step === 'check' ? (
            <Notice intent="warning" title="2 things to correct">
              You can still file; an authority may refuse what is open.
            </Notice>
          ) : undefined
        }
        action={
          <Button
            size="lg"
            disabled={!next || next.disabled}
            onClick={() => next && setStep(next.key)}
          >
            {step === 'file' ? 'Filed' : 'Next'}
          </Button>
        }
      >
        {step === 'trip' && (
          <>
            <Question title="Which way is the truck going?">
              <Choices
                aria-label="Which way is the truck going?"
                value={way}
                onValueChange={setWay}
                options={[
                  {
                    value: 'eu',
                    label: 'To the EU',
                    description: 'Leaves Great Britain for France',
                  },
                  {
                    value: 'uk',
                    label: 'To the UK',
                    description: 'Leaves France for Great Britain',
                  },
                ]}
              />
            </Question>
            <Question title="What is on board?">
              <Choices
                aria-label="What is on board?"
                value={cargo}
                onValueChange={setCargo}
                options={[
                  { value: 'goods', label: 'Goods', description: 'One or more consignments' },
                  { value: 'empty', label: 'Nothing', description: 'The truck runs empty' },
                  {
                    value: 'pallets',
                    label: 'Empty pallets',
                    description: 'Returnable packaging only',
                  },
                ]}
              />
            </Question>
          </>
        )}
        {step === 'needs' && <Needs />}
        {step === 'check' && (
          <Panel title="The truck">
            <Field label="Registration" initial="GR 418 KT" />
            <Field label="Haulier’s GB EORI" initial={null} error="HMRC wants it on every ENS" />
          </Panel>
        )}
        {step === 'file' && <p>Each declaration and its answer, along a Timeline.</p>}
      </FlowPage>
    )
  },
}

function Field({
  label,
  initial,
  error,
}: {
  label: string
  initial: string | null
  error?: string
}) {
  const [value, setValue] = useState(initial)
  return (
    <InlineField type="string" label={label} value={value} onValueChange={setValue} error={error} />
  )
}

function Needs() {
  const [open, setOpen] = useState<string | null>(null)
  const [when, setWhen] = useState<string | null>(null)
  const [files, setFiles] = useState<FileFieldFile[]>([])
  return (
    <>
      <Timeline>
        <TimelineStep marker="FR" title="Leaving France" subtitle="Calais">
          <SummaryItem
            title="ELO"
            description="The truck’s pass through the French border."
            intent="accent"
            status={<Badge variant="soft">Neumann files it</Badge>}
            onClick={() => setOpen('elo')}
          />
        </TimelineStep>
        <TimelineStep marker="⛴" band title="Ferry · Calais → Dover">
          <SummaryItem
            title="Crossing"
            description="The truck’s place on the ferry."
            intent={when ? 'success' : 'warning'}
            status={
              <Badge variant="soft" intent={when ? 'success' : 'warning'}>
                {when ? 'Booked' : 'When?'}
              </Badge>
            }
            onClick={() => setOpen('crossing')}
          />
        </TimelineStep>
        <TimelineStep marker="UK" title="Arriving in the UK" subtitle="Dover">
          <SummaryItem
            title="UK import"
            description="Clears the goods into the UK."
            intent={files.length ? 'success' : 'warning'}
            status={
              <Badge variant="soft" intent={files.length ? 'success' : 'warning'}>
                {files.length ? 'Uploaded' : 'Upload'}
              </Badge>
            }
            onClick={() => setOpen('import')}
          />
        </TimelineStep>
      </Timeline>
      <Sheet open={open !== null} onOpenChange={(o) => !o && setOpen(null)}>
        <SheetContent side="auto">
          <SheetHeader>
            <SheetTitle>
              {open === 'crossing' ? 'Crossing' : open === 'import' ? 'Customs into the UK' : 'ELO'}
            </SheetTitle>
          </SheetHeader>
          <SheetBody>
            {open === 'crossing' && (
              <Panel>
                <InlineField
                  type="dateTime"
                  label="When does it cross?"
                  value={when}
                  onValueChange={setWhen}
                />
              </Panel>
            )}
            {open === 'import' && (
              <FileField
                label="Customs into the UK"
                expects={['UK import declaration']}
                files={files}
                onAdd={(file) =>
                  setFiles((all) => [...all, { id: file.name, name: file.name, state: 'accepted' }])
                }
                onRemove={(id) => setFiles((all) => all.filter((f) => f.id !== id))}
              />
            )}
            {open === 'elo' && <p>Who does it: Neumann, or you already have it.</p>}
          </SheetBody>
          <SheetFooter>
            <Button size="lg" onClick={() => setOpen(null)}>
              Done
            </Button>
          </SheetFooter>
        </SheetContent>
      </Sheet>
    </>
  )
}

/**
 * Each step says how far its work is, whichever step is shown: nothing settled yet, changed
 * since it was settled, being settled now, settled with something left to put right, settled.
 * Where the steps have room, the words stand under the names; they are read out always.
 */
export const StepStatus: Story = {
  args: { title: '', steps: [], step: '', onStep: () => {}, action: null },
  render: function Render() {
    const [step, setStep] = useState<Step>('check')
    return (
      <FlowPage
        title="Tour 48300"
        steps={[
          { key: 'trip', label: 'Trip', status: { state: 'done', label: 'Ready' } },
          {
            key: 'needs',
            label: 'What you need',
            status: { state: 'stale', label: 'Changed since the last check' },
          },
          {
            key: 'check',
            label: 'Check',
            status: { state: 'attention', label: 'Checked with findings' },
          },
          { key: 'file', label: 'File', status: { state: 'working', label: 'Checking' } },
        ]}
        step={step}
        onStep={setStep}
        action={<Button size="lg">Next</Button>}
      >
        <Question title="What does the truck carry?" />
      </FlowPage>
    )
  },
}

/**
 * A step that can be left for later: Skip at its end, quieter than its action, with what leaving
 * it means under it.
 */
export const Skippable: Story = {
  args: {
    title: 'Set up Alpen Logistik',
    steps: [
      { key: 'company', label: 'Company' },
      { key: 'payment', label: 'Payment' },
      { key: 'done', label: 'Done' },
    ],
    step: 'payment',
    onStep: () => {},
    action: <Button size="lg">Next</Button>,
    skip: {
      label: 'Skip for now',
      onSkip: () => {},
      note: 'Until payment is set up, invoices are paid by transfer. You can set it up at any time from the company’s page.',
    },
    children: (
      <Question title="How are invoices paid?">
        <Choices
          aria-label="How are invoices paid?"
          value={null}
          onValueChange={() => {}}
          options={[
            { value: 'debit', label: 'By direct debit', description: 'Collected each month' },
            { value: 'transfer', label: 'By transfer', description: 'Paid from each invoice' },
          ]}
        />
      </Question>
    ),
  },
}

/**
 * Five steps with long names, the second shown: each name breaks between its words, not inside
 * one, and the line still joins the numbers where the steps take different widths.
 */
export const LongStepNames: Story = {
  args: {
    title: 'New order',
    steps: [
      { key: 'details', label: 'Details' },
      { key: 'requirements', label: 'Requirements' },
      { key: 'documents', label: 'Documents' },
      { key: 'review', label: 'Review and confirm' },
      { key: 'file', label: 'File' },
    ],
    step: 'requirements',
    onStep: () => {},
    action: <Button size="lg">Next</Button>,
  },
}

/**
 * Five steps named in German, one long word each: at 320px the bar cannot hold them whole, so
 * the steps share its width evenly and the names break inside a word, with a hyphen as the
 * page's language, here lang="de", has it. Nothing runs off the page, and from 360px, where
 * there is room, the names stand whole.
 */
export const CrowdedStepNames: Story = {
  args: {
    ...LongStepNames.args,
    lang: 'de',
    title: 'Neuer Auftrag',
    steps: [
      { key: 'trip', label: 'Fahrt' },
      { key: 'requirements', label: 'Anforderungen' },
      { key: 'documents', label: 'Dokumente' },
      { key: 'check', label: 'Prüfung' },
      { key: 'file', label: 'Einreichen' },
    ],
    action: <Button size="lg">Weiter</Button>,
  },
}
