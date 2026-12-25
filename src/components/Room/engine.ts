import {
  Color,
  FogExp2,
  MathUtils,
  NoToneMapping,
  PCFShadowMap,
  Raycaster,
  Scene,
  Vector2,
  WebGLRenderer,
} from 'three';
import type { EggId, FindId } from '../../data/eggs';
import type { ThemeName } from '../../data/themes';
import Eggs from './eggs';
import type { Say } from './eggs/egg';
import Eyes from './eyes';
import Haunting from './horror/haunting';
import { screenText } from './messages';
import Quality from './quality';
import createAir from './scene/air';
import createComputer from './scene/computer';
import Door from './scene/door';
import createFurniture from './scene/furniture';
import Lights from './scene/lights';
import createPost from './scene/post';
import createWalls from './scene/walls';
import chooseSeat, { type Glass, type Seat, type Size } from './seat';
import type Sound from './sound';
import Tube from './tube';
import Visit, { type Stage } from './visit';

const FADE_IN = 0.9;
const PARTY = 9;
const CAPTION = 4;
const LONGEST_STEP = 0.1;

/** What the room reports to the page, handled in src/page.ts. */
export type RoomEvent =
  | { type: 'stage'; stage: Stage; glass: Glass | null }
  | { type: 'look'; looking: boolean }
  | { type: 'caption'; text: string | null }
  | { type: 'found'; id: FindId }
  | { type: 'run'; command: string };

interface Setup {
  theme: ThemeName;
  horror: boolean;
  touch: boolean;
  calm: boolean;
  sound: Sound;
  emit: (event: RoomEvent) => void;
}

const raycaster = new Raycaster();
const pointer = new Vector2();

function createRenderer() {
  const renderer = new WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
  renderer.toneMapping = NoToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  return renderer;
}

/**
 * Builds the room and runs its parts in order every frame. The parts do the work: Visit (where the
 * visitor is), Eyes (camera), Tube (the screen), Door, Eggs, Haunting.
 */
export default class RoomEngine {
  readonly sound: Sound;
  #host: HTMLElement;
  #touch: boolean;
  #calm: boolean;
  #emit: (event: RoomEvent) => void;

  #visit: Visit;
  #tube: Tube;
  #eyes: Eyes;
  #door: Door;
  #computer: ReturnType<typeof createComputer>;
  #lights: Lights;
  #walls = createWalls();
  #air: ReturnType<typeof createAir>;
  #eggs: Eggs;
  #haunting: Haunting | null = null;

  #renderer: WebGLRenderer;
  #scene: Scene;
  #post: ReturnType<typeof createPost>;
  #quality: Quality;
  #observer: ResizeObserver;
  #seat: Seat;
  #pixels = 1;

  #time = 0;
  #fade = 0;
  #party = 0;
  #dread = 0;
  #hushAt = Infinity;
  #snapshot: string[] | null = null;
  #last: number | null = null;
  #frame = 0;
  #disposed = false;

  constructor(host: HTMLElement, { theme, horror, touch, calm, sound, emit }: Setup) {
    this.sound = sound;
    this.#host = host;
    this.#touch = touch;
    this.#calm = calm;
    this.#emit = emit;

    this.#renderer = createRenderer();
    host.append(this.#renderer.domElement);
    this.#quality = new Quality(Math.min(window.devicePixelRatio || 1, touch ? 1.6 : 2));

    this.#visit = new Visit({ onStage: () => this.#report(), onStep: () => sound.step() });
    this.#tube = new Tube(theme, { calm });
    this.#eyes = new Eyes({ calm });
    this.#door = new Door({ touch, calm, onShut: () => sound.door() });
    this.#computer = createComputer();
    this.#lights = new Lights(this.#computer.monitor, { touch });
    this.#air = createAir({ touch });
    this.#eggs = new Eggs({
      sound,
      driveLight: (on) => this.#computer.driveLight(on),
      run: (command) => {
        emit({ type: 'run', command });
        this.sit();
      },
    });
    this.#scene = this.#furnish();
    this.setHorror(horror);

    this.#post = createPost(this.#renderer, this.#scene, this.#eyes.camera);
    this.#seat = this.#fit();
    this.#observer = new ResizeObserver(() => {
      this.#resize();
      if (this.#last !== null) this.#draw(0);
    });
    this.#observer.observe(host);
  }

  #furnish() {
    const scene = new Scene();
    scene.background = new Color('#010203');
    scene.fog = new FogExp2('#020406', 0.085);
    this.#computer.monitor.add(this.#air.beam);
    scene.add(
      this.#walls.group,
      createFurniture(this.#computer.rubber),
      this.#computer.group,
      ...this.#eggs.all.map((egg) => egg.object),
      this.#lights.group,
      this.#door.group,
      this.#air.dust,
    );
    return scene;
  }

  async start() {
    this.#renderer.setRenderTarget(this.#post.composer.renderTarget1);
    await this.#renderer.compileAsync(this.#scene, this.#eyes.camera);
    this.#renderer.setRenderTarget(null);
    if (this.#disposed) return;
    this.#last = performance.now();
    this.#frame = requestAnimationFrame(this.#tick);
    this.#report();
  }

  dispose() {
    this.#disposed = true;
    cancelAnimationFrame(this.#frame);
    this.#observer.disconnect();
    this.#post.composer.dispose();
    this.#renderer.dispose();
    this.#renderer.domElement.remove();
    this.sound.dispose();
  }

  #report() {
    this.#emit({ type: 'stage', stage: this.#visit.stage, glass: this.#seat.glass });
  }

  hold(on: boolean) {
    this.#visit.hold(on && !this.#eggs.current);
  }

  nudge(distance: number) {
    this.#visit.nudge(distance);
  }

  wander() {
    this.stepBack();
    this.#visit.wander();
  }

  look(x: number, y: number) {
    this.#eyes.look(x, y);
    if (this.#haunting) this.#haunting.pointer = [x, y];
  }

  labelAt(x: number, y: number) {
    return this.#eggAt(x, y)?.label ?? null;
  }

  /** True when the tap hit something in the room, false when it should count as walking on. */
  tap(x: number, y: number) {
    const egg = this.#eggAt(x, y);
    const { current } = this.#eggs;
    if (current && egg !== current) {
      this.stepBack();
      return true;
    }
    if (!egg) return false;
    this.#eggs.current = egg;
    this.#visit.halt();
    this.use(egg.id, (text) => this.#emit({ type: 'caption', text }));
    this.#emit({ type: 'look', looking: true });
    return true;
  }

  use(id: EggId, say: Say = () => {}) {
    this.#eggs.get(id)?.use(say);
    this.#emit({ type: 'found', id });
  }

  stepBack() {
    if (!this.#eggs.current) return;
    this.#eggs.leave();
    this.#emit({ type: 'caption', text: null });
    this.#emit({ type: 'look', looking: false });
  }

  startParty() {
    this.#party = PARTY;
    this.#emit({ type: 'found', id: 'konami' });
  }

  setTheme(name: ThemeName) {
    this.#tube.setTheme(name);
  }

  setHorror(on: boolean) {
    if (on === Boolean(this.#haunting?.on)) return;
    this.#haunting ??= this.#haunt();
    this.#haunting.turn(on);
    if (this.#last !== null) this.#draw(0);
  }

  #haunt() {
    const haunting = new Haunting({
      monitor: this.#computer.monitor,
      tube: this.#tube,
      moon: this.#door.light,
      sound: this.sound,
      calm: this.#calm,
      say: (text) => {
        if (!this.#visit.standing || this.#eggs.current) return;
        this.#emit({ type: 'caption', text });
        this.#hushAt = this.#time + CAPTION;
      },
    });
    this.#scene.add(haunting.group);
    return haunting;
  }

  stir({ loud = false } = {}) {
    this.#haunting?.stir(loud);
  }

  sit({ skip = false } = {}) {
    const first = !this.#tube.on;
    const atOnce = skip || this.#calm;
    this.stepBack();
    this.#snapshot = null;
    this.#tube.on = true;
    if (first && !skip) this.sound.switchOn();
    if (atOnce) {
      this.#fade = 1;
      this.#door.shut(this.#time);
    }
    this.#visit.sit({ boot: first && !atOnce, atOnce });
  }

  /** Gets up from the desk. `lines` stay on the glass as a still picture of the terminal. */
  stand(lines: string[]) {
    this.#snapshot = lines;
    this.#visit.stand();
  }

  print() {
    this.#tube.print();
  }

  /** Resolves when the light is back. */
  cutPower() {
    this.sound.door();
    return this.#tube.cutPower();
  }

  #eggAt(x: number, y: number) {
    if (!this.#visit.standing) return null;
    raycaster.setFromCamera(pointer.set(x, -y), this.#eyes.camera);
    return this.#eggs.hitBy(raycaster.ray);
  }

  #tick = (now: number) => {
    this.#frame = requestAnimationFrame(this.#tick);
    const passed = now - (this.#last ?? now);
    if (this.#canRest(passed)) return;
    this.#last = now;
    const busy = this.#visit.stage !== 'terminal' && !document.hidden;
    if (busy && this.#quality.measure(passed)) this.#resize();
    this.#draw(Math.min(passed / 1000, LONGEST_STEP));
  };

  /** Draws slower behind the terminal, and not at all when that fills the window. */
  #canRest(passed: number) {
    const { stage, clock } = this.#visit;
    if (stage !== 'terminal' || clock <= 0.35 || !this.#tube.settled) return false;
    return passed < 40 || (!this.#seat.glass && !this.#haunting?.on);
  }

  /** In horror mode the canvas lies on top of the terminal, so the glass has to be transparent. */
  get #hasHole() {
    return Boolean(this.#haunting?.on) && this.#visit.stage === 'terminal';
  }

  #draw(dt: number) {
    this.#update(dt);
    this.#render();
  }

  #update(dt: number) {
    const visit = this.#visit;
    const tube = this.#tube;
    const eyes = this.#eyes;
    const eggs = this.#eggs;
    const door = this.#door;
    const haunting = this.#haunting;
    const haunted = haunting?.here ?? false;
    this.#time += dt;
    this.#fade = Math.min(1, this.#fade + dt / FADE_IN);
    const time = this.#time;

    if (time > this.#hushAt) {
      this.#hushAt = Infinity;
      if (!eggs.current) this.#emit({ type: 'caption', text: null });
    }
    visit.update(dt);
    tube.update(dt, { time, boot: visit.booting ? visit.clock : null, party: this.#party > 0 });
    this.#party = Math.max(0, this.#party - dt);
    eggs.update(dt, {
      time,
      camera: eyes.camera,
      color: tube.color,
      level: tube.level,
      outside: door.light.intensity,
      party: this.#party > 0,
      haunted,
      pixels: this.#pixels,
    });
    eyes.update(dt, { time, visit, view: eggs.current?.view, chair: this.#seat });
    haunting?.update(dt, {
      time,
      visit,
      seat: this.#seat,
      camera: eyes.camera,
      lamp: eggs.glow,
      night: door.isShut,
      busy: eggs.current !== null,
    });
    this.#setMood(haunting?.dread ?? 0);
    door.update(time, {
      position: eyes.camera.position,
      seat: visit.seat,
      dread: this.#dread,
      followed: haunting?.on ?? false,
    });
    this.#lights.update({ tube, seat: visit.seat, eyes, glow: eggs.glow });
    this.#air.update(tube, time);
    this.sound.hum(tube.level * (1 - 0.6 * visit.seat), this.#dread);
    this.#computer.update(tube, {
      time,
      near: visit.seat,
      hole: this.#hasHole,
      text: screenText({
        visit,
        snapshot: this.#snapshot,
        reports: haunting?.here ? [...eggs.reports, haunting.report] : eggs.reports,
        status: eggs.status,
        touch: this.#touch,
        haunted,
        blink: this.#calm || time % 1.06 < 0.58,
      }),
    });
  }

  #setMood(dread: number) {
    if (dread === this.#dread) return;
    this.#dread = dread;
    this.#walls.openBlinds(dread);
    this.#door.light.shadow.needsUpdate = true;
  }

  #render() {
    this.#post.render({
      time: this.#time,
      fade: this.#fade,
      near: this.#visit.seat,
      hole: this.#hasHole,
      dread: this.#dread,
    });
  }

  #resize() {
    this.#seat = this.#fit();
    if (this.#visit.stage === 'terminal') this.#report();
  }

  #fit() {
    const { density } = this.#quality;
    const { camera } = this.#eyes;
    const size: Size = {
      width: this.#host.clientWidth || 1,
      height: this.#host.clientHeight || 1,
    };
    const height = size.height * density;
    this.#eyes.resize(size.width / size.height);
    this.#renderer.setPixelRatio(density);
    this.#renderer.setSize(size.width, size.height);
    this.#post.resize(size, this.#quality);
    this.#air.resize(height);
    this.#pixels = height / (2 * Math.tan(MathUtils.degToRad(camera.fov / 2)));
    return chooseSeat(this.#computer.monitor, camera, size);
  }
}
