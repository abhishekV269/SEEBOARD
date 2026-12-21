<!-- Purpose: Record the TicketSource abstraction separating UI from helpdesk ingestion. -->
# 003: TicketSource Data Abstraction

- **Context:** Portfolio data comes from a seed script now, while production syncs from helpdesks like Zendesk.
- **Options:** (1) Query Drizzle directly in pages, (2) Introduce a `TicketSource` interface (`SeedSource`, `ZendeskSource` stub).
- **Decision:** Route ticket/metric reads through `TicketSource` in `apps/web/lib/api/`.
- **Trade-offs:** Extra interface layer for a portfolio app, but cleanly demonstrates production helpdesk swap-ability.
