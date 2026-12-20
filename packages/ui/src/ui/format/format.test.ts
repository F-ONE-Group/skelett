/// <reference types="node" />
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { dateTimeText, formatDateTime, parseDateTimeText } from './format.ts'

// The browser's own zone is another than the field's, so reading the field's as local shows.
process.env.TZ = 'Europe/Berlin'

const london = 'Europe/London'
const today = new Date('2026-12-18T12:00:00Z')
const read = (text: string, timeZone?: string) => parseDateTimeText(text, 'de-AT', today, timeZone)

test('a time is read as the clocks of the zone show it, in winter and in summer', () => {
  assert.equal(read('15.1.2027 06:00', london), '2027-01-15T06:00:00.000Z')
  assert.equal(read('15.7.2027 06:00', london), '2027-07-15T05:00:00.000Z')
  assert.equal(read('1.6.2027 10:00', 'Asia/Kolkata'), '2027-06-01T04:30:00.000Z')
})

test('without a zone, a time is read as the browser’s own, as before', () => {
  assert.equal(read('15.1.2027 06:00'), '2027-01-15T05:00:00.000Z')
  assert.equal(read('15.7.2027 06:00'), '2027-07-15T04:00:00.000Z')
})

test('a time the clocks skip as they go forward does not parse', () => {
  // London's clocks go from 01:00 to 02:00 on 28 March 2027.
  assert.equal(read('28.3.2027 00:59', london), '2027-03-28T00:59:00.000Z')
  assert.equal(read('28.3.2027 01:00', london), undefined)
  assert.equal(read('28.3.2027 01:30', london), undefined)
  assert.equal(read('28.3.2027 02:00', london), '2027-03-28T01:00:00.000Z')
})

test('a time the clocks show twice as they go back is the first', () => {
  // London's clocks go from 02:00 back to 01:00 on 25 October 2026.
  assert.equal(read('25.10.2026 00:59', london), '2026-10-24T23:59:00.000Z')
  assert.equal(read('25.10.2026 01:30', london), '2026-10-25T00:30:00.000Z')
  assert.equal(read('25.10.2026 02:00', london), '2026-10-25T02:00:00.000Z')
})

test('both of a twice-shown hour are written as the clocks show them, and named apart', () => {
  assert.equal(dateTimeText('2026-10-25T00:30:00Z', 'de-AT', london), '25.10.2026 01:30')
  assert.equal(dateTimeText('2026-10-25T01:30:00Z', 'de-AT', london), '25.10.2026 01:30')
  assert.match(formatDateTime('2026-10-25T00:30:00Z', 'en-GB', london), /01:30 BST$/)
  assert.match(formatDateTime('2026-10-25T01:30:00Z', 'en-GB', london), /01:30 GMT$/)
})

test('what is written reads back as the same instant, around both changes', () => {
  for (const iso of [
    '2026-10-25T00:30:00.000Z',
    '2026-10-25T02:30:00.000Z',
    '2027-03-28T00:30:00.000Z',
    '2027-03-28T01:30:00.000Z',
    '2027-07-15T05:00:00.000Z',
  ])
    assert.equal(read(dateTimeText(iso, 'de-AT', london), london), iso)
})

test('what is left out of the date is filled in from today in the zone', () => {
  // 23:30 in London on 31 December is already 1 January in Berlin, the browser's zone.
  const newYearsEve = new Date('2026-12-31T23:30:00Z')
  assert.equal(
    parseDateTimeText('31.12 08:00', 'de-AT', newYearsEve, london),
    '2026-12-31T08:00:00.000Z',
  )
  assert.equal(
    parseDateTimeText('1.1 08:00', 'de-AT', newYearsEve, 'Pacific/Auckland'),
    '2026-12-31T19:00:00.000Z',
  )
})

test('a zone with no offset from GMT is named GMT in every locale, and others keep their names', () => {
  for (const locale of ['en-GB', 'de-AT', 'fr', 'ja']) {
    assert.match(formatDateTime('2027-01-15T06:00:00Z', locale, london), /06:00 GMT$/)
    assert.match(formatDateTime('2027-01-15T06:00:00Z', locale, 'Atlantic/Reykjavik'), /GMT$/)
  }
  assert.match(formatDateTime('2027-07-15T05:00:00Z', 'en-GB', london), /06:00 BST$/)
  assert.match(formatDateTime('2027-07-15T05:00:00Z', 'de-AT', london), /06:00 GMT\+1$/)
  assert.match(formatDateTime('2027-01-15T06:00:00Z', 'de-AT', 'Europe/Paris'), /07:00 MEZ$/)
  assert.match(formatDateTime('2027-01-15T06:00:00Z', 'en-GB', 'UTC'), /06:00 UTC$/)
})
