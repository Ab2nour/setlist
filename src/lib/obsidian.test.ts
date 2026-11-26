import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  noteToSong,
  readFrontmatter,
  stripWikilink,
  toList,
  unknownLevel,
} from "./obsidian";

const NOTE = `---
Auteur: "[[Noir Désir]]"
Type:
  - rock
  - france
langue:
  - français
pays:
partie_instrumentale:
  - intro
Apprentissage: soirée
---

# Le vent nous portera

Am  G  F — chords that must stay private
`;

describe("noteToSong", () => {
  it("reads the database fields and the title from the file name", () => {
    assert.deepEqual(noteToSong("Le vent nous portera.md", NOTE), {
      id: "le-vent-nous-portera-noir-desir",
      title: "Le vent nous portera",
      artist: "Noir Désir",
      genres: ["rock", "france"],
      languages: ["français"],
      countries: [],
      instrumental: ["intro"],
      level: "soirée",
    });
  });

  it("never copies the body of the note", () => {
    const song = noteToSong("x.md", NOTE);
    assert.ok(!JSON.stringify(song).includes("private"));
  });

  it("matches keys regardless of case and accents", () => {
    const song = noteToSong(
      "x.md",
      "---\nauteur: Renaud\nTYPE: rock\nLangue: français\napprentissage: début\n---\n",
    );
    assert.equal(song.artist, "Renaud");
    assert.deepEqual(song.genres, ["rock"]);
    assert.deepEqual(song.languages, ["français"]);
    assert.equal(song.level, "début");
  });

  it("survives a note without frontmatter", () => {
    const song = noteToSong("Bella ciao.md", "# Bella ciao\n");
    assert.equal(song.title, "Bella ciao");
    assert.equal(song.artist, null);
    assert.equal(song.level, null);
    assert.equal(song.id, "bella-ciao");
  });
});

describe("toList", () => {
  it("accepts a YAML list, a single value or a comma-separated string", () => {
    assert.deepEqual(toList(["rock", "rock", " france "]), ["rock", "france"]);
    assert.deepEqual(toList("rock, france"), ["rock", "france"]);
    assert.deepEqual(toList(null), []);
    assert.deepEqual(toList(42), ["42"]);
  });
});

describe("stripWikilink", () => {
  it("keeps the alias when there is one", () => {
    assert.equal(stripWikilink("[[Georges Brassens|Brassens]]"), "Brassens");
    assert.equal(stripWikilink("[[Renaud]]"), "Renaud");
    assert.equal(stripWikilink("Oasis"), "Oasis");
  });
});

describe("unknownLevel", () => {
  it("reports a value the site does not know", () => {
    assert.equal(unknownLevel("---\nApprentissage: fini\n---\n"), "fini");
    assert.equal(unknownLevel("---\nApprentissage: soirée\n---\n"), null);
    assert.equal(unknownLevel("---\nApprentissage:\n---\n"), null);
  });
});

describe("readFrontmatter", () => {
  it("ignores a document that does not start with one", () => {
    assert.deepEqual(readFrontmatter("text\n---\na: 1\n---\n"), {});
  });
});
