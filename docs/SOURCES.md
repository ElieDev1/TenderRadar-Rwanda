# Data source research

## Rwanda public procurement data (RPPA, Open Contracting Data Standard)

Checked on 23 December 2026 against the live API: 300 releases dated 21 and 22 December, covering 164
separate tenders. This is a small, recent sample.

| Question | Finding |
| --- | --- |
| API | Yes, open and without login: `https://ocds.umucyo.gov.rw/opendata/api/v1/releases/all` with `date_from`, `date_to`, `offset`, `limit`, `sort_field`, `sort_direction`. Documentation: `/opendata/api/docs` |
| Bulk files | Yes. From the publisher by month, and from the [OCP registry](https://data.open-contracting.org/en/publication/145) by year as JSON and CSV (Excel for most years) |
| Freshness | The API returned releases from the previous evening. The registry copy is refreshed monthly, which is too slow for finding open tenders |
| Still-open tenders | Identifiable: `tender.status` is `active` **and** `tenderPeriod.endDate` is in the future. Status alone is not enough: 31 of 159 active releases had already closed. The sample held 48 open tenders |
| Closing dates | Present on every release in the sample |
| Tender documents | Not available. None of the open tenders listed documents, and those on other releases have a title but no link. Users must be sent to Umucyo |
| Licence | [CC BY-NC-SA 4.0](https://docs.google.com/document/d/1go2esmO2VmoxsbEmZu9UKvMh5kd6FZDg/edit) |
| Coverage | Central and local government from RWF 3,000,000. Excludes public-private partnerships and classified security purchases |

### Licence: must be settled before use

The licence text says users may not "use the dataset for commercial purposes without obtaining additional
permissions from the licensor", and names RPPA as the contact. TenderRadar plans paid plans, so:

- Ask RPPA for written permission before importing this data into the public product.
- Whatever the answer, credit RPPA, link the licence, say what was changed, and never imply endorsement.
- ShareAlike may also apply to data we adapt from it. Ask about this in the same request.
- Personal data is excluded from the licence. Do not import the named contact people and phone numbers.

This is a reading of the licence, not legal advice.

### Traps for the importer

- **Times look mislabelled.** Deadlines are marked UTC, but 117 of 164 are at exactly 10:00, the usual
  closing time in Kigali. Treat them as Kigali time. If that is wrong, a deadline shows two hours early,
  which is safe; the opposite mistake would make people miss it. Compare several with Umucyo first.
- The same tender appears in many releases. Key on `ocid` and keep the newest.
- Some values look like placeholders, and the registry reports extreme outliers. `tender.value` was
  empty on every open tender; amounts are on lots, and budgets are often 0. Treat 0 as not stated.
- Seven of the 48 open tenders were direct, limited or selective, so they are not open to everyone.
- The code in the `ocid` appears to give the scope: `NCB` national, `ICB` international.

## Umucyo website

Supplementary: tender documents, and a check on deadlines. Link to it. Do not collect from it
automatically until its terms have been reviewed or RPPA agrees.

## Still to assess

Other kinds matter as much as tenders: jobs, scholarships, grants and internships. For each source,
record the owner, terms, robots.txt, feed or API, and freshness here before building an adapter.
