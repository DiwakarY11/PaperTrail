import { respond } from "@/lib/services/http";
import { changeOrder } from "@/lib/services/orders";
import { mutation } from "@/lib/domain/transitions";
export async function POST(
  request: Request,
  { params }: { params: Promise<{ reference: string }> },
) {
  const { reference } = await params;
  return respond(request, mutation, (input) => changeOrder(reference, input));
}
