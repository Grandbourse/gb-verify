# GB Verify

[**Open GB Verify ↗**](https://vailliu5.github.io/gb-verify/) · [GB Provenance](skills/gb-provenance/SKILL.md) · [GB Vision](skills/gb-vision/SKILL.md)

A collector uploads a whisky photo. GB Verify reads the label, checks the visible bottle and compares the printed identifiers with supporting records. The customer gets a provisional result and a specific next step. English and Simplified Chinese interfaces are available.

## Try a real cross-check

Download the [fictional bottle photo](assets/glenmere.webp), [matching certificate](examples/matching.pdf) and [conflicting certificate](examples/conflict.pdf).

1. Choose the photo. A recognisable bottle can establish **A**. The number after the slash is a provisional visual estimate. A dash means no complete estimate is available.
2. Add the matching PDF. Check that the extracted cask is 0417 and the bottle is 027. Matching records support an **S preview**.
3. Replace the PDF with the conflicting one. Cask 0418 conflicts with 0417, so the combined result is held for review.

The faster “Try a sample bottle” path uses a prepared label transcription and sample text. Its image measurements and matching rules run at the time of review. User uploads go through local OCR or PDF text extraction. No quantity of uploads can grant **SS**.

## What the result means

| Evidence | Online outcome |
| --- | --- |
| One recognisable bottle | A · photo record |
| A recognised source record matches a cask or batch plus a second identifier, vintage, or both ABV and size | S · provisional match |
| Material disagreement or unexplained excess alcohol | Hold · reconcile evidence |
| Bottle submitted for physical inspection | Outside the online flow. SS also requires independently verified origin, custody, title, bottling and physical binding. |

A receipt alone cannot unlock S. Matching text does not verify the issuer. A formal S needs independent confirmation. The public letter is separate from internal A1–A5 evidence maturity and from the photo score. Formal condition remains ungraded until inspection. The [reviewer worksheet](reviewer.html) is a separate fictional training exercise.

### Two reusable AI skills

Give the relevant SKILL.md and redacted source evidence to a compatible model. The browser works independently with deterministic checks and the Tesseract English OCR model. No hosted LLM or paid API key is required.

- **Provenance** — “Compare the label, warehouse file and bottling record. Cite the matching fields, reconcile the yield and identify the next issuer check.”
- **Vision** — “Describe what can be seen in these photographs. Compare the measured outline with the visible label and tell me which angles need reshooting.”

### Pilot limits

Front view first, upright on a plain background. Use a clear bottle, amber liquid and light rectangular label. The photo estimate measures silhouette, liquid position and label geometry. It cannot authenticate a seal, detect every scratch or compare actual fill against a verified batch. Thresholds are experimental and have no validated accuracy rate. Glare, non-standard bottles, cropped images and OCR errors can affect the result.

The app accepts up to four photos and six documents (15 MB each). The first five PDF pages are examined. Longer PDFs block promotion. Scans use English OCR. Very complex documents should go to a reviewer. No user-entered title or file name counts as evidence.

Files are read locally. Optional browser storage keeps up to 50 summary snapshots, including extracted identifiers and the name you enter. Photos, raw text and PDFs are excluded. Exported JSON is unsigned. No backend, public registry, wallet, token, NFT or custody claim is created. The [reference schema](database/reference.sql) is a design for future consented calibration data and is inactive.

## Development

Run `python3 -m http.server 8080` in this folder and open http://localhost:8080. Use HTTP or HTTPS so workers and PDF modules load. All runtime assets are served from this origin.

Run `node --test tests/*.js` with Node 20 or newer. The suite covers the public flow, score boundaries and separate reviewer controls. See [image measurements](assets/vision.js), [matching](assets/evidence.js) and [local file processing](assets/read.js).

House artwork and fonts follow [GrandBourse](https://grandbourse.com/?lang=en#house). The sample Glenmere photograph is AI-generated. All example identities and documents are fictional. [Third-party notices](assets/vendor/NOTICE.md)
