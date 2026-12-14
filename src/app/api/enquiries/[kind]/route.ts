import { handleEnquiryRequest } from "@/lib/http/submission-handler";

/** One endpoint for every enquiry family (see `enquiryKinds` in src/config/enquiries.ts). */
export async function POST(request: Request, context: RouteContext<"/api/enquiries/[kind]">) {
  const { kind } = await context.params;
  return handleEnquiryRequest(request, kind);
}
