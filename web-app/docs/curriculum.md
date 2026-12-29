# Ghana SHS library

Open /app/library?tab=curriculum. The app prioritises the learner’s selected subjects, programme and year. Searching expands to other subjects. An explicit year in a query overrides the year selector. Syllabuses apply across years. The in-document search works on selectable text and can download the whole book.

## Coverage and provenance

The bundled catalogue in src/data/curriculum.ts is a partial index of public paths under https://curriculumresources.edu.gh/wp-content/uploads/. The portal and https://nacca.gov.gh/secondary-education-curriculum/ could not be checked directly in the build workspace. Cross-check against the publisher before treating any edition as definitive. Upload date sorts alternate files and does not establish curriculum approval. Topic labels come from learner edition headings in the supplied collection. They may differ by edition and do not constitute an exhaustive syllabus. No private storage URLs, book binaries or account identifiers are bundled.

Public references for subject names and Ministry document paths

- https://github.com/Bitanyanmi-MLSA/digital-elibrary/tree/c5d5ea292ee56975204bee43f502e04727a54020
- https://github.com/AmoakoBarnie/KwizBox/blob/0a09de03c18eb4bf8778c88402822e47d81f5599/docs/05-testing/SHS2_214.md
- https://github.com/EldadOpare/Kiki-Chatbot/blob/57643a4f743c24b8677f670f892e329c8a6564c7/python/populate_db.py
- https://github.com/AmoakoBarnie/KwizBox/blob/0a09de03c18eb4bf8778c88402822e47d81f5599/docs/05-testing/NACCA_ALIGNMENT.json
- https://github.com/Williamboy868/Drago/blob/0553032e53cfa5da19d255530365b72159584f01/state/data_sources/moe_akan_curriculum.tsv
- https://github.com/AmoakoBarnie/KwizBox/blob/0a09de03c18eb4bf8778c88402822e47d81f5599/backend-rust/src/curriculum_exceptions.json
- https://github.com/AmoakoBarnie/KwizBox/blob/0a09de03c18eb4bf8778c88402822e47d81f5599/docs/05-testing/KWIZBOX_SHS1_ECONOMICS_REVIEW_EVIDENCE.json
- https://github.com/AmoakoBarnie/KwizBox/blob/0a09de03c18eb4bf8778c88402822e47d81f5599/docs/05-testing/KWIZBOX_SHS_36_20261226.json
- https://github.com/nansgt/akademi-repo/blob/23920626a9a471091e989c1c28d9fc305c88d6ac/assets/data/nacca-shs-curriculum.json

## Maintenance

The authenticated curriculum API looks for additional identifiable direct PDF links on the three Ministry year pages, with daily revalidation. Unknown file names, external hosts, redirects and non-PDF responses are skipped. The pages may omit resources or use JavaScript. The bundled catalogue remains available when discovery fails. Opening a PDF requires a network connection. Selected text is saved only when requested, through the existing library vault.

To add a confirmed file, check its cover, year, audience and section before adding the official upload path to src/data/curriculum.ts. Keep teacher editions separate even if the learner version is missing. Use year zero for syllabuses. Keep stable subject IDs so previous notes, quiz records and programme selections stay readable. Test with npm test and npm run build. Smoke-test a learner and teacher document across years, an unavailable link, and saving a page on a phone.
