import { scene } from './scene';
import { sheet } from './kit';
import { lino } from './lino';
import { bande } from './bande';
import { craie } from './craie';
import { pixel } from './pixel';
const q = new URLSearchParams(location.search), c = sheet(Number(q.get('w') ?? 1920), Number(q.get('w') ?? 1920) * 9 / 16);
({ lino, bande, craie, pixel } as const)[(q.get('style') ?? 'lino') as 'lino'](c, scene());
document.body.append(c.canvas); Object.assign(window, { ready: true });
