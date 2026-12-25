import Link from "next/link";

export default function AdminNotFound() {
  return (
    <div className="rounded-[14px] border border-crm-line bg-canvas px-6 py-12 text-center">
      <h1 className="font-display text-xl font-bold text-crm-navy">Not found</h1>
      <p className="mt-2 text-sm text-crm-muted">
        This enquiry, supplier or page does not exist, or the address is mistyped.
      </p>
      <p className="mt-4 text-sm">
        <Link href="/admin/enquiries">Back to enquiries</Link>
      </p>
    </div>
  );
}
