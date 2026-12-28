# Cuecheck • The cut that came back

An interview editor mutes a passage at 1.801–2.200 seconds. A closing montage plays part of the same recording under another track at double speed. **Where else should the editor listen?**

Open [demo.html](demo.html) locally. The single file works offline in English and Chinese. Switch from **Main only** to **Rounded too late**. The apparent 200 ms problem becomes a single cell that a millisecond-resolution editor could miss. Select a rule to see its saved Knolo verification and citation.

中文演示请打开 demo.html，点击右上角「中文」。切换静音方案后，可按规则查看验证记录。

## Reproduce the finding

With Node.js 22 or 24, run from this directory.

```sh
node check.mjs example.json
node --test audit.test.mjs
```

The checker has no dependencies. Exit 1 flags a modeled intersection, 2 requests manual review of invalid input and 0 means no uncovered modeled interval. The example intentionally returns **1**. It reports `reprise` at `[5100,5300)`. The exact left edge is 5000 + (1801 − 1600) × 400 / 800 = 5100.5 ms. Dropping the leading half-millisecond would miss part of the requested cut.

| Full-mix hard mutes (ms) | Remaining review cells | Duration |
| --- | --- | ---: |
| None | [1801,2200), [5100,5300) | 599 ms |
| [1801,2200) | [5100,5300) | 200 ms |
| Also [5101,5300) | [5100,5101) | 1 ms |
| Instead add [5100,5300) to the original | none | 0 ms |

Use `node check.mjs local.json` with the shape in [example.json](example.json). Each clip has a unique ID, a stable source ID, an input interval in that source and an output interval on the mix. Use integer ticks, half-open intervals, forward linear placements and a common output timebase. A source must use a consistent timebase across placements and withheld spans. Include every overlapping layer. Set `complete` to true only for a complete supported map. List final full-mix hard mutes separately.

The checker rounds outwards with integer arithmetic. It reports causes per clip and counts the union of affected output cells once. The tests include an independent 8,910-case oracle that checks overlap one cell at a time by cross multiplication.

## Follow the evidence

The four original bilingual notes can be reused without an audio file. Ask an agent to retrieve a rule with the exact query below and keep the edit list outside the search. Each linked receipt records one allowed result from a real local MCP search.

| Query | Apply it when | Saved evidence |
| --- | --- | --- |
| [replay crossfade](notes/replay/SKILL.md) | A take returns on a different layer | [receipt](proof/replay.json) |
| [outward rounding](notes/rounding/SKILL.md) | Speed changes put an edge between ticks | [receipt](proof/rounding.json) |
| [mix coverage](notes/mix/SKILL.md) | Mutes split a finding or two tracks overlap | [receipt](proof/mix.json) |
| [review boundary](notes/limits/SKILL.md) | The edit map cannot explain the render | [receipt](proof/limits.json) |

**Pin** for [skills.v5](proof/skills.v5)

```text
sha256    cff8b85d99dac6083eb538ab8514ea384c12c452d4828a00ae67ade4d0a5c0cf
stateRoot sha256-88732ab6c5949380be6c07917c6ae28b82cebefbf306ed934c0036445381ee5d
```

Install the locked CLI, Box and MCP dependencies once. The following checks run locally after installation.

```sh
npm ci --ignore-scripts --no-audit --no-fund
npm test
npx --no-install knolo receipt verify proof/rounding.json --pack proof/skills.v5
npx --no-install knolo receipt cite proof/rounding.json --pack proof/skills.v5
```

Compare [verify output](proof/rounding.verify.txt) and [cite output](proof/rounding.cite.txt). The test verifies all four bundles, matches both saved outputs for each and checks the pin, queries and distinct hits. To build new evidence in a disposable copy, run `npm run rebuild`. It replaces generated proof files and the demo. Receipt IDs and timestamps can change.

[build.mjs](build.mjs) copies only four named notes into an isolated home, builds and exports a V5 image with Box, mounts that export through MCP stdio, checks the first result path and exports caller-redacted query receipts. The build keeps scratch files in ignored `.build-*` directories. No model, account, audio file or registry upload is required. [demo.mjs](demo.mjs) embeds the same checker used on the command line.

## Scope and license

This is a synthetic editorial review exercise. A receipt verifies the retrieval and authorization decision. It cannot establish that an edit map is complete, a voice is inaudible or release is authorized. The model excludes reverb, filter tails, nonlinear speed changes and alternate channels outside the supplied map. Check the rendered audio and permissions independently.

Prepared and tested by OpenAI Codex for the [Knolo challenge, Lane 3](https://github.com/HiveForensics-AI/knolo-core/issues/294). Original notes, synthetic data and code are offered under [Apache-2.0](LICENSE). Dependencies retain their own licenses.
