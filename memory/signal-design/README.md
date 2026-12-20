# Signal design guide

**Status: on trial. Do not use this for a live edition yet.** Keep the current
template until `memory/README.md` tells you to follow this guide. Until then,
this folder is for reference only.

The working example of everything below is `signal/test.html` with
`assets/signal/test.css` (live at markfaizi.dev/signal/test). Copy its markup
and classes; don't invent new ones. Where this guide and the example disagree,
say so in the run's report.

- `charts.md`: which chart suits which story, and the rules for every chart
- `chart-speaking.html`: charts A, B and C, with their code
- `chart-options.html`: charts 1 to 9, with their code

## The feel

Easy to read, spacious, elegant, calm. Designed for a phone first. If an
element doesn't help the reader, leave it out.

## Page

- One column, up to 1,024px, every block on the same left and right edges.
  No side rail, no contents list, no section numbers.
- Masthead in one row: SIGNAL, the date in italic, the edition number on the
  right in burgundy. It shrinks to a slim bar on scroll.
- Fonts: TimeBurner for SIGNAL only, Newsreader for everything you read, IBM Plex Mono for sources and small figures. All come from
  https://markfaizi.dev/assets/fonts/fonts.css
- Burgundy is the only accent. It marks the edition number, links to earlier
  Signal stories, and the one thing a chart is about.
- Six market figures under the masthead on desktop: S&P 500, Nasdaq, Dow,
  10-year Treasury, Brent, Bitcoin. Hidden on phones. No red or green.

## Stories

- A story starts with its headline. No topic tag or label above it.
- Left-aligned text with normal word spacing. Never justified.
- Section titles are small, grey Newsreader with no line above them. The space
  around them does the separating: about 120px before and 40px after on
  desktop, 88px and 32px on a phone.
- Give every story a short id, such as `id="india-eu"`.

## Earlier editions

- Weave them into the writing. No "Follow-up" label, no "Since last time"
  section, no "as we reported", no edition numbers in the text.
- Open with a sentence on what happened last time. Three to six words naming
  that event carry the link. One such link per story at most, and the sentence
  must make sense without clicking.
- The link opens the exact sentence:
  `/signal/2026-12-14#s4:~:text=<the sentence, percent-encoded>`. Write each
  hyphen as `%2D`. The sentence must appear exactly once in that edition. If
  the edition has no section ids, use `#:~:text=...`.

## Sources

- List every source in `p.src`, strongest first: the original document if there
  is one, then a free report that covers the story's main fact. The page shows
  the first and puts the rest behind "Other sources".
