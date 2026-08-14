import { redirect } from "next/navigation";
import { DEMO_TAMPERED_RECORD_ID } from "@warrant/shared";

export default function DemoTamperedRedirect() {
  redirect(`/records/${DEMO_TAMPERED_RECORD_ID}`);
}
