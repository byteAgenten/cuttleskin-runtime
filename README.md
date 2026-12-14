<img src="https://cuttleskin.com/favicon.svg" alt="cuttleskin" width="72" align="right">

# cuttleskin runtime

JavaScript library that shows a **cuttleskin graphic** – an animated, data-driven SVG such as a
gauge, a clock, a status display or a map – in a web page and drives it with your data. You set
the values of the variables; the runtime rotates, moves, scales, colors, fades and relabels the
elements of the SVG, with smooth transitions where the graphic defines them.

About 80 KB (26 KB compressed), no dependencies. Create, edit and export the graphics at
[cuttleskin.com](https://cuttleskin.com).

## Files

| File                     | Use                                                       |
| ------------------------ | --------------------------------------------------------- |
| `dist/cuttleskin.min.js` | classic `<script>` tag; defines the global `cuttleskin`   |
| `dist/cuttleskin.mjs`    | ES module for bundlers and `<script type="module">`       |
| `dist/cuttleskin.d.ts`   | TypeScript declarations                                   |
| `example/`               | a speedometer whose needle follows a slider               |
| `src/`, `config/`        | the source of the runtime and of the configuration format |

Download them from the [latest release](https://github.com/byteAgenten/cuttleskin-runtime/releases/latest)
and host them yourself.

## Quick start

```html
<div id="gauge" style="width: 400px; aspect-ratio: 1"></div>

<script src="cuttleskin.min.js"></script>
<script>
  const container = document.getElementById('gauge');
  const graphic = cuttleskin.create(container);
  graphic.setAssetRoot('assets/'); // images of the export, if any

  graphic.loadUrl('speedometer.svg', 'speedometer.config.json').then(() => {
    graphic.view.zoomToFit();
    new ResizeObserver(() => graphic.view.zoomToFit()).observe(container);
  });

  graphic.setValue('speed', 120);
</script>
```

As an ES module:

```js
import { create } from './cuttleskin.mjs';

const graphic = create(document.getElementById('gauge'));
await graphic.loadUrl('gauge.svg', 'gauge.config.json');
graphic.view.zoomToFit();
```

Serve the page through a web server; pages opened from disk cannot fetch the files. To try the
example: `npx serve .` in this folder, then open `/example/`.

## Charts

A chart is drawn completely in the SVG; its configuration only assigns roles (plot area, line,
area, point, tick templates). The runtime redraws line, area and axes for your data without
changing their look. Send the complete data each time:

```js
// Time series (variable type `series`): t as ISO 8601 or milliseconds, null is a gap
graphic.setValue('temperature', {
  from: '2026-12-14T00:00:00Z', // optional range of the time axis
  to: '2026-12-15T00:00:00Z',
  points: [
    { t: '2026-12-14T00:00:00Z', v: 15.2 },
    { t: '2026-12-14T01:00:00Z', v: 14.8 },
  ],
});

// x/y curve (variable type `xy`), e.g. power over engine speed
graphic.setValue('power', [
  { x: 1000, v: 22 },
  { x: 3500, v: 98 },
]);

// Time zone of all time axes on the page set to `auto` (default: the device's)
cuttleskin.setTimeZone('Europe/Berlin');
```

## Documentation

The full guide – loading, values, zoom and panning, images, events, errors, security and the API
reference – is at [cuttleskin.com/docs/runtime](https://cuttleskin.com/docs/runtime).

## Security

The runtime sanitizes every SVG before it inserts it into your page (`src/document/sanitize.ts`):

- `<script>`, `<foreignObject>` and elements outside the SVG namespace (HTML, MathML, editor
  metadata) are removed.
- Event handler attributes (`onload`, `onclick`, …) are removed.
- Links and image references keep only relative URLs, `http(s):`, `blob:` and image data URLs;
  `javascript:` and other schemes are dropped. The same check applies to image URLs that
  variables set at runtime.
- SMIL animations that would set an event handler or a link are removed.

Styles (`<style>`, `style`) are kept; they can change the look of the graphic but run no script.

## Build from source

```sh
npm install
npm run build   # → dist/
```

`src/` holds the runtime, `config/` the configuration format it reads. Both are built into the
files in `dist/` without obfuscation; `cuttleskin.mjs` is not minified.

## Licence

[MIT](LICENSE) © byteAgenten GmbH
