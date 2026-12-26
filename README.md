# GB Verify

**Can you trace this bottle to its cask? What condition is it in today?**
GrandBourse uses two separate evidence reviews to answer those questions.

[Open the interactive demo](https://vailliu5.github.io/gb-verify/) · [GB Provenance](skills/gb-provenance/SKILL.md) · [GB Vision](skills/gb-vision/SKILL.md)

## Try it in a minute

1. Start with **SS / 9**. Untick *Original cask*. The provenance preview changes to **S**. The physical score remains **9**.
2. In **GB Vision**, clear *Physical examination completed*. The score becomes **—**. Photographs can flag a concern but cannot earn points.
3. In **Review log**, compare the previous records. Export the draft and history as JSON before leaving. No photos are exported.
4. Switch to **A5 / —**. A warehouse can confirm custody of a bottle without confirming what went into it.

The demo is a local, rule-based worksheet with fictional records. It requires no account or API key. It does not run a live model, contact issuers, conduct blind examinations or issue certificates.

## Two reusable AI skills

Each folder contains instructions for a model, evidence requirements, output conventions and acceptance checks. Load a folder in a compatible agent or provide its SKILL.md with redacted records to a document- or image-capable model. The browser demo works separately.

| Skill | Example request | Output for a reviewer |
| --- | --- | --- |
| [GB Provenance](skills/gb-provenance/SKILL.md) | Compare the attached warehouse, regauge and bottling records for cask 0417. Cite each record and show the alcohol balance. | Source references, discrepancies, provisional tier and next evidence request |
| [GB Vision](skills/gb-vision/SKILL.md) | Check the supplied views for missing angles. Compare both physical reports, if provided. | View-by-view observations, reshoot list and any disputed marks |

**Example.** A cask measured at 200 litres and 55% ABV contains 110 litres of pure alcohol. A purported single run of 360 bottles at 700 mL and 46% would contain 115.92 litres. The discrepancy warrants review. It does not establish fraud.

## Reading the preview

| Provenance | What the record supports |
| --- | --- |
| A1 | Registration and a unique digital ID |
| A2 | Linked visual documentation |
| A3 | Independently checkable transfer or custody on-chain, beyond minting |
| A4 | Matching documentary history |
| A5 | Independent third-party confirmation of identity, possession or custody |
| S | Independently verified source evidence linked to this bottle |
| SS | A reviewed chain from original cask through ownership, custody and bottling to one physical bottle |

Use the strongest supported tier. Lower steps and on-chain trading are optional. Multi-cask SS is outside the pilot. An unresolved material discrepancy or changed custody pauses the combined preview pending review.

**Physical condition** uses seal (1–4), fill vs the same batch (0–3), label (0–2) and bottle (0–1). Two independent blind reports must agree item by item. A third reviewer resolves disagreements. The worksheet records completed reports. The house-stock safeguards and thresholds remain provisional.

## Run locally

Open `index.html` with its adjacent `assets/` folder. The browser makes no model or storage requests. Work stays in the tab until you export it. Use redacted samples only.

Developers can run `node --test tests/review.test.js` with Node 20+ and no dependencies. [The rules](assets/review.js) expose separate provenance, condition and yield checks. [The tests](tests/review.test.js) show accepted inputs and boundary cases.

GrandBourse pilot · For review and discussion. Brand artwork from [GrandBourse](https://grandbourse.com/?lang=en#house). Local fonts include the licences for [Cormorant Garamond](assets/cormorantgaramond.txt) and [Source Sans 3](assets/sourcesans3.txt).
