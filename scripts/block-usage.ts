// Which blocks and objects each chapter of the campaign uses, and which blocks none uses yet.
// Read this instead of the chapter files when planning a new chapter (docs/world-design-plan.md).
//
//   npx tsx scripts/block-usage.ts

import { createProtocolWorld } from '../src/game/worlds/protocolWorld';
import { CHAPTER_LABELS } from '../src/game/worlds/protocolRooms';
import { TileType, WireType } from '../src/game/types';

const world = createProtocolWorld();
const byChapter = new Map<string, Map<string, number>>();
const usedTiles = new Set<string>();
const add = (chapter: string, key: string) => {
  if (!byChapter.has(chapter)) byChapter.set(chapter, new Map());
  const counts = byChapter.get(chapter)!;
  counts.set(key, (counts.get(key) ?? 0) + 1);
};

for (const { level } of world.rooms) {
  const chapter = level.id.slice(0, 4);
  level.tiles.forEach((row, r) =>
    row.forEach((t, c) => {
      if (t !== TileType.AIR && t !== TileType.SOLID) {
        add(chapter, TileType[t]);
        usedTiles.add(TileType[t]);
      }
      if ((level.wires[r]?.[c] ?? 0) !== WireType.NONE) add(chapter, 'wire');
    })
  );
  for (const e of level.entities) if (e.kind !== 'spawn' && e.kind !== 'story_trigger') add(chapter, `${e.kind} (object)`);
}

console.log(`${world.rooms.length} rooms\n`);
for (const [chapter, counts] of byChapter) {
  const name = CHAPTER_LABELS[chapter]?.fr ?? chapter;
  console.log(`${name}: ${[...counts].sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k} ${n}`).join(', ')}`);
}
const unused = Object.keys(TileType).filter((k) => Number.isNaN(Number(k)) && k !== 'AIR' && k !== 'SOLID' && !usedTiles.has(k));
console.log(`\nBlocks no chapter uses yet: ${unused.join(', ')}`);
