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

## Jobs, scholarships, grants and international tenders

Checked on 23 December 2026 by reading each site's terms and robots.txt and, where one exists, calling
its API. Nothing was collected or stored. "Not found" means we did not find it, not that it does not
exist. This is a reading of public terms, not legal advice.

### Summary

| Decision | Sources |
| --- | --- |
| **Can start in Phase 5** | World Bank procurement notices, Grants.gov |
| **Promising, terms to finish reading** | EU Funding & Tenders Portal |
| **Ask for permission or a partnership first** | RPPA, MIFOTRA, HEC, NCST, Rwanda Green Fund, University of Rwanda, ReliefWeb, Job in Rwanda, UNICEF, UNGM |
| **Do not collect** | UNDP procurement notices, UN Careers, African Development Bank |
| **Not assessed enough to decide** | Commonwealth Scholarships, Mastercard Foundation, DAAD, EURAXESS, GIZ, Enabel, BDF |

The two sources that are ready cover international tenders and a few grants. **No source of jobs or
scholarships can be collected yet**, so permission requests to MIFOTRA, HEC, ReliefWeb and Job in Rwanda
matter most, together with organizations submitting their own opportunities.

Without permission, an administrator can still add an opportunity by hand: a short factual entry in our
own words, linking to the original. Do not copy text, logos or documents, and do not do it in bulk.

### Ready

| | World Bank procurement notices | Grants.gov |
| --- | --- | --- |
| Offers | Tenders and consultancies in World Bank projects | United States government grants |
| Credibility | Official publisher | Official publisher |
| Public access | Yes, no login | Yes, no login |
| Structured data | [JSON API](https://search.worldbank.org/api/v2/procnotices?format=json&project_ctry_name=Rwanda) with deadline, organization and notice text | [Search API](https://www.grants.gov/api) |
| Terms | The [dataset](https://datacatalog.worldbank.org/search/dataset/0037776) is CC BY 4.0, which allows commercial use with credit. Read the dataset's additional terms before launch. Other World Bank pages are non-commercial | Use is allowed. The terms require a notice that the product is not endorsed or certified by the U.S. Department of Health and Human Services |
| Updates | Daily | Not measured |
| Relevance to Rwanda | High: 2,845 Rwanda notices in total, 6 of them open among the 100 with the latest deadlines | Low: 1 result for "Rwanda". Foreign eligibility differs for each grant |
| Watch for | Notices name contact people. Do not import them | Show only grants open to foreign applicants |

**EU Funding & Tenders Portal.** Official. Its public search service answered with 1,093 results. The
European Commission licenses its own content under CC BY 4.0 unless stated otherwise, but we have not
confirmed that this covers the portal's data or that outside use of the search service is supported.
Eligibility for Rwanda differs for each call.

### Permission needed

| Source | Offers | Credibility and access | Structured data | Terms and robots.txt | Updates | Relevance |
| --- | --- | --- | --- | --- | --- | --- |
| [MIFOTRA e-recruitment](https://recruitment.mifotra.gov.rw) | Public service jobs | Official | None documented | robots.txt allows; no reuse terms found | Not measured | Very high |
| [HEC](https://www.hec.gov.rw/updates/scholarships) | Scholarships | Official, public | None found | robots.txt allows normal pages; no reuse terms found | Current on the day checked | Very high |
| [NCST](https://www.ncst.gov.rw) | Research grants | Official, public | None found | robots.txt allows; no reuse terms found | 2026 calls listed | High |
| [Rwanda Green Fund](https://greenfund.rw) | Climate funding | Official, public | None usable | robots.txt blocks `/api/` and addresses with a query | Not measured | High |
| [University of Rwanda](https://ur.ac.rw) | Jobs, study | Official, public | None found | "All rights reserved"; no robots.txt | Not measured | High |
| [ReliefWeb](https://reliefweb.int) | NGO jobs, training | United Nations (OCHA) | Good API, needs an approved application name | Site terms allow personal, non-commercial use without redistribution. Content belongs to its partners | Not measured | High |
| [Job in Rwanda](https://www.jobinrwanda.com) | Jobs, tenders | Active local job board, public | None offered | **Prohibits** republishing, databases, robots and data mining without written approval | Current on the day checked | Very high. Partnership only |
| UNICEF | Jobs, tenders | Official | Not assessed | Republication needs a copyright request | Not measured | Medium |
| [UNGM](https://www.ungm.org) | United Nations tenders | Official | API needs a token | Terms page refused our request; use is reported to be restricted | Not measured | Medium |

### Do not collect

| Source | Reason |
| --- | --- |
| UNDP procurement notices | robots.txt disallows everything, and the site refused automated requests |
| UN Careers, African Development Bank | Refused automated requests |

These can be linked to by hand.

### Not assessed enough

Commonwealth Scholarships (robots.txt allows; terms not found). Mastercard Foundation, DAAD, EURAXESS,
GIZ and Enabel (only robots.txt was read). BDF (nothing verified). Read their terms before any use.

### Recommended order

1. Send the RPPA letter.
2. Ask MIFOTRA and HEC for permission. They are official and cover jobs and scholarships.
3. Request a ReliefWeb application name, and ask in writing about commercial use.
4. Propose a partnership to Job in Rwanda.
5. In Phase 5, build the World Bank adapter first, then Grants.gov.

Record each answer here. A source must not be switched on until its terms are settled.
