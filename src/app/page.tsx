import type { Metadata } from "next";
import { Simple } from "@/components/simple/simple";

export const metadata: Metadata = { alternates: { canonical: "/" } };

export default function Home() {
  return <Simple />;
}
