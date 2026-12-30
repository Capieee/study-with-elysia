# ATTRIBUTION — Study with Elysia

## Dictionary data

The starter Chinese–Vietnamese lexicon in `migrations/0004_seed_lexicon.sql` (1,500 rows with `source = 'cvdict_starter'`) is a curated subset of **CVDICT** by **Phong Phan**:
- Source: https://github.com/ph0ngp/CVDICT (`CVDICT.u8`)
- License: **Creative Commons Attribution-ShareAlike 4.0 International** (CC BY-SA 4.0): https://creativecommons.org/licenses/by-sa/4.0/
- Regeneration: `node scripts/generate-seed.mjs`

CVDICT was translated from CC-CEDICT (MDBG, CC BY-SA 4.0) mostly with a fine-tuned model and manually reviewed. Individual meanings may still contain translation errors; entries are labelled `is_official = 0` and must not be presented as verified official HSK vocabulary.

**Share-alike notice:** derivative distributions of the CVDICT subset must remain under CC BY-SA 4.0 with attribution to Phong Phan. The rest of the Study with Elysia codebase is separate from this dataset; this file accompanies any distribution containing the dataset.

## Self-authored content

Rows with `source = 'self_authored'` and course/level/unit/lesson records are authored for Study with Elysia. They are **not** official HSK 3.0 material: `is_official = 0`, `syllabus_version = '3.0'` records the target syllabus version, and no official HSK word list has been claimed or imported.
