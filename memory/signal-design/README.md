# Signal design guide

**Status: the house style.** Every Signal edition from 21 December 2026 uses
it. Older editions keep the design they were published in; never change them.

Start every edition from `template.html` in this folder: copy it, keep its
style block, masthead, class names, save buttons and scripts exactly as they
are, and change only the words, figures, ids, links and charts. Before
publishing, run `python3 tools/signal_check.py <edition.html>` and fix
everything it lists. A finished example is `signal/2026-12-21.html`; the
fullest one, with interactive charts A, B and C, is `signal/test.html`.
Don't invent new classes. Where this guide and the template disagree, follow
the template and say so in the run's report.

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
- Six market figures under the masthead: S&P 500, Nasdaq, Dow, 10-year
  Treasury, Brent, Bitcoin. On a phone the row slides sideways and its edges
  fade while there is more to see. No red or green.

## Stories

- A story starts with its headline. No topic tag or label above it.
- Left-aligned text with normal word spacing. Never justified.
- Section titles are small, grey Newsreader with no line above them. The space
  around them does the separating: about 88px before and 40px after on
  desktop, 68px and 32px on a phone.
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

## Sharing a story

- Every Signal page gets a "next edition in your inbox" card after 90
  seconds of reading. `build.py` adds `assets/signal/subscribe.js` to the head
  of every edition and story page, and it posts to the site's own
  `/api/subscribe` with Signal ticked. Don't add a sign-up box of your own.
  To see it on any page, add `?subscribe=now` to the address.

- Page titles use a plain hyphen, never an em dash: `Signal - 21 December`.
  Story pages become `<headline> - Signal`, which is what LinkedIn and
  iMessage show under the picture.
- Every story has a save button at its bottom right: `a.save` inside
  `div.foot`, next to the sources. It copies the link to that story's page.
- The button links to `/signal/<edition date>/<story id>`. That page is made
  for you: `build.py` writes one page per story from the edition, with its own
  `og:title`, `og:description`, `og:url` and `og:image`. LinkedIn never sees
  the part of a link after `#`, so a link into the edition can't carry its own
  thumbnail. Don't write story pages yourself and don't commit them.
- Give one to three stories a picture: the lead and the stories most likely to
  be shared. The rest use Signal's own card, which is fine. Make them with
  `tools/thumbs.py` (`find`, then `make`): it crops to 1200 x 627, puts SIGNAL
  in white at the bottom left and writes the credit file. If Wikimedia is busy
  or nothing fits, skip pictures for that edition rather than force one. LinkedIn shows them small, next to
  the headline, so never repeat the headline in the picture.
- Use a real photo by default, tightly cropped: a place or an object, rarely a
  person. Draw our own graphic only when the story has one clear object, such
  as a price tag or a ticker board. Nothing flashy, and no cream paper with
  serif type and a red accent.
- Photos: only CC0, public domain or CC BY (Wikimedia Commons is a good
  source). Never another news outlet's photo. Under the photo say what it
  shows, then the photographer, the licence and "cropped". If it isn't the
  event itself, the caption must not suggest that it is.
- Company logos usually need the company's permission. Prefer the name in
  plain letters.
