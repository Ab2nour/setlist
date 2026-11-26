# Live backend: Google Sheet + Apps Script

GitHub Pages serves files and nothing else, so votes, suggestions and the
song being played need somewhere to be written. This is that somewhere: a
Google Sheet, with a small Apps Script web app in front of it that the site
calls. The Sheet itself stays private; only the script can touch it.

Until it exists the site runs a demo of it inside the browser (see the main
README), with the same rules: `src/lib/live/state.ts` for the demo,
`Code.gs` here for the real thing.

## Setting it up (about five minutes, once)

Use the Google account the Sheet should belong to.

1. Create a Google Sheet, for example _Setlist — live_.
2. **Extensions → Apps Script.** Replace the content of `Code.gs` with
   [`Code.gs`](Code.gs) from this folder. In **Project settings**, tick
   _Show "appsscript.json"_ and replace it with
   [`appsscript.json`](appsscript.json).
3. **Project settings → Script properties → Add**: `PIN`, and the code you
   will type on `/scene`. It never appears in this repository.
4. Back in the editor, pick `setup` in the function list and **Run**. Google
   asks for permission to edit the Sheet: accept. The four tabs appear.
5. **Deploy → New deployment → Web app.** Execute as: _Me_. Who has access:
   _Anyone_. **Deploy**, and copy the URL ending in `/exec`.
6. Paste it in `src/config.ts` (`live.endpoint`), push: the live parts of the
   site switch on, and `/scene` asks for the PIN.

After changing `Code.gs`: **Deploy → Manage deployments → Edit → New
version**. The URL stays the same.

## What it answers

| Request                                                                              | Who         | Answer                              |
| ------------------------------------------------------------------------------------ | ----------- | ----------------------------------- |
| `GET ?action=state`                                                                  | every phone | session, now playing, votes, played |
| `POST {action: "vote", songId, voter, on}`                                           | every phone | the new state                       |
| `POST {action: "suggest", text, voter}`                                              | every phone | ok                                  |
| `POST {action: "adminView" \| "play" \| "finish" \| "stop" \| "newSession", pin, …}` | `/scene`    | the state plus suggestions          |

POST bodies are sent as `text/plain`, so browsers send them without a CORS
preflight, which Apps Script cannot answer.

## Load

Phones poll every 10 s, and only while the page is on screen. The state is
cached 4 s by the script, so fifty open phones read the Sheet about once
every 4 s, not five times a second. Writes take a lock, so two votes at the
same instant do not trample each other. Expect 1–2 s per request: Apps Script
is not fast, and for a song request it does not need to be.

## What stays where

- **Votes** are kept for every gig; _Nouvelle soirée_ on `/scene` starts a
  new session, it does not erase anything.
- **Voter ids** are random per phone, not names: the Sheet never learns who
  voted.
- One vote per song per phone is enforced, but someone clearing their
  browser can vote again. For a bar, that is fine.
