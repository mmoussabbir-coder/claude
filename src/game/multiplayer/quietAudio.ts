// Sound for the other players' simulations. Every simulation runs the whole room (its machines, its
// enemies), so letting each one play everything would play the room 2 to 8 times over, and the looping
// sounds (hums, wind, the zone's music) would fight. The first player's simulation plays the room; the
// others play only what their own Nova does.
import type { GravityAudioEngine } from '../audio';

const OWN_SOUNDS = new Set([
  'airJump',
  'bounce',
  'celesteDeath',
  'celesteReform',
  'crystalRefill',
  'dash',
  'flip',
  'footstep',
  'glassShatter',
  'gravityCrystal',
  'hurt',
  'jump',
  'land',
  'latticeShatter',
  'pogoClang',
  'portalPass',
  'powerUp',
  'shard',
  'switchBlock',
  'teslaEnter',
  'teslaExit',
  'turboBumper',
  'wallJump',
  'wavedash',
  'zipLaunch',
]);

const silent = () => {};

export function playerOnlyAudio(engine: GravityAudioEngine): GravityAudioEngine {
  return new Proxy(engine, {
    get(target, key) {
      const value = Reflect.get(target, key, target);
      if (typeof value !== 'function') return value;
      return typeof key === 'string' && OWN_SOUNDS.has(key) ? value.bind(target) : silent;
    },
  });
}
