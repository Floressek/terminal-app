# Terminal portfolio

You walk into a dark room. An old computer barely glows on the desk. You walk up, switch it on, and it is my portfolio: a working terminal inside the glass. You are not the only one who came in.

The screen is the only lamp in the room, so `theme synthwave` changes more than the text.

## Run it

```bash
pnpm install
pnpm dev      # http://localhost:5173
pnpm test
pnpm typecheck
pnpm lint
pnpm format
pnpm build    # checks the types, then writes static files to dist/
```

Node 22.13 or newer, only to build. Nothing runs on the server afterwards.

## Host it

`dist/` is a static site: about 1 MB, 290 KB compressed. No backend, database or environment variables, and it works from a subfolder.

- **Any static host:** build with `pnpm build`, publish `dist`.
- **Railway:** it recognises Vite and serves `dist` on its own. Leave the custom start command empty, because there is no `start` script.
- **Your own server:** turn on gzip or brotli. Names in `assets/` contain a hash, so cache those files for good and never cache `index.html`.

It has to be served over HTTP; opening `index.html` from the disk shows only the title. Visitors need a browser from 2024 or later. Without WebGL 2 they get the terminal without the room.

## Change what it says

Everything about me lives in `src/data`. Commands, files inside the terminal, the portfolio page, the opening title and the facts in `index.html` read from there, so a new job is one edit.

| File                     | What is in it                                                |
| ------------------------ | ------------------------------------------------------------ |
| `profile.ts`             | name, role, work, education, papers, certifications, contact |
| `projects.ts`            | projects; `featured` ones show first                         |
| `skills.ts`, `thesis.ts` | skills by group, thesis facts and results                    |
| `themes.ts`              | phosphor colours, and the light each one throws              |
| `eggs.ts`                | hints for what is hidden in the room                         |
| `horror.ts`              | what everything says in horror mode                          |

## How it fits together

React and strict TypeScript. The room is plain three.js.

```text
src/
  App.tsx          puts the room, the overlay and the terminal together
  page.ts          what the page knows about the visit: events in, state out
  components/
    Room/          the 3D part, downloaded separately
      engine.ts    builds the room and runs the rest once per frame
      visit.ts     where the visitor is: walk, desk, sitting, terminal, leaving
      eyes.ts      the camera
      tube.ts      the glow of the screen, which lights the room
      eggs/        one file per thing you can click
      horror/      what moves in with horror mode
      scene/       what the room looks like
    Hud/           title, captions and hints over the room
    Terminal/      the text on the glass; Portfolio/ and Snake/ open inside it
  shell/           parser, runner, registry, session
  commands/        plain objects, one file per group
  filesystem/      in-memory files, built from src/data
  games/           rules of Snake, the chess position
  hooks/           gestures, switches that are remembered, the shell session
```

Three rules keep it apart:

- Only `visit.ts` decides where the visitor is. The camera, the lights and the page follow it.
- The room and the terminal never import each other. `App` hands one what it needs from the other.
- `shell`, `commands`, `filesystem` and `games` have no React in them, so they are tested without a page.

If the room fails to load, or there is no WebGL, the page is just the terminal.

### Horror mode

On when somebody comes in, and so is the sound. Both have a button in the corner of the room and a command in the terminal, and the browser remembers what a visitor chose. The defaults are two lines in `App.tsx`: change `hasRoom && !calm` to `false` and the first visit is an ordinary one.

- `follower.ts` is the second shadow in the light from the door. When that falls shut, `haunting.ts` takes over and decides what happens when; `nerve.ts` how far the hands dare to come. While there is something to read under them they are patient.
- `grip.ts` walks the fingertips over an edge, `finger.ts` bends the joints so that the tip ends up there, `skin.ts` pulls the skin over them.
- One number, `dread`, goes from 0 to 1 and takes the moon, the blinds, the sound and the picture with it.
- The hands lie on top of the text. In this mode the page puts the canvas above the terminal, and the glass in it is a hole.

People who ask their system for less motion start without it. If they turn it on they get the hands and the red moon, but nothing jumps at them.

Browsers allow no sound before the first click or key, so `sound.ts` waits for one. In a background tab it stops.

The sound that is always there has six layers, one file each in `Room/background`: rain, an old computer, a radio next to a station, a screen without a signal, the lamp in the corridor and a soft chord. How much there is of each stands at the top of `background.ts`, next to `VOLUME` and `HORROR`. Nothing is downloaded, all of it is synthesized.

### Add a command

Put it in one of the files in `src/commands`:

```ts
hello: {
  description: 'Say hello',
  usage: 'hello [name]',
  run: ({ args }) => `Hello, ${args[0] ?? 'stranger'}`,
},
```

It shows up in `help`, `man`, `which` and Tab. A string is always shown as text; for markup use the `html` template from `utils/markup.ts`, which escapes what you put into it. An async generator can print over time and stops on Ctrl+C.

### Add something to click in the room

Start with its hint in `data/eggs.ts`. From there the compiler asks for the rest: a file in `Room/eggs`, which follows the interface in `egg.ts`, and a line in `index.ts` next to it. `coffee.ts` is the simplest one to copy.

## License

MIT, see [LICENSE](LICENSE). The font is [VT323](https://fonts.google.com/specimen/VT323), under the OFL.
