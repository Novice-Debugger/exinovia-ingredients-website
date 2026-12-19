"use client";

import { useSyncExternalStore } from "react";
import { enquiryListStore } from "@/lib/enquiry/list-store";

/** The enquiry list; empty on the server and during the first browser render. */
export function useEnquiryList() {
  return useSyncExternalStore(
    enquiryListStore.subscribe,
    enquiryListStore.getSnapshot,
    enquiryListStore.getServerSnapshot,
  );
}
