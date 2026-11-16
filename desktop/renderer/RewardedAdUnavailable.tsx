// Web advertising SDKs are not included in the Windows application.
export function RewardedWebAd(_props: {
  disabled?: boolean;
  onReward: (payload: { amount: number; type: string; eventId: string }) => Promise<void>;
}) { return null; }
