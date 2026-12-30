import { respond } from "@/lib/services/http";
import { track } from "@/lib/services/orders";
import { lookup } from "@/lib/domain/order";
export function POST(request: Request) {
  return respond(
    request,
    lookup,
    track,
    "We couldn't find an order matching those details. Please check your reference and email address.",
  );
}
