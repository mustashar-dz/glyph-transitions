# glyph-transitions

[![test](https://github.com/mustashar-dz/glyph-transitions/actions/workflows/test.yml/badge.svg)](https://github.com/mustashar-dz/glyph-transitions/actions/workflows/test.yml)

Page and scene transitions made of characters. They arrive in order, cover the page, and leave in the same order.

![Three scenes, each covered by characters and then revealed](preview.gif)

**[Try the demo](https://mustashar-dz.github.io/glyph-transitions/)**

- One file, no dependency
- Seven orders, two of them from right to left
- Latin, Arabic, digits, code, or your own characters
- Every frame depends only on time, so it also works in a video renderer
- People who asked for less motion get the change with no animation

## Use

```html
<script type="module">
  import { play } from 'https://cdn.jsdelivr.net/gh/mustashar-dz/glyph-transitions@main/glyph-transitions.js';

  button.addEventListener('click', () =>
    play({
      order: 'diagonal',
      background: '#14213d',
      color: '#f4f1ea',
      onCovered: () => showNextPage(),
    })
  );
</script>
```

`onCovered` runs while the page is fully covered. If it returns a promise, the cover stays until it settles.

| Option | Default | |
|---|---|---|
| `order` | `'lines'` | `lines`, `lines-rtl`, `columns`, `columns-rtl`, `rise`, `diagonal`, `shutter`, or a function |
| `glyphs` | `GLYPHS.code` | Any string. `GLYPHS` has `code`, `digits`, `latin` and `arabic` |
| `duration` | `1400` | Milliseconds |
| `cell` | `22` | Size of a character cell, in pixels |
| `background`, `color` | navy, cream | The cover and its characters |
| `spread` | `0.25` | Width of the moving edge |
| `container` | the window | A positioned element to cover instead |

Your own order is a function that returns when each cell arrives, from 0 to 1:

```js
play({ order: (x, y, cols, rows) => 1 - y / rows });
```

## In a video or on your own canvas

```js
import { drawFrame } from './glyph-transitions.js';

drawFrame(ctx, 1920, 1080, t, { order: 'columns', cell: 40 }); // t from 0 to 1, page change at 0.5
```

The same `t` always draws the same picture.

<div dir="rtl">

## بالعربية

انتقالات بين الصفحات والمشاهد مصنوعة من الحروف. تصل الحروف بترتيب واضح، تغطي الصفحة، ثم تغادر بالترتيب نفسه. تدعم الحروف العربية والحركة من اليمين إلى اليسار، ولا تحتاج إلى أي مكتبة.

</div>

## License

MIT. Made by [Mustashar](https://mustashar.org), Algiers.
