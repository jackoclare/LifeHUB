import { PageHeader } from "@/components/PageHeader";
import { findSection } from "@/lib/nav";
import { ScoresView } from "./ScoresView";

export const metadata = { title: "Scores & fixtures" };

export default function Page() {
  return (
    <>
      <PageHeader section={findSection("/scores")} />
      <ScoresView />
    </>
  );
}
