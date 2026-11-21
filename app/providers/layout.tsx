import type { ReactNode } from "react";
import { ProviderFrame } from "../provider-frame";

export default function ProvidersLayout({ children }: { children: ReactNode }) {
  return <ProviderFrame>{children}</ProviderFrame>;
}
