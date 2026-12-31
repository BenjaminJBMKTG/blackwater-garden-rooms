# Design

Evening light over Essex: every page opens in deep teal dusk with a warm glow at the top right, and the thing people came for lies on one white sheet that overlaps the light. Calm, exact, and the figures lead.

## Values
All of them are named at the top of `styles.css`.
- Ground `--ground`, white sheets `--sheet`, dusk `--night` with `assets/evening.webp` over it.
- Ink `--ink`, quieter words `--ink-2`, placeholders `--ink-3`, hairlines `--line`.
- Teal `--teal` is for what is chosen, focus and ranges. Gold `--hot` is only for an action lying on the evening light. Red `--wrong` is only for faults.
- Type: Albert Sans, kept in `assets/fonts`. Headline 48 to 52 (33 on a phone) at 550, headings 36 / 30 at 500, words 17 to 17.5, small 14.5. Figures are tabular.
- Corners: sheets 32 (26 on a phone), pictures 22, fields 14, buttons and choices fully round. Page 1200 wide, 44 at the sides, 20 on a phone.

## How things are made
- Header: a dark glass bar floating over the light. The page you are on has a gold line under its name.
- Page opening: `.page-hero`, then `.over` holding one `.sheet`. The sheet has what this page is for: a table, a plan, a form, a photograph with local notes.
- Ranges: `<td class="bar" aria-hidden="true"><i style="--a:3.5;--b:20;--c:11.75"></i></td>` in thousands of pounds, scale 0 to 100. The figures always stand beside it as text. Shares of a payment use `class="share"` with `--a` and `--b` in per cent, scale 0 to 50.
- The plot model is drawn by `plan-model.js` to a scale of 20m by 30m. It mirrors the checker's position, boundary and roof answers. It never decides: `pd-checker.js` does.
- Tables become blocks on a phone; every `td` needs its `data-label`.
- Buttons: `.btn` is ink on white ground and turns gold on the evening light. One gold action per view.
- Faults: a red ring and one sentence under the field, plus the list at the top of the form.

## A new screen
1. Ask who comes and what they need first. That goes on the sheet.
2. Give the sheet a layout that fits its content (see `.p-foundations`, `.p-versus`, `.p-how`), not a copy of another page.
3. The rest is `.article-layout` with `.prose`, lines of about 38em at most. Give `<body>` a `p-` class only if the page needs rules of its own.
4. Look at it at 320, 390, 768, 1024 and 1440.

## Never here
Icons in tinted squares, rows of equal cards, gradients on text, a second typeface, gold on white, a figure without its source, stock people, photographs of rooms this site did not build.

## Logo and files to share
- The mark is a small garden room with a lit window. `assets/logo-lockup-light.svg` is for white ground, `assets/logo-lockup-dark.svg` for dark. The lettering is drawn as outlines, so neither needs the font. `favicon.svg` is the same mark.
- `assets/og-image.jpg` (1200 by 630) shows the plot model on the evening light.
- `assets/garden-room-builder-checklist.pdf` repeats the words of the checklist page. Change one and the other has to follow.
