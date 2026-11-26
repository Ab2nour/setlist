# Setlist

The songs I can play tonight, on one phone-sized page. People at a gig — a
bar, a party, the street — scan a QR code, browse the repertoire, and come and
ask for a song between two others.

It is a static site: GitHub Pages serves it, and the whole repertoire is one
file, `data/songs.json`, rebuilt from the Obsidian database the songs already
live in, with covers from Deezer. The live part — votes, suggestions, the song
being played — goes through a Google Sheet (see [`apps-script/`](apps-script/)).

## What the audience gets

- **A music app's look**: a cover on every line, a strip of artist portraits
  that narrows the list to one of them, a song sheet on a wash of its cover's
  colours.
- **Search** that forgives: no accents, no case, every word anywhere —
  `brassens copains` and `anime japonais` both work.
- **Genre and language chips**, scrolled sideways with a thumb, and a
  title/artist toggle that files the list under letter headings.
- **A song sheet**, and on it _Me la montrer en grand_: the title fills the
  screen, to be held up to the musician when the bar is too loud to talk.
- **Au hasard**, for the people who cannot choose.
- **Live**, once the Sheet is plugged in: a ♥ on each song to ask for it,
  _Les plus demandées_ at the top, the song being played in a mini player
  along the bottom, and a box for a song that is not in the list.
- **En cours d'apprentissage**: songs on their way, shown apart — asking for
  them is encouragement.
- The phone's theme decides: a dark stage at night, warm paper in daylight,
  where a dark screen cannot be read.

And for the musician:

- `/scene`, behind a PIN: what is playing (_Terminé_, _Annuler_), the requests
  by votes with a ▶ each, the suggestions, any other song to start, and
  _Nouvelle soirée_ to reset the counters. Not linked from the public page.
- `/qr`: the code held up on the phone, or printed as an A4 poster for the
  guitar case (`/qr.svg` for stickers and flyers).

## Running it

Node 22 or newer.

```bash
npm install
npm run dev        # http://localhost:3000
npm run verify     # lint, types, tests, static build into out/
```

### The live demo

Until the Google Sheet exists, the live part runs on a stand-in kept in the
browser's storage, with the same rules (`src/lib/live/state.ts`) and a
network-like delay. It switches on by itself on `localhost` and the local
network, or anywhere with `?demo` in the address (`?demo=0` turns it off); a
dashed _Démo_ banner says so. On the published site without a Sheet, nothing
live is shown: strangers never see fake votes.

To play both sides, open the repertoire in one tab and `/scene` in another
(PIN `1234`): tabs of the same browser share the stand-in. _Simuler le
public_ on `/scene` makes an imaginary room vote and suggest.

## Updating the repertoire

The songs come from the Obsidian folder that holds `_database.md` (the
_Database Folder_ plugin). Point the import at it:

```bash
npm run import:obsidian -- "<vault>/musique 🎵/guitare-chant 🎤🎸/playlists" --dry-run
npm run import:obsidian -- "<vault>/musique 🎵/guitare-chant 🎤🎸/playlists"
```

It reads the frontmatter of each note — `Auteur`, `Type`, `langue`, `pays`,
`partie_instrumentale`, `Apprentissage` — and takes the title from the file
name. **The body of a note is never read**: lyrics, chords and private notes
stay in the vault. Keys match whatever their case or accents, a tag field can
be a list or a single value, and `[[wikilinks]]` are unwrapped.

The dry run prints how many songs sit at each `Apprentissage` level and any
`Type` value without a display label (add it to `GENRE_LABELS` in
`src/lib/songs.ts`, or it shows capitalised as stored).

`data/sample-vault/` is a small fake vault in the same format: it is the
fixture for the import and the source of the sample `data/songs.json`.

### Covers and portraits

```bash
npm run artwork               # songs never searched yet
npm run artwork -- --refresh  # all of them again
```

Each song is looked up on Deezer's public API (no account, no key), and
`data/artwork.json` keeps the image ids: an album cover per song, a portrait
per artist, taken only from a track that really is theirs. Karaoke and tribute
versions lose to the original; nothing is better than a stranger's cover.

Only the id is stored. Deezer's CDN resizes on request, so each image is asked
for at the size it is drawn, for the screen's density: a 48 px line costs
about 5 KB on a phone, not the 1000 px original. Lines load as they scroll
into view.

A wrong match is fixed by hand in `data/artwork.json`: `{ "trackId": 3135556 }`
(the number in `deezer.com/track/3135556`) and run again, or `{ "none": true }`
for no image. Either way, `"pinned": true` keeps it from future searches.

### Who sees what

`Apprentissage` decides, in `src/config.ts`:

| Level            | Shown as                              |
| ---------------- | ------------------------------------- |
| `soirée`         | the repertoire                        |
| `presque-entier` | the repertoire                        |
| `début`          | _En cours d'apprentissage_            |
| `todo`           | nothing — the wish list stays private |
| empty            | the repertoire                        |

Songs that are not shown are not in the published pages at all: the page is
rendered at build time, and only the two shown lists reach the browser.

## The rest of the page

`src/config.ts` holds the name, tagline, intro, the levels above, the live
backend's URL and polling interval, and the social links (Instagram, YouTube,
TikTok, Spotify, Facebook, SoundCloud, Bandcamp, or any `link`). An empty list
hides the section.

## Publishing

`.github/workflows/pages.yml` runs lint, types and tests on every pull
request, and on `main` builds and publishes to GitHub Pages. Once, in the
repository settings: **Pages → Source → GitHub Actions**.

The workflow passes the site's `/<repo>` prefix and its public URL to the
build, so links and the QR code are right without configuration. For a custom
domain, set `NEXT_PUBLIC_SITE_URL` in the workflow.

Next.js runs here as a static exporter: every page is rendered to HTML at
build time, and what moves afterwards — filters, votes, the mini player — is
browser code talking to the Apps Script. What a static export cannot do
(server actions, API routes, middleware, on-demand rendering) is not used.
