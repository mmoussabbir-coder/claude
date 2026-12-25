// The type of the posters, and the hands that write on the sets and the pages, for the painters' workers: they have no
// style sheet. Kept inside the code, because the desktop build runs from files, where nothing can be fetched.

import gothic from '../../../assets/fonts/league-gothic-latin-400-normal.woff2?inline';
import aurore from '../../../assets/fonts/la-belle-aurore/la-belle-aurore-latin-400-normal.woff2?inline';
import wear0 from '../../../assets/fonts/climate-crisis-wear0.woff2?inline';
import wear1 from '../../../assets/fonts/climate-crisis-wear1.woff2?inline';
import wear2 from '../../../assets/fonts/climate-crisis-wear2.woff2?inline';
import wear3 from '../../../assets/fonts/climate-crisis-wear3.woff2?inline';
import wear4 from '../../../assets/fonts/climate-crisis-wear4.woff2?inline';
import mansalva from '../../../assets/fonts/mansalva/mansalva-latin-400-normal.woff2?inline';

const bytes = (uri: string): ArrayBuffer => Uint8Array.from(atob(uri.slice(uri.indexOf(',') + 1)), (c) => c.charCodeAt(0)).buffer;
export const FONTS = [['League Gothic', bytes(gothic)], ['La Belle Aurore', bytes(aurore)], ['Mansalva', bytes(mansalva)], ...[wear0, wear1, wear2, wear3, wear4].map((w, i) => [`Tirage ${i}`, bytes(w)] as const)] as ReadonlyArray<readonly [string, ArrayBuffer]>;
