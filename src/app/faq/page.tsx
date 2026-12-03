import type { Metadata } from "next";
import { FaqView } from "@/components/FaqView";
import { DICTIONARIES } from "@/lib/i18n/content";

export const metadata: Metadata = {
  title: DICTIONARIES.en.faq.title,
  description: DICTIONARIES.en.faq.description,
};

export default function Page() {
  return <FaqView />;
}
