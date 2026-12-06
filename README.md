# GHOST — Don't Finish the Word

[![make.fun](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![Rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/luanqinglu-creator/make-fun-word-game/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![Reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/luanqinglu-creator/make-fun-word-game/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

make.fun bounty: **Build a Word Game People Want to Play**
[make.fun bounty page](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

- Reward: $100 USDC in escrow, 10 places paid
  (1st $30, 2nd $22, 3rd $15, 4th $11, 5th $7, 6th $5, 7th $4, 8th $3, 9th $2, 10th $1)
- Ends: Sat 6 Dec 2026, 20:00 UTC (Sun 7 Dec 2026, 04:00 CST)
- Judging: a house judge compares entries head to head on how fun and
  original the wordplay is; blind rounds, results after the deadline.

## The game

**GHOST** is a word game where finishing a word *loses*. Two players
share one growing fragment and take turns adding a single letter.
Complete a real word (4+ letters) and you lose the round. Think the
fragment can no longer become any word? Challenge it instead of
playing: right, and you win the round; wrong, and you lose it.

The twist: you are not building a word — you are building a
word-shaped hole, and trying to make the other player fall into it.
Every move is a bet on the dictionary. Steer the fragment toward
letters with no way out (`Q`, `X`, `Z` are traps), and bluff a dead
end when you dare — but a bluffed fragment can be challenged.

## Run it

```sh
open index.html        # or double-click it — no install, no server, no network
node main.ts           # terminal version — same game, same dictionary
node main.ts demo      # watch two Ghosts play a match by themselves
```

One self-contained file (`index.html`, 33 KB): the game, the styling
and a built-in dictionary of 1,778 common English words (4–9 letters).
Works offline in any modern browser. Keyboard works too: type a
letter to play it, press Enter to challenge.

`main.ts` is the same game for the terminal (Node 22, no dependencies,
no network, no file reads): play against Ghost, challenge with `!`,
or run `node main.ts demo` for an automatic match. It is the
entrypoint the make.fun grader runs (`node /bot/main.ts`).

Every run writes `dossier.json` into the output directory (the
`MAKEFUN_OUTPUT_DIR` environment variable, default `/output`): title,
rules, modes, why the game is fun and original, the dictionary, and a
fixed scripted sample match, so a judge can compare this entry with
others. The demo and the dossier are deterministic — two runs produce
byte-identical output.

## Rules

- Take turns adding **one letter** to the shared fragment.
- Whoever **completes a real word (4+ letters)** loses the round.
  `G H O` is safe; `G H O S T` is a word — whoever adds the `T` loses.
- **Challenge!** instead of playing when you think the fragment can
  no longer become any word. A correct challenge wins the round; a
  wrong one loses it.
- First to **5 rounds** wins the match.

## Modes

- **You vs Ghost (computer)** — three skill levels:
  - *Easy* plays a random safe letter.
  - *Normal* sets traps: it picks the letter that leaves you the
    fewest safe replies.
  - *Tricky* does the same, and from a loose position sometimes
    bluffs a dead-end fragment, hoping you won't challenge it.
  Ghost never plays a letter that completes a word while a safe
  letter exists, and it challenges your dead ends on the spot.
- **2 players, same keyboard** — pass-and-play with the same rules.

## Verification (local, 2026-12-06)

Engine and UI flow tested with Node.js v24 (no browser needed for the
logic; the page itself is static HTML with no external references):

- 16 engine checks passed (`/tmp/ghost-test.js`, kept out of the repo):
  dictionary hygiene (1,778 unique words, 4–9 letters, every letter
  a–z covered), word/prefix/challenge predicates, safe-letter rules,
  AI never completing a word while a safe move exists, trap positions,
  and full simulated matches that always terminate with a winner.
- Difficulty ordering measured over 60 simulated matches each:
  vs a perfect challenger Ghost won 25 (Easy) / 33 (Normal) / 34 (Tricky);
  vs a challenger who spots half the bluffs, 57 / 57 / 58.
- UI flow test (DOM shim): start, play, challenge, round/match
  progression, and 2-player turn alternation all behave as designed.
- `index.html`: well-formed markup, valid JavaScript (`node --check`),
  zero external URLs — fully self-contained and offline.

## Status: NOT submitted yet

This entry has **not** been registered or submitted to make.fun, and no
money has been spent. The public GitHub repository is ready
([luanqinglu-creator/make-fun-word-game](https://github.com/luanqinglu-creator/make-fun-word-game))
with `index.html` and the terminal entrypoint `main.ts` at its root.
Before submitting, the owner still needs to:

1. Upload the AI coding-agent session transcripts with the submission
   (the bounty requires the transcript bundle, built from the real
   session records with the make.fun kit).
2. Confirm the entry in make.fun before the deadline; the last submission
   before the deadline is the final entry. Confirming needs the owner's
   own wallet signature in their own browser.

The owner's Solana payout address is on record with the owner and is
**not** embedded in this repository or in `index.html`.
