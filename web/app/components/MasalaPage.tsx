"use client";

import { MasalaWorkspace, MASALA_QA_DATA, type QAItem } from "./MasalaWorkspace";

export { MASALA_QA_DATA };
export type { QAItem };

export default function MasalaPage({
  embedded = false,
  language = "en",
}: {
  embedded?: boolean;
  language?: string;
}) {
  return (
    <div className={`w-full min-h-screen ${embedded ? "" : "bg-[#fafbf9] dark:bg-[#041a14]"}`}>
      <MasalaWorkspace language={language} />
    </div>
  );
}
