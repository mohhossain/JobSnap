// Liveness only: deliberately does not claim database or storage readiness.
export function GET() {
  return Response.json(
    { status: 'ok', scope: 'application', phase: 0 },
    { headers: { 'Cache-Control': 'no-store' } },
  );
}
