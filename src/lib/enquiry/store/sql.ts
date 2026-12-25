import type { EnquiryStatus } from "@/config/enquiries";
import { sql, type Db, type Row } from "@/lib/admin/db";
import { referenceSequenceWidth, referenceSeriesDigit, referenceYear } from "../reference";
import type { EnquiryDetail, EnquiryEvent, EnquiryRecord } from "../types";
import { enquiryReferencePrefix, quantityTimeZone } from "./constants";
import type { EnquiryStore } from "./types";

const toRecord = (row: Row): EnquiryRecord => ({
  reference: row.reference as string,
  submissionId: row.submission_id as string,
  kind: row.kind as string,
  family: row.family as string,
  status: row.status as EnquiryStatus,
  contact: (row.contact ?? {}) as EnquiryRecord["contact"],
  fields: (row.fields ?? {}) as EnquiryRecord["fields"],
  product: (row.product ?? undefined) as EnquiryRecord["product"],
  lines: (row.lines ?? []) as EnquiryRecord["lines"],
  pasted: (row.pasted ?? undefined) as string | undefined,
  sourcePath: (row.source_path ?? undefined) as string | undefined,
  ipHash: (row.ip_hash ?? undefined) as string | undefined,
  teamNotification: row.team_notification as EnquiryRecord["teamNotification"],
  customerAcknowledgement: row.customer_acknowledgement as EnquiryRecord["customerAcknowledgement"],
  createdAt: new Date(row.created_at as string),
  updatedAt: new Date(row.updated_at as string),
});

const toEvent = (row: Row): EnquiryEvent => ({
  type: row.type as EnquiryEvent["type"],
  fromStatus: (row.from_status ?? undefined) as string | undefined,
  toStatus: (row.to_status ?? undefined) as string | undefined,
  note: (row.note ?? undefined) as string | undefined,
  actor: (row.actor ?? undefined) as string | undefined,
  createdAt: new Date(row.created_at as string),
});

const logEvent = (reference: string, event: Omit<EnquiryEvent, "createdAt">, side = "system") =>
  sql`
    INSERT INTO enquiry_events (enquiry_id, type, from_status, to_status, note, actor, side)
    SELECT id, ${event.type}, ${event.fromStatus ?? null}, ${event.toStatus ?? null},
      ${event.note ?? null}, ${event.actor ?? null}, ${side}
    FROM enquiries WHERE reference = ${reference}`;

/**
 * The enquiry register in Postgres, through the admin database connection: Neon in production,
 * PGlite in development and tests. The CRM reads the same tables, so both always agree.
 * References come from a database sequence, so they are unique and ordered.
 */
export function createSqlStore(getDb: () => Promise<Db>): EnquiryStore {
  return {
    backend: "postgres",
    async register(enquiry, now) {
      const db = await getDb();
      const year = referenceYear(now, quantityTimeZone);
      const [inserted] = await db.query(sql`
        INSERT INTO enquiries (reference, submission_id, kind, family, contact, fields, product,
          lines, pasted, source_path, ip_hash, deliver_to, needed_by, created_at, updated_at)
        VALUES (
          ${enquiryReferencePrefix} || '-' || ${year} || '-' || ${referenceSeriesDigit} ||
            lpad(nextval('enquiry_reference_seq')::text, ${referenceSequenceWidth}, '0'),
          ${enquiry.submissionId}, ${enquiry.kind}, ${enquiry.family},
          ${JSON.stringify(enquiry.contact)}::jsonb, ${JSON.stringify(enquiry.fields)}::jsonb,
          ${enquiry.product ? JSON.stringify(enquiry.product) : null}::jsonb,
          ${JSON.stringify(enquiry.lines)}::jsonb, ${enquiry.pasted ?? null},
          ${enquiry.sourcePath ?? null}, ${enquiry.ipHash ?? null},
          ${enquiry.fields?.deliveryLocation ?? ""}, ${enquiry.fields?.timeline ?? ""},
          ${now.toISOString()}, ${now.toISOString()}
        )
        ON CONFLICT (submission_id) DO NOTHING
        RETURNING reference`);
      if (inserted) return { reference: inserted.reference as string, created: true };
      const [existing] = await db.query(
        sql`SELECT reference FROM enquiries WHERE submission_id = ${enquiry.submissionId}`,
      );
      if (!existing) throw new Error("Enquiry registration failed");
      return { reference: existing.reference as string, created: false };
    },
    async recordDelivery(reference, channel, status, detail) {
      const db = await getDb();
      const label = channel === "team" ? "Team notification" : "Customer acknowledgement";
      await db.batch([
        channel === "team"
          ? sql`UPDATE enquiries SET team_notification = ${status}, updated_at = now() WHERE reference = ${reference}`
          : sql`UPDATE enquiries SET customer_acknowledgement = ${status},
              buyer_steps = CASE WHEN ${status} = 'sent' AND NOT ('acknowledged' = ANY (buyer_steps))
                THEN array_append(buyer_steps, 'acknowledged') ELSE buyer_steps END,
              updated_at = now() WHERE reference = ${reference}`,
        logEvent(reference, {
          type: "delivery",
          note: `${label}: ${status}${detail ? ` (${detail.slice(0, 300)})` : ""}`,
        }),
      ]);
    },
    async countRecentSubmissions(ipHash, since) {
      const db = await getDb();
      const [row] = await db.query(
        sql`SELECT count(*)::int AS n FROM enquiries WHERE ip_hash = ${ipHash} AND created_at >= ${since.toISOString()}`,
      );
      return (row?.n as number) ?? 0;
    },
    async list({ status, kind, query, delivery, limit = 200 }) {
      const db = await getDb();
      const like = query ? `%${query}%` : null;
      const rows = await db.query(sql`
        SELECT * FROM enquiries
        WHERE (${status ?? null}::text IS NULL OR status = ${status ?? null})
          AND (${kind ?? null}::text IS NULL OR kind = ${kind ?? null})
          AND (${delivery === "failed"} = FALSE
            OR team_notification = 'failed' OR customer_acknowledgement = 'failed')
          AND (${like}::text IS NULL OR reference ILIKE ${like} OR contact->>'name' ILIKE ${like}
            OR contact->>'organisation' ILIKE ${like} OR contact->>'email' ILIKE ${like}
            OR contact->>'phone' ILIKE ${like})
        ORDER BY created_at DESC LIMIT ${Math.min(limit, 1000)}`);
      return rows.map(toRecord);
    },
    async get(reference) {
      const db = await getDb();
      const [row] = await db.query(sql`SELECT * FROM enquiries WHERE reference = ${reference}`);
      if (!row) return undefined;
      const events = await db.query(sql`
        SELECT e.* FROM enquiry_events e WHERE e.enquiry_id = ${row.id}
        ORDER BY e.created_at ASC, e.id ASC`);
      const detail: EnquiryDetail = { ...toRecord(row), events: events.map(toEvent) };
      return detail;
    },
    async updateStatus(reference, status, note, actor) {
      const db = await getDb();
      const [row] = await db.query(sql`
        WITH previous AS (SELECT status FROM enquiries WHERE reference = ${reference})
        UPDATE enquiries SET status = ${status}, updated_at = now() WHERE reference = ${reference}
        RETURNING (SELECT status FROM previous) AS from_status`);
      if (!row) return false;
      await db.query(
        logEvent(reference, {
          type: "status_change",
          fromStatus: row.from_status as string,
          toStatus: status,
          note,
          actor,
        }),
      );
      return true;
    },
    async addNote(reference, note, actor) {
      const db = await getDb();
      const [row] = await db.query(
        sql`UPDATE enquiries SET updated_at = now() WHERE reference = ${reference} RETURNING reference`,
      );
      if (!row) return false;
      await db.query(logEvent(reference, { type: "note", note, actor }, "buyer"));
      return true;
    },
  };
}
