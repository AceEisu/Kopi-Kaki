# Kopi Kaki

AI that turns a long scroll into a reason to go out.

Kopi Kaki helps seniors who spend long, unstructured afternoons on their phones. It listens to a request, learns interests from what they watch, and suggests a real activity nearby at a time that suits them. Family gets a conversation starter, never a screen-time report.

## Run the prototype

Open `index.html` in Chrome or Edge. No install or server needed. Voice input works in Chrome and Edge; typing works everywhere.

## Deploy (GitHub Pages)

1. In this repo, go to Settings → Pages.
2. Under Source, choose "Deploy from a branch", branch `main`, folder `/ (root)`.
3. The site appears at `https://aceeisu.github.io/Kopi-Kaki/` within a few minutes.

## What is real and what is simulated

| Part | Status in this prototype |
|---|---|
| Voice input and spoken replies | Real, via the browser Web Speech API |
| Interest tags from video titles | Simulated with keyword matching. The planned version uses an LLM that returns JSON tags. |
| Activity matching | Simulated with tag overlap over sample activities. The planned version adds embedding similarity, distance, time, and mobility filters. |
| Activities | Placeholder sample data, not real listings |
| Family conversation starter | Template text. The planned version uses an LLM with a hard rule: no screen-time numbers. |

## Design rules

- Never shows or sends screen-time figures to family.
- Never pretends to be a friend or companion.
- Family messages require the senior's consent, and she can switch them off.
- Stores interest tags, not watch history.

## Team

Jerlyn, Alexandra, Sher Yun. Team name: idk.

## Known risks

- No public activity feed yet. Activities are entered manually for now.
- Real screen-time access needs Android usage permissions, which are out of scope for this prototype.
- LLM cost per user is not yet measured.
