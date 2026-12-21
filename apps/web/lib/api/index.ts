// Purpose: TicketSource factory selecting the active ticket data adapter.
import { SeedSource } from "./seed-source";
import type { TicketSource } from "./ticket-source";

export function getTicketSource(): TicketSource {
  return new SeedSource();
}
