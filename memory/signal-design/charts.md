# Signal charts: which one, when

Examples to look at, with their code: numbers 1–9 in `chart-options.html`, letters A–C in `chart-speaking.html`. Charts A, B and C are also in the test page, `signal/test.html`.

Start from what the story says, not from the data. Finish this sentence first: "The reader should see that ...". That sentence, kept short, becomes the title under the chart. If you can't finish it, the story doesn't need a chart.

| The story says | Use | What the reader can do |
|---|---|---|
| This lasts far longer, or ends far sooner, than that | **A** Bars through time | Drag through the years |
| Several deals or plans, each with its own detail | **1** Fine lines | Tap a line to read about it |
| How long each thing lasts is the whole point | **2** Figures first | Nothing |
| What is still running in a given year | **3** Year slider | Drag the year |
| A price or index crossed a line that matters | **B** Shaded gap | Drag or tap to measure the gap |
| What happened on each day | **4** Fine line with days | Tap a day |
| One change sums up the week | **5** Big figure, small line | Nothing |
| Only the distance from a target matters | **6** Above or below | Nothing |
| A rule, tax or price changes from one level to another | **C** Before and after | Switch between the two |
| The same, but a quiet supporting detail | **7** Open dot to solid dot | Nothing |
| The two numbers are striking by themselves | **8** Numbers as the chart | Nothing |
| A change the reader would feel in their own pocket | **9** Worked example | Choose an item |

## Rules for every chart

- The title always goes under the chart, centred, small (15px Newsreader italic, grey): one short line that says the point. Nothing above the chart, and no second caption or source on it. Use `<figcaption class="cap">` as the last thing in the `<figure>`.
- One burgundy mark, on the thing the title is about. Everything else is ink or grey.
- Every figure the story depends on shows without tapping. Interaction only adds.
- Add interaction only when there is something to explore: time gets a slider, a gap gets a measure, a before-and-after gets a switch. Otherwise the chart stays still.
- Each chart plays once as it scrolls into view. It doesn't move at all for readers who ask their device for less motion.
- Plot only reported figures. A worked example (9) must say it is one.
- "Up to", ranges and "expected" stay on the chart if they are in the story. A bar with no end date fades out.
- At most one chart per story, three per edition, and no two of the same kind in one edition.

## Building one

- Copy the chart's `<figure>` from the test page (A, B, C) or its example file (1–9), then change the words and figures. In the test page, `data-k` picks the behaviour: `tl` for years, `fall` for the gap below a line, `tax` for before and after.
- The chart script holds some of the story's numbers and sentences too (the year sentences in A, the gaps and positions in B). Change those with the figure, or the chart will show the wrong story.
- Write the final state into the HTML, so the chart is complete without the script.
- Give the `<figure>` an `aria-label` that states every figure in words.
- In the story's HTML the chart comes before the text, so the text can run beside it on desktop. On a phone it appears after the text.
- Check at 375px and 1,280px wide: no label touching a line or dot, nothing wider than the screen.
- `memory/README.md` asks for a fresh chart form each edition. Pick a different row of the table, not a new style.
