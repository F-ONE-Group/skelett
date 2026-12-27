const ALPHABET = 'abcdefghijklmnopqrstuvwxyz0123456789'

/**
 * An id as skelett's backend writes them (skelett.database.generate_id), made by the pages:
 * what it is of, in four characters, and ten random ones, as cust_k3v9x0q2ab. A new record is
 * saved under the id its page gave it, so the page knows its address before the first save.
 */
export function newId(prefix: string): string {
  // 252 is the largest multiple of the alphabet's 36 a byte holds: above it, a byte would
  // favour the first letters.
  const characters: string[] = []
  while (characters.length < 10) {
    for (const byte of crypto.getRandomValues(new Uint8Array(16))) {
      if (byte < 252 && characters.length < 10) characters.push(ALPHABET[byte % 36]!)
    }
  }
  return `${prefix}_${characters.join('')}`
}
