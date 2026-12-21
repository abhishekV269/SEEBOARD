<!-- Purpose: Record URL search-param state and server-side offset pagination decisions. -->
# 008: URL Filter State & Server-Side Offset Pagination

- **Context:** Support managers share filtered ticket links and browse ~3,000 tickets/tenant without loading all rows in the browser.
- **Options:** (1) Client Zustand store + load all rows, (2) URL `searchParams` + server-side `LIMIT`/`OFFSET` (max 100/page).
- **Decision:** Store filters, sorting, and page in URL `searchParams`, parsed on the server and passed to `TicketSource.listTickets`.
- **Trade-offs:** Deep offsets (`OFFSET > 10k`) slow down at massive scale (cursor pagination is the upgrade path), but page jumps and link sharing work seamlessly.
