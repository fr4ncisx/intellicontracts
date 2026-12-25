import { LLMS_TXT_CONTENT } from "@/features/seo/constants/llms-content";

export function GET(): Response {
  return new Response(LLMS_TXT_CONTENT, {
    status: 200,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=3600, s-maxage=86400",
    },
  });
}
