/* The drawing at the head of each page: what it shows, its name in both languages, and the red notes in it.
   The names match the labels in the workshop scene (src/scene/spots.js): change both together.
   Notes: at = where the paper slip hangs, to = what it points at, in % of the drawing. */
type Lang = 'en' | 'nl';
interface Note { at: [number, number]; to: [number, number]; r?: number; en: string; nl: string }
interface Plate { src: string; w: number; h: number; spot?: string; focus?: string; name: Record<Lang, string>; alt: Record<Lang, string>; notes: Note[] }
export const PLATES: Record<string, Plate> = {
  '/touchscreens/': {
    src: 'table', w: 1920, h: 820, spot: 'table', focus: '50% 45%',
    name: { nl: 'Verhalentafel', en: 'Story table' },
    alt: { nl: 'Tekening van een houten tafel in de werkplaats, met een aanraakscherm verzonken in het blad', en: 'Drawing of a wooden table in the workshop with a touchscreen set into its top' },
    notes: [
      { at: [71, 14], to: [58, 43], nl: 'onze eigen software', en: 'our own software' },
      { at: [86, 58], to: [79, 74], r: 1.2, nl: 'verzonken in een houten tafel', en: 'set into a wooden table' },
    ],
  },
  '/jan-truijen/': {
    src: 'jan', w: 1920, h: 838, spot: 'jan', focus: '50% 40%',
    name: { nl: 'Pratend schilderij', en: 'Talking painting' },
    alt: { nl: 'Tekening van het portret van Jan Truijen boven een antieke typemachine op een houten bureau', en: 'Drawing of the portrait of Jan Truijen above an antique typewriter on a wooden desk' },
    notes: [
      { at: [68, 22], to: [56, 34], nl: 'dit schilderij is een scherm', en: 'this painting is a screen' },
      { at: [32, 66], to: [44, 76], r: 1.2, nl: 'hier typt u uw brief', en: 'type your letter here' },
    ],
  },
  '/puzzlequests/': {
    src: 'key', w: 1920, h: 838, spot: 'key', focus: '45% 60%',
    name: { nl: 'Puzzelspeurtocht', en: 'Puzzle trail' },
    alt: { nl: 'Tekening van de werkbank met de sleutel met leeuwenkop, de groene printplaat en gereedschap', en: 'Drawing of the workbench with the lion’s-head key, the green circuit board and tools' },
    notes: [
      { at: [84, 24], to: [68, 41], nl: 'de sleutel met leeuwenkop', en: 'the lion’s-head key' },
      { at: [16, 60], to: [32, 68], r: 1.2, nl: 'de echte elektronica', en: 'the real electronics' },
    ],
  },
  '/immersive/': {
    src: 'boat', w: 1920, h: 820, spot: 'boat', focus: '45% 40%',
    name: { nl: 'VR-rondvaart', en: 'VR canal tour' },
    alt: { nl: 'Tekening van een roeiboot aan de kade, met de werkplaats op de achtergrond', en: 'Drawing of a rowing boat moored at the quay, with the workshop behind it' },
    notes: [{ at: [76, 40], to: [57, 46], nl: 'aan boord van een echte boot', en: 'aboard a real boat' }],
  },
  '/contact/': {
    src: 'desk', w: 1700, h: 541, focus: '45% 50%',
    name: { nl: 'Schrijf ons', en: 'Write to us' },
    alt: { nl: 'Tekening van een antieke typemachine op een bureau, met een stapeltje brieven ernaast', en: 'Drawing of an antique typewriter on a desk with a few letters beside it' },
    notes: [],
  },
};
