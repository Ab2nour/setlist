import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { lyricsSearchUrl, parseLyrics } from "./lyrics";

describe("parseLyrics", () => {
  it("splits stanzas on blank lines and reads bracketed labels", () => {
    assert.deepEqual(
      parseLyrics("[Couplet]\r\nun\ndeux\n\n\n[Refrain]\ntrois\n  \nquatre\n"),
      [
        { label: "Couplet", lines: ["un", "deux"] },
        { label: "Refrain", lines: ["trois"] },
        { label: null, lines: ["quatre"] },
      ],
    );
  });

  it("returns nothing for an empty file", () => {
    assert.deepEqual(parseLyrics("\n  \n"), []);
  });
});

describe("lyricsSearchUrl", () => {
  it("searches the artist and the title", () => {
    assert.equal(
      lyricsSearchUrl({ title: "Désolé", artist: "Sexion d'Assaut" }),
      "https://genius.com/search?q=Sexion%20d'Assaut%20D%C3%A9sol%C3%A9",
    );
  });
});
