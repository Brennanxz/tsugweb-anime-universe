import { hasOtakuSignal } from "@/lib/otaku-filter";

describe("otaku keyword filter", () => {
  it("accepts anime content", () => {
    expect(hasOtakuSignal("Nuevo episodio de One Piece hoy!")).toBe(true);
  });
  it("rejects unrelated content", () => {
    expect(hasOtakuSignal("Vendo mi auto usado, buen precio")).toBe(false);
  });
});
