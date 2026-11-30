import { PageHeader } from "@/components/PageHeader";
import { findSection } from "@/lib/nav";
import { WidgetView } from "./WidgetView";

export const metadata = { title: "Home Screen widget" };

export default function Page() {
  return (
    <>
      <PageHeader section={findSection("/widget")} />
      <WidgetView />
    </>
  );
}
