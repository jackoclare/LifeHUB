import { PageHeader } from "@/components/PageHeader";
import { findSection } from "@/lib/nav";
import { AiChat } from "./AiChat";
import { SiriButton } from "./SiriSetup";

export const metadata = { title: "AI" };

export default function AiPage() {
  return (
    <>
      <PageHeader section={findSection("/ai")} action={<SiriButton />} />
      <AiChat />
    </>
  );
}
