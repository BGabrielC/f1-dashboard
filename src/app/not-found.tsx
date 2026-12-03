"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import { useLocale } from "@/lib/i18n/LocaleProvider";

export default function NotFound() {
  const { dict } = useLocale();

  return (
    <div className="flex flex-col items-center gap-4 py-20 text-center">
      <p className="font-serif text-[88px] leading-none font-semibold">404</p>
      <h1 className="font-heading text-[22px] font-bold">
        {dict.notFound.title}
      </h1>
      <p className="max-w-sm text-[17px] text-muted-foreground">
        {dict.notFound.description}
      </p>
      <Button render={<Link href="/" />}>{dict.nav.home}</Button>
    </div>
  );
}
