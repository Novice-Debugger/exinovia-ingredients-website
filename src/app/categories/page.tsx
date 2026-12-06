import { permanentRedirect } from "next/navigation";

/** Categories are browsed from /products; keep /categories as a friendly alias. */
export default function CategoriesIndex() {
  permanentRedirect("/products");
}
