# GB Verify
**Whisky evidence review by Grand Bourse**

Two reusable AI skills help a reviewer answer a practical question before grading a bottle. Which claims do the records and photos support, and what still needs checking?

[Open interactive demo](https://vailliu5.github.io/gb-verify/) · [Provenance skill](skills/gb-provenance/SKILL.md) · [Vision skill](skills/gb-vision/SKILL.md)

## Try it in one minute

Open `index.html` locally in any modern browser. No installation, account or API key required.

- **Provenance** — A single cask contains 110 litres of pure alcohol. At 360 bottles the records imply 115.92. Change the count to 330, then remove the warehouse confirmation. The arithmetic now works but evidence is missing.
- **Vision** — Review a simulated inspection, flag label damage and request a missing capsule view. Resolve one issue and check that the other stays open.

The page runs deterministic checks on fictional examples. It does not send data anywhere, analyse uploads or call a model.

## Run with a model

Copy either folder under `skills/` into your agent’s skills directory, or give its SKILL.md to a model along with the corresponding redacted evidence. Use a model with document or image support. Try the regression case at the end of each file first.

- “Use gb-provenance on the attached warehouse confirmation, regauge and bottling certificate. Show the alcohol balance and cite each source.”
- “Use gb-vision on these bottle views. Identify visible concerns and request only the missing or obscured angles.”

Keep the two findings separate. A reviewer must establish the link between a batch and a physical bottle. Neither workflow authenticates whisky or issues a GB Rating.

Prototype · No customer records included.
