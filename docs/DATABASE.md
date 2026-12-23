# Database

PostgreSQL. **Built** tables exist in migrations. **Planned** tables are the design for later phases
and may be refined when built. Every table has `created_at`, and mutable ones have `updated_at`.

```
User ─1:1─ UserProfile ─< UserInterest
 │
 ├─< OrganizationMember >─ Organization ─< Opportunity >─ OpportunityCategory
 │                              │              │  │
 │                              └─< OrganizationSubmission
 │                                             │
 ├─< SavedOpportunity >────────────────────────┤
 ├─< OpportunityView >─────────────────────────┤
 ├─< ApplicationChecklist >────────────────────┤ ─< ChecklistItem
 ├─< OpportunityAlert                          ├─< OpportunityAttachment
 ├─< Notification                              └─< CollectedItem >─ OpportunitySource ─< CollectionRun
 ├─< AIConversation ─< AIMessage
 └─< DocumentAnalysis
```

## Built (Phase 1)

**User**: `email` (unique, case-insensitive), `full_name`, `role` (user, organization, admin),
`is_active`, `is_superuser`, `email_verified_at`, password hash. Checked by constraint: valid role.
Index: role with creation date.

**AuditLog**: `actor`, `action`, `target_type`, `target_id`, `metadata`, `ip_address`. Append-only.
Keeps its entries when the actor is deleted. Indexes: date, action with date, target.

## Planned

### Phase 2: opportunities

**Organization**: `name`, `slug`, `kind` (government, company, ngo, international, academic),
`logo`, `description`, `country`, `website`, contact fields, `verification_status`.

**OpportunityCategory**: `name`, `slug`, `parent`. Managed by administrators.

**Opportunity**
- Content: `title`, `slug` (unique), `description`, `kind`, `category`, `organization`, `country`,
  `location`, `eligibility`, `requirements`, `application_instructions`, contact fields
- Dates: `published_on`, `deadline_at` (null means not stated)
- Money: `value_min`, `value_max`, `currency` (required if a value is given)
- Provenance: `source_url`, `source_name`, `source`
- Workflow: `status`, `verification_status`, `created_by`, `reviewed_by`
- `search_vector`: generated column

Constraints: a published row needs a source URL or an organization submission; `value_min` is not above
`value_max`. Indexes: full-text (GIN) on `search_vector`; partial indexes on published rows for
`deadline_at`, `published_on`, and `kind` with `deadline_at`; organization; category; country.

**OpportunityAttachment**: `opportunity`, `file`, `original_name`, `content_type`, `size`, `sha256`.

### Phase 3: people and organizations

**UserProfile**: `country`, `experience_level`, `education_level`, `organization_type`,
notification preferences. **UserInterest**: `profile`, and one of `category`, `kind` or `keyword`.

**OrganizationMember**: `user`, `organization`, `role` (owner, editor). Unique pair. An organization can
have several people, and access follows membership rather than the account role alone.

**OrganizationSubmission**: `opportunity` (one-to-one), `organization`, `submitted_by`, `decision`,
`reviewed_by`, `review_note`, `decided_at`.

**SavedOpportunity** and **OpportunityView**: `user`, `opportunity`. Unique pair.

**OpportunityAlert**: `user`, `name`, `filters` (validated search parameters), `frequency`,
`is_active`, `last_sent_at`.

**Notification**: `user`, `kind`, `title`, `body`, `url`, `read_at`, `emailed_at`, `dedupe_key`
(unique per user, so a retried task cannot notify twice).

### Phase 4: AI

**AIConversation**: `user`, optional `opportunity`, optional `document`. **AIMessage**:
`conversation`, `role`, `content`, `citations`, model name and token counts.

**DocumentAnalysis**: `user` or `opportunity`, `file`, `sha256`, `status`, `page_count`, `result`,
`error`, model name and token counts. Reused when the same content is analyzed again.

**ApplicationChecklist**: `user`, `opportunity`. Unique pair. **ChecklistItem**: `checklist`, `label`,
`detail`, `source_quote`, `source_page`, `position`, `completed_at`.

### Phase 5: collection

**OpportunitySource**: `name`, `url`, `country`, `default_kind`, `category`, `method` (manual, api, rss,
page), `config`, `is_active`, `frequency`, `last_success_at`, `terms_reviewed_at`. A source cannot be
activated until its terms have been reviewed.

**CollectionRun**: `source`, start and finish times, `status`, item counts, `error`.

**CollectedItem**: `source`, `run`, `external_id` (unique per source), `raw`, `extracted`,
`content_hash`, `status`, `duplicate_of`, `opportunity`.

## Choices to know about

- **Kind and category are separate.** `kind` is what the opportunity is (government tender, job,
  scholarship and so on) and is a fixed list that code relies on. `category` is the field of work
  (construction, health, IT) and is edited by administrators.
- **"NGO opportunities" is a filter on `Organization.kind`**, not an opportunity kind. An NGO vacancy is
  still a job and must appear under jobs.
- **Expiry never depends on a scheduled job.** Public queries compare `deadline_at` with the current
  time. The job that sets `status` to expired is housekeeping.
