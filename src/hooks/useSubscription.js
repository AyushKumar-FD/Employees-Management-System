import { useQuery } from "@tanstack/react-query";
import api from "../services/api";
import { PLAN_BY_ID } from "../config/plans";

// Current subscription from the backend. No active subscription = the free Starter plan.
export default function useSubscription() {
  const { data, isLoading } = useQuery({
    queryKey: ["subscription"],
    queryFn: async () => (await api.get("/subscription")).data,
    staleTime: 30_000,
  });

  const subscription = data?.subscription ?? null;
  const planId = subscription?.planId ?? "starter";
  const plan = PLAN_BY_ID[planId];

  return {
    isLoading,
    subscription,
    planId,
    plan,
    employeeLimit: plan.employeeLimit, // null = unlimited
    canCustomizeTheme: Boolean(plan.themeColors),
  };
}
