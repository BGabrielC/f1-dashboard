"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { RATE_LIMIT_DIGEST } from "@/lib/errors";
import { useLocale } from "@/lib/i18n/LocaleProvider";

export default function ErrorPage({
  error,
  retry,
}: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  const { dict } = useLocale();
  const rateLimited = error.digest === RATE_LIMIT_DIGEST;

  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="flex flex-col items-center gap-4 py-20 text-center">
      <h1 className="font-serif text-[34px] leading-tight font-semibold">
        {rateLimited ? dict.error.rateLimitTitle : dict.error.title}
      </h1>
      <p className="max-w-sm text-[17px] text-muted-foreground">
        {rateLimited ? dict.error.rateLimitDescription : dict.error.description}
      </p>
      <Button onClick={() => retry()}>{dict.error.retry}</Button>
    </div>
  );
}
