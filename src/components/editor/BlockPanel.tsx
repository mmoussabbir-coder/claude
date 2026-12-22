// The blocks, at the left of the room: find one, see them all by family, and set the one in hand.

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Search, X } from 'lucide-react';
import type { LevelData, PaletteCategory, PaletteItem } from '../../game/types';
import { DIM, INK, LINE } from '../atlas/ui';
import { BlockIcon } from '../BlockIcon';
import { BLOCK_GROUPS, CATEGORIES, findBlocks, itemById, itemsOf, shortName } from './blockGroups';

const FOCUS = 'focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#8affc8]';

const Block: React.FC<{ item: PaletteItem; level: LevelData; active: boolean; onPick: (item: PaletteItem) => void }> = ({ item, level, active, onPick }) => (
  <button
    type="button"
    data-block={item.id}
    aria-pressed={active}
    title={`${item.label} : ${item.shortDesc}`}
    onClick={() => onPick(item)}
    className={`pt-2 pb-1.5 px-0.5 flex flex-col items-center gap-1.5 rounded-lg cursor-pointer ${FOCUS} ${active ? 'bg-[#22305f] ring-2 ring-[#8affc8]' : 'hover:bg-[#172144]'}`}
  >
    <BlockIcon item={item} level={level} size={44} />
    <span className={`w-[calc(100%+8px)] tracking-tight text-[12px] leading-[14px] text-center line-clamp-2 min-h-[28px] ${active ? 'text-white font-semibold' : 'text-[#c0cdf0]'}`}>{shortName(item)}</span>
  </button>
);

export const BlockPanel: React.FC<{
  level: LevelData;
  category: PaletteCategory;
  onCategory: (category: PaletteCategory) => void;
  selected: PaletteItem;
  /** False while the tool in hand places nothing. */
  inHand: boolean;
  recentIds: readonly string[];
  searchRef: React.RefObject<HTMLInputElement | null>;
  onPick: (item: PaletteItem) => void;
  /** Settings of the block in hand. */
  settings: React.ReactNode;
}> = ({ level, category, onCategory, selected, inHand, recentIds, searchRef, onPick, settings }) => {
  const [text, setText] = useState('');
  const listRef = useRef<HTMLDivElement | null>(null);
  const found = useMemo(() => findBlocks(text), [text]);
  const searching = text.trim() !== '';
  useEffect(() => {
    if (listRef.current) listRef.current.scrollTop = 0;
  }, [category, searching]);
  const pick = (item: PaletteItem) => {
    onPick(item);
    if (searching) {
      setText('');
      searchRef.current?.blur();
    }
  };
  const block = (item: PaletteItem) => <Block key={item.id} item={item} level={level} active={inHand && item.id === selected.id} onPick={pick} />;

  return (
    <aside aria-label="Blocs" className={`w-[316px] shrink-0 flex flex-col min-h-0 bg-[#0c1228] border-r ${LINE}`}>
      <div className="px-3 pt-3">
        <div className="relative">
          <Search className={`absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 ${DIM}`} />
          <input
            ref={searchRef}
            type="text"
            aria-label="Chercher un bloc"
            placeholder="Chercher un bloc"
            title="Chercher un bloc (Ctrl+F)"
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && found[0]) pick(found[0]);
              if (e.key === 'Escape') {
                setText('');
                e.currentTarget.blur();
              }
            }}
            className="w-full h-9 pl-9 pr-9 rounded-lg bg-[#070b19] border border-[#94aae6]/18 text-[13px] text-[#eaf1ff] placeholder:text-[#8b9bc8] hover:border-[#94aae6]/35 focus:outline-none focus:border-[#8affc8]"
          />
          {searching && (
            <button type="button" aria-label="Effacer la recherche" onClick={() => setText('')} className={`absolute right-1 top-1 w-7 h-7 grid place-items-center rounded-md cursor-pointer hover:bg-[#172144] ${DIM}`}>
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {!searching && (
        <>
          <div className="px-3 pt-3 grid grid-cols-6 gap-1" aria-label="Derniers blocs">
            {recentIds.map((id, i) => {
              const item = itemById(id);
              if (!item) return null;
              const active = inHand && id === selected.id;
              return (
                <button
                  key={id}
                  type="button"
                  aria-pressed={active}
                  aria-label={`${item.label}, touche ${i + 1}`}
                  title={`${item.label} (touche ${i + 1})`}
                  onClick={() => pick(item)}
                  className={`pt-1 pb-0.5 flex flex-col items-center rounded-lg cursor-pointer ${FOCUS} ${active ? 'bg-[#22305f] ring-2 ring-[#8affc8]' : 'hover:bg-[#172144]'}`}
                >
                  <BlockIcon item={item} level={level} size={30} />
                  <span className={`text-[12px] leading-4 ${DIM}`}>{i + 1}</span>
                </button>
              );
            })}
          </div>
          <div role="tablist" aria-label="Familles de blocs" className={`mt-2 px-1.5 flex justify-between border-b ${LINE}`}>
            {CATEGORIES.map((c) => (
              <button
                key={c.id}
                type="button"
                role="tab"
                aria-selected={category === c.id}
                onClick={() => onCategory(c.id)}
                className={`h-10 px-1.5 -mb-px border-b-2 text-[13px] cursor-pointer ${FOCUS} ${category === c.id ? 'border-[#8affc8] text-white font-semibold' : 'border-transparent text-[#9dadd6] hover:text-white'}`}
              >
                {c.label}
              </button>
            ))}
          </div>
        </>
      )}

      <div ref={listRef} className="flex-1 min-h-0 overflow-y-auto gp-scroll px-2.5 pb-3">
        {searching ? (
          found.length > 0 ? (
            <div className="pt-3 grid grid-cols-4 gap-1">{found.map(block)}</div>
          ) : (
            <p className={`pt-6 px-2 text-[13px] text-center ${DIM}`}>Aucun bloc ne s’appelle comme ça.</p>
          )
        ) : (
          BLOCK_GROUPS.filter((g) => g.category === category).map((g) => (
            <section key={g.title} className="pt-3">
              <h3 className={`px-1.5 pb-1 text-[12px] ${DIM}`}>{g.title}</h3>
              <div className="grid grid-cols-4 gap-1">{itemsOf(g).map(block)}</div>
            </section>
          ))
        )}
      </div>

      {inHand && (
        <section aria-label="Bloc en main" data-testid="editor-brush-params-panel" className={`shrink-0 max-h-[46%] overflow-y-auto gp-scroll px-4 py-3.5 border-t ${LINE} bg-[#101836]`}>
          <div className="flex items-start gap-3">
            <BlockIcon item={selected} level={level} size={44} />
            <div className="min-w-0">
              <h3 className={`text-[14px] leading-5 font-semibold ${INK}`}>{selected.label}</h3>
              <p className={`text-[12px] leading-[17px] ${DIM}`}>{selected.shortDesc}</p>
            </div>
          </div>
          {settings && <div className="mt-3.5">{settings}</div>}
        </section>
      )}
    </aside>
  );
};
