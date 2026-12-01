# Authoring a kit moment

For whoever adds a moment: a person, or a model run by `.claude/workflows/author-moments.js`. A moment is one effect packaged as a folder that a builder mounts by pasting markup. The builder is often a small model. It will not debug your effect, so it has to work everywhere the first time.

Read `kit/README.md` first, then two existing moments as models: `type-scrub` (small) and `marquee-type` (looping, with a control).

## What is worth adding

- It gives a page something a builder cannot cheaply write itself: measured from the real layout, driven by scroll or pointer, drawn on a canvas, or a real control the visitor operates.
- It carries the client's content: their words, figures, pictures, table. Decoration with nothing in it is not a moment.
- It is not one of the effects every generated page has: glowing gradient blobs, light beams, frosted-glass cards, typewriter text, cards that tilt on hover, everything fading up on scroll, confetti.
- It does one thing. Options change the degree, not the kind.

## Files, in `kit/moments/<name>/`

| File | Rules |
|---|---|
| `moment.js` | 14,336 bytes at most. A vanilla ES module with no imports and nothing touching `window`, `document` or `navigator` at the top level (the tests import it in Node). `export default function mount(root, options = {})` returns a cleanup function. |
| `moment.css` | Every selector starts with `[data-moment="<name>"]`. About 6 KB at most. |
| `README.md` | 1,536 bytes at most, in the shape of the existing ones: what it does in one line; Fits; Needs; the markup to paste (stylesheet link, element, module script); an options table; its weight; what it does when paused, under reduced motion, without JavaScript and on a phone; a "Do not" line. |
| `demo.html` | Shows every variant with long and short content, and right-to-left text when the moment handles text. Links `../../system.css` and `./moment.css`, sets demo-only tokens in a `<style>`, and ends with the same module script as the existing demos (`window.mountAll`, `window.cleanups`). |

## The contract the tests hold you to

1. With JavaScript off, all content is visible. Under `prefers-reduced-motion: reduce`, `mount` returns at once and leaves the static content or one still frame.
2. Calling `mount(root)` twice returns the same cleanup and does not mount twice.
3. The cleanup restores the root's markup exactly, and removes every listener, observer, timer, animation frame and canvas. Mounting again afterwards works.
4. No sideways scroll at 1440 by 900 or 375 by 812. No console errors and no page errors.

## The contract a reviewer holds you to

5. Work happens only near the screen and in a visible tab. A loop pauses off screen and when the tab is hidden. Motion that loops has a visible pause control that is a real `<button>`, with its text set through options so it can be translated.
6. Options come from the `options` object first, then `data-*` attributes, then a default that looks right.
7. Text that is split for an effect stays readable to assistive technology. Everything operable is reachable by keyboard with a visible focus ring in `--ring`. Nothing appears on hover only. A canvas is `aria-hidden` and whatever it shows also exists in the page.
8. Read only these tokens, each with a fallback: `--background`, `--foreground`, `--card`, `--card-foreground`, `--primary`, `--primary-foreground`, `--muted-foreground`, `--accent`, `--accent-foreground`, `--border`, `--ring`, `--radius`, `--dur-micro`, `--dur-section`, `--ease-out`, `--font-display`, `--font-sans`. Do not read `--muted`: design packs use that name for a text colour. The moment's own knobs are custom properties with a short prefix (`--mq-size`).
9. No network requests and no libraries. A WebGL moment falls back to CSS when it cannot get a context or loses it.
10. It works inside a design pack: it needs no class from `system.css`, and it looks right when the tokens above come from `packs/<id>/pack.css`.

## The catalog entry

Do not edit `kit/moments/index.json` when a workflow runs you; return the entry instead. Its shape:

```json
{ "name": "kebab-case", "kind": "type|scroll|image|canvas|webgl|cursor|transition|data|control",
  "needs": ["none"], "fits": ["product", "studio", "shop", "editorial", "place", "launch"],
  "intensity": 1, "bytes": 0, "summary": "One sentence: what a visitor sees.",
  "packs": ["ids of the design packs whose character it suits"] }
```

`needs` is `none`, `photos` or `sequence`. `intensity` is 1 quiet, 2 expressive, 3 immersive. `bytes` is `moment.js` plus `moment.css`. `data` is for effects built from real figures (a counter, a chart, a timeline); `control` is for something the visitor operates (a before-and-after slider, a switch between views).

## Check your work

```bash
KIT_ONLY=<name> node --test tests/kit.test.mjs
```

Then look at it. Serve the kit (`python3 -m http.server <port> -d kit`), open `moments/<name>/demo.html` with Playwright at 1440 and at 375 wide, take screenshots while it runs and open them. Do the same with reduced motion emulated. A moment that passes the tests and looks wrong is not finished.
