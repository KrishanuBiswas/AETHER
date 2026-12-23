import { getHomeCatalog } from "@/lib/tmdb";
import { HomeClient } from "@/components/HomeClient";

export default async function HomePage() {
  const catalog = await getHomeCatalog("IN");
  return <HomeClient initialCatalog={catalog} />;
}
