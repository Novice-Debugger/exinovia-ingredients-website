import { neon } from "@neondatabase/serverless";
import type { EnquiryStatus } from "@/config/enquiries";
import { referenceSequenceWidth, referenceSeriesDigit, referenceYear } from "../reference";
import type { EnquiryDetail, EnquiryEvent, EnquiryRecord } from "../types";
import { enquiryReferencePrefix, quantityTimeZone } from "./constants";
import type { EnquiryStore } from "./types";

type Row = Record<string, unknown>;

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

/**
 * Postgres store via Neon's HTTP driver (works in serverless functions without pooling).
 * Schema: db/migrations. References come from a database sequence, so they are unique and ordered.
 */
export function createPostgresStore(databaseUrl: string): EnquiryStore {
  const sql = neon(databaseUrl);

  async function logEvent(reference: string, event: Omit<EnquiryEvent, "createdAt">) {
    await sql`
      INSERT INTO enquiry_events (enquiry_id, type, from_status, to_status, note, actor)
      SELECT id, ${event.type}, ${event.fromStatus ?? null}, ${event.toStatus ?? null}, ${event.note ?? null}, ${event.actor ?? null}
      FROM enquiries WHERE reference = ${reference}`;
  }

  return {
    backend: "postgres",
    async register(enquiry, now) {
      const year = referenceYear(now, quantityTimeZone);
      const inserted = await sql`
        INSERT INTO enquiries (reference, submission_id, kind, family, contact, fields, product, lines, pasted, source_path, ip_hash, created_at, updated_at)
        VALUES (
          ${enquiryReferencePrefix} || '-' || ${year} || '-' || ${referenceSeriesDigit} || lpad(nextval('enquiry_reference_seq')::text, ${referenceSequenceWidth}, '0'),
          ${enquiry.submissionId}, ${enquiry.kind}, ${enquiry.family},
          ${JSON.stringify(enquiry.contact)}::jsonb, ${JSON.stringify(enquiry.fields)}::jsonb,
          ${enquiry.product ? JSON.stringify(enquiry.product) : null}::jsonb, ${JSON.stringify(enquiry.lines)}::jsonb,
          ${enquiry.pasted ?? null}, ${enquiry.sourcePath ?? null}, ${enquiry.ipHash ?? null}, ${now.toISOString()}, ${now.toISOString()}
        )
        ON CONFLICT (submission_id) DO NOTHING
        RETURNING reference`;
      if (inserted[0]) return { reference: inserted[0].reference as string, created: true };
      const existing =
        await sql`SELECT reference FROM enquiries WHERE submission_id = ${enquiry.submissionId}`;
      if (!existing[0]) throw new Error("Enquiry registration failed");
      return { reference: existing[0].reference as string, created: false };
    },
    async recordDelivery(reference, channel, status, detail) {
      const column = channel === "team" ? "team_notification" : "customer_acknowledgement";
      await sql.query(
        `UPDATE enquiries SET ${column} = $1, updated_at = now() WHERE reference = $2`,
        [status, reference],
      );
      const label = channel === "team" ? "Team notification" : "Customer acknowledgement";
      await logEvent(reference, {
        type: "delivery",
        note: `${label}: ${status}${detail ? ` (${detail.slice(0, 300)})` : ""}`,
      });
    },
    async countRecentSubmissions(ipHash, since) {
      const rows =
        await sql`SELECT count(*)::int AS n FROM enquiries WHERE ip_hash = ${ipHash} AND created_at >= ${since.toISOString()}`;
      return (rows[0]?.n as number) ?? 0;
    },
    async list({ status, kind, query, delivery, limit = 200 }) {
      const conditions: string[] = [];
      const params: unknown[] = [];
      if (status) conditions.push(`status = $${params.push(status)}`);
      if (kind) conditions.push(`kind = $${params.push(kind)}`);
      if (delivery === "failed") {
        conditions.push(`(team_notification = 'failed' OR customer_acknowledgement = 'failed')`);
      }
      if (query) {
        const p = `$${params.push(`%${query}%`)}`;
        conditions.push(
          `(reference ILIKE ${p} OR contact->>'name' ILIKE ${p} OR contact->>'organisation' ILIKE ${p} OR contact->>'email' ILIKE ${p} OR contact->>'phone' ILIKE ${p})`,
        );
      }
      const where = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";
      const rows = await sql.query(
        `SELECT * FROM enquiries ${where} ORDER BY created_at DESC LIMIT $${params.push(Math.min(limit, 1000))}`,
        params,
      );
      return (rows as Row[]).map(toRecord);
    },
    async get(reference) {
      const rows = await sql`SELECT * FROM enquiries WHERE reference = ${reference}`;
      if (!rows[0]) return undefined;
      const events = await sql`
        SELECT e.* FROM enquiry_events e JOIN enquiries q ON q.id = e.enquiry_id
        WHERE q.reference = ${reference} ORDER BY e.created_at ASC, e.id ASC`;
      const detail: EnquiryDetail = {
        ...toRecord(rows[0] as Row),
        events: (events as Row[]).map(toEvent),
      };
      return detail;
    },
    async updateStatus(reference, status, note, actor) {
      const rows = await sql`
        WITH previous AS (SELECT status FROM enquiries WHERE reference = ${reference})
        UPDATE enquiries SET status = ${status}, updated_at = now() WHERE reference = ${reference}
        RETURNING (SELECT status FROM previous) AS from_status`;
      if (!rows[0]) return false;
      await logEvent(reference, {
        type: "status_change",
        fromStatus: rows[0].from_status as string,
        toStatus: status,
        note,
        actor,
      });
      return true;
    },
    async addNote(reference, note, actor) {
      const rows =
        await sql`UPDATE enquiries SET updated_at = now() WHERE reference = ${reference} RETURNING reference`;
      if (!rows[0]) return false;
      await logEvent(reference, { type: "note", note, actor });
      return true;
    },
  };
}
