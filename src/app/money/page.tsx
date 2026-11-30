import { redirect } from "next/navigation";

/** The Money page (bank statements, income, savings) was removed on 30 Nov — LifeHub keeps bills only. */
export default function Page() {
  redirect("/bills");
}
