import type { Metadata } from "next";
import { Scene } from "@/components/scene/scene";
import { loadCatalog } from "@/lib/catalog";

export const metadata: Metadata = {
  title: "Scène",
  robots: { index: false, follow: false },
};

const { playable, learning } = loadCatalog();

/** The musician's page: not linked from the audience's, guarded by a PIN. */
export default function ScenePage() {
  return <Scene songs={[...playable, ...learning]} />;
}
