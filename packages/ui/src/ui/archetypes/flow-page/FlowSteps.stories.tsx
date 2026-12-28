import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState } from 'react'
import { FlowSteps } from './FlowSteps'

const meta = {
  title: 'Skelett/Archetypes/FlowSteps',
  component: FlowSteps,
} satisfies Meta<typeof FlowSteps>

export default meta
type Story = StoryObj<typeof meta>

type Step = 'trip' | 'needs' | 'check' | 'file'

/** A truck's crossing in four steps: a passed step is ticked, and one not reachable is disabled. */
export const Crossing: Story = {
  args: { steps: [], step: '', onStep: () => {} },
  render: function Render() {
    const [step, setStep] = useState<Step>('needs')
    return (
      <FlowSteps
        steps={[
          { key: 'trip', label: 'Trip' },
          { key: 'needs', label: 'What you need' },
          { key: 'check', label: 'Check' },
          { key: 'file', label: 'File', disabled: true },
        ]}
        step={step}
        onStep={setStep}
      />
    )
  },
}

/**
 * Each step says how far its work is, whichever step is shown: nothing settled yet, changed
 * since it was settled, being settled now, settled with something left to put right, settled.
 * Where the steps have room, the words stand under the names; they are read out always.
 */
export const StepStatus: Story = {
  args: { steps: [], step: '', onStep: () => {} },
  render: function Render() {
    const [step, setStep] = useState<Step>('check')
    return (
      <FlowSteps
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
      />
    )
  },
}

/**
 * Five steps with long names, the second shown: each name breaks between its words, not inside
 * one, and the line still joins the numbers where the steps take different widths.
 */
export const LongStepNames: Story = {
  args: {
    steps: [
      { key: 'details', label: 'Details' },
      { key: 'requirements', label: 'Requirements' },
      { key: 'documents', label: 'Documents' },
      { key: 'review', label: 'Review and confirm' },
      { key: 'file', label: 'File' },
    ],
    step: 'requirements',
    onStep: () => {},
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
    steps: [
      { key: 'trip', label: 'Fahrt' },
      { key: 'requirements', label: 'Anforderungen' },
      { key: 'documents', label: 'Dokumente' },
      { key: 'check', label: 'Prüfung' },
      { key: 'file', label: 'Einreichen' },
    ],
  },
}
