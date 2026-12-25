import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CataloguePage, catalogueMetadata } from "@/components/catalog/catalogue-page";
import { getCatalog } from "@/lib/catalog";

// See ../page.tsx.
export const instant = false;

type Props = PageProps<"/ingredients/[category]">;

async function resolveSegment(params: Props["params"]) {
  const segment = getCatalog().getSegment((await params).category);
  if (!segment) notFound();
  return segment;
}

export function generateStaticParams() {
  return getCatalog().segments.map(({ id }) => ({ category: id }));
}

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  return catalogueMetadata(await searchParams, await resolveSegment(params));
}

export default async function Page({ params, searchParams }: Props) {
  const segment = await resolveSegment(params);
  await searchParams;
  return <CataloguePage segment={segment} />;
}
