/**
 * What the pages say for each code the API refuses with, in one language: a text, with {count}
 * where the code comes with a number, such as a length. The API words a refusal in English and
 * names its code; the pages say it in theirs.
 */
export interface IssueWords {
  /** A request whose entries were refused, each on its field. */
  refused: string
  /** A record somebody else saved since it was opened. */
  stale: string
  required: string
  not_accepted: string
  at_least_characters: string
  at_most_characters: string
  add_one: string
  add_at_least: string
  at_least: string
  at_most: string
  more_than: string
  less_than: string
  whole_number: string
  number: string
  decimal_places: string
  digits: string
  yes_or_no: string
  date: string
  date_time: string
  choice: string
}

export const englishIssueWords: IssueWords = {
  refused: 'What was entered is not accepted as it is.',
  stale: 'Somebody else has saved this since it was opened.',
  required: 'Required',
  not_accepted: 'Not accepted as entered',
  at_least_characters: 'At least {count} characters',
  at_most_characters: 'At most {count} characters',
  add_one: 'Add at least one',
  add_at_least: 'Add at least {count}',
  at_least: 'At least {count}',
  at_most: 'At most {count}',
  more_than: 'More than {count}',
  less_than: 'Less than {count}',
  whole_number: 'A whole number',
  number: 'A number',
  decimal_places: 'At most {count} decimal places',
  digits: 'At most {count} digits',
  yes_or_no: 'Yes or no',
  date: 'A date',
  date_time: 'A date and time',
  choice: 'One of the choices offered',
}

/** The same in German. */
export const germanIssueWords: IssueWords = {
  refused: 'Die Eingaben werden so nicht angenommen.',
  stale: 'Jemand anderes hat dies inzwischen gespeichert.',
  required: 'Pflichtfeld',
  not_accepted: 'So nicht angenommen',
  at_least_characters: 'Mindestens {count} Zeichen',
  at_most_characters: 'Höchstens {count} Zeichen',
  add_one: 'Mindestens einen Eintrag hinzufügen',
  add_at_least: 'Mindestens {count} Einträge hinzufügen',
  at_least: 'Mindestens {count}',
  at_most: 'Höchstens {count}',
  more_than: 'Mehr als {count}',
  less_than: 'Weniger als {count}',
  whole_number: 'Eine ganze Zahl',
  number: 'Eine Zahl',
  decimal_places: 'Höchstens {count} Nachkommastellen',
  digits: 'Höchstens {count} Ziffern',
  yes_or_no: 'Ja oder nein',
  date: 'Ein Datum',
  date_time: 'Ein Datum mit Uhrzeit',
  choice: 'Eine der angebotenen Möglichkeiten',
}
