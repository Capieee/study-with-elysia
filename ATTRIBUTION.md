# ATTRIBUTION — Study with Elysia

## Official HSK 3.0 syllabus (primary teaching content)

Vocabulary (3,022 entries, `source = 'official_hsk3_syllabus'`, `is_official = 1`, `syllabus_version = '3.0'`) and grammar outline (921 entries) are extracted from the official **HSK 3.0 考试大纲 / Syllabus for the Chinese Proficiency Test**, published by **中外语言交流合作中心 (Center for Language Education and Cooperation, CLEC)**, released 2025-11, implemented 2026-07, made available on https://www.chinesetest.cn/ (Test Syllabus PDF).

Reproducible importer: `scripts/import-official-hsk3.py`. The syllabus PDF is distributed by the exam authority for test preparation; do not present derivative explanations as endorsed by CLEC beyond the quoted syllabus itself.

## CVDICT (Vietnamese glosses only)

Vietnamese meanings joined to the official word list are from **CVDICT** by **Phong Phan**:
- Source: https://github.com/ph0ngp/CVDICT (`CVDICT.u8`)
- License: **Creative Commons Attribution-ShareAlike 4.0 International** (CC BY-SA 4.0): https://creativecommons.org/licenses/by-sa/4.0/
- Share-alike notice: derivative distributions of the CVDICT meanings must remain under CC BY-SA 4.0 with attribution to Phong Phan.
- Quality note: CVDICT was mostly machine-translated from CC-CEDICT with manual review; occasional meaning errors remain. Entries without a CVDICT match keep `vietnamese_meaning = NULL` rather than an invented translation.

## Removed content

The earlier self-authored vocabulary/grammar seed and self-authored placement questions were removed (migration `0008_official_hsk3.sql` and code cleanup) at the owner's request: teaching content must come from official HSK and verified Chinese sources.
