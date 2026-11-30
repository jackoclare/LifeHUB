import { PageHeader } from "@/components/PageHeader";
import { findSection } from "@/lib/nav";
import { RecapView } from "./RecapView";

export const metadata = { title: "Monthly recap" };

export default function Page() {
  return (
    <>
      <PageHeader section={findSection("/recap")} />
      <RecapView />
    </>
  );
}
