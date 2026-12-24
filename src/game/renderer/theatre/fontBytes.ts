// The two hands that write on the sets, for the painters' worker: it has no style sheet. Kept inside the code, because
// the desktop build runs from files, where nothing can be fetched.

import gothic from '../../../assets/fonts/league-gothic-latin-400-normal.woff2?inline';
import aurore from '../../../assets/fonts/la-belle-aurore/la-belle-aurore-latin-400-normal.woff2?inline';

const bytes = (uri: string): ArrayBuffer => Uint8Array.from(atob(uri.slice(uri.indexOf(',') + 1)), (c) => c.charCodeAt(0)).buffer;
export const FONTS = [['League Gothic', bytes(gothic)], ['La Belle Aurore', bytes(aurore)]] as const;
