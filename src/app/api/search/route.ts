import { NextResponse } from "next/server";
import { getSearchIndex, searchIndex } from "@/lib/search";

export const revalidate = 86400;

const CACHE_HEADERS = {
  "Cache-Control": "public, max-age=300, s-maxage=86400",
};

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const query = searchParams.get("q")?.trim() ?? "";

  if (!query) {
    return NextResponse.json({ results: [] }, { headers: CACHE_HEADERS });
  }

  try {
    const index = await getSearchIndex();
    return NextResponse.json(
      { results: searchIndex(index, query, 8) },
      { headers: CACHE_HEADERS },
    );
  } catch (error) {
    console.error("Search index unavailable", error);
    return NextResponse.json({ results: [] }, { status: 503 });
  }
}
