export default {
  async fetch(request) {
    if (request.method !== "GET") {
      return Response.json(
        { error: "Method not allowed" },
        { status: 405, headers: { Allow: "GET" } }
      );
    }

    const upstream = "https://raw.githubusercontent.com/Ambkeshwargupta/Studentbuilder/main/data/discovered/verified.json";

    try {
      const response = await fetch(upstream, {
        headers: {
          "Accept": "application/json",
          "User-Agent": "StudentBuilder-Public-Index/1.0"
        },
        signal: AbortSignal.timeout(8000)
      });

      if (!response.ok) {
        return Response.json(
          { error: "Verified opportunity data is temporarily unavailable." },
          { status: 502, headers: { "Cache-Control": "no-store" } }
        );
      }

      const data = await response.json();
      if (!Array.isArray(data)) {
        return Response.json(
          { error: "The verified opportunity index has an invalid format." },
          { status: 502, headers: { "Cache-Control": "no-store" } }
        );
      }

      // Only expose explicitly reviewed, current listings. Never expose the pending queue.
      const publicRecords = data.filter((item) =>
        item &&
        item.status === "verified" &&
        ["open", "upcoming"].includes(String(item.application_status || "").toLowerCase()) &&
        typeof item.title === "string" &&
        typeof item.source_url === "string" &&
        (item.source_url.startsWith("https://") || item.source_url.startsWith("http://"))
      );

      return Response.json(publicRecords, {
        status: 200,
        headers: {
          "Cache-Control": "s-maxage=60, stale-while-revalidate=300",
          "X-Content-Type-Options": "nosniff"
        }
      });
    } catch {
      return Response.json(
        { error: "Could not reach the verified opportunity index." },
        { status: 502, headers: { "Cache-Control": "no-store" } }
      );
    }
  }
};
