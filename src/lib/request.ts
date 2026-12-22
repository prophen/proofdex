import { clientIp } from "@/lib/visitor";

export function requestMeta(request: Request): { ip: string; referrer: string | null } {
  return {
    ip: clientIp(request),
    referrer: request.headers.get("referer"),
  };
}
