import { Vector3, type Ray } from 'three';
import type { EggId } from '../../../data/eggs';
import createBox from './box';
import createChess from './chess';
import createCoffee from './coffee';
import createDisk from './disk';
import type { Egg, Surroundings, Tools } from './egg';
import createHangboard from './hangboard';
import createLamp from './lamp';
import createMap from './map';

const EGGS: Record<EggId, (tools: Tools) => Egg> = {
  chess: createChess,
  coffee: createCoffee,
  hangboard: createHangboard,
  map: createMap,
  lamp: createLamp,
  box: createBox,
  disk: createDisk,
};

const point = new Vector3();

/** Everything that can be clicked in the room. `current` is the one being looked at. */
export default class Eggs {
  readonly all: readonly Egg[];
  current: Egg | null = null;

  constructor(tools: Tools) {
    this.all = Object.values(EGGS).map((create) => create(tools));
  }

  get glow() {
    return this.all.reduce((most, { glow = 0 }) => Math.max(most, glow), 0);
  }

  get reports() {
    return this.all.flatMap(({ report }) => (report ? [report] : []));
  }

  get status() {
    return this.all.find(({ status }) => status)?.status ?? null;
  }

  get(id: EggId) {
    return this.all.find((egg) => egg.id === id);
  }

  hitBy(ray: Ray) {
    let nearest: Egg | null = null;
    let reach = Infinity;
    for (const egg of this.all) {
      const far = ray.intersectBox(egg.box, point)?.distanceTo(ray.origin) ?? Infinity;
      if (far < reach) [nearest, reach] = [egg, far];
    }
    return nearest;
  }

  leave() {
    this.current?.leave?.();
    this.current = null;
  }

  update(dt: number, room: Surroundings) {
    for (const egg of this.all) egg.update(dt, room);
  }
}
