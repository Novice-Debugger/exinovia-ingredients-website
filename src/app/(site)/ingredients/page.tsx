import type { Metadata } from "next";
import { CataloguePage, catalogueMetadata } from "@/components/catalog/catalogue-page";

// The list depends on the address (search, filters, letter, page), so the server renders it whole
// for each request: search engines and shared links get the right list without scripts.
export const instant = false;

type Props = PageProps<"/ingredients">;

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  return catalogueMetadata(await searchParams);
}

export default async function Page({ searchParams }: Props) {
  await searchParams;
  return <CataloguePage />;
}
