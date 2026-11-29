import { PageHeader } from "@/components/ui";
import SearchView from "./SearchView";

export default function BuscarPage() {
  return (
    <>
      <PageHeader
        title="Buscar negocios"
        subtitle="Encuentra pymes de tu zona en Google Maps y añádelas al CRM. La puntuación indica la oportunidad de venderles una web."
      />
      <SearchView />
    </>
  );
}
