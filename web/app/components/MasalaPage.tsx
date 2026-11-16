"use client";

import { MasalaWorkspace } from "./MasalaWorkspace";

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
