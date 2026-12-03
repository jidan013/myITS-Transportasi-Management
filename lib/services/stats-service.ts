import api from "@/lib/axios";

export interface DashboardStats {
  approval_rate: number;
  monthly_trips: number;
}

/** GET /v1/stats — publik */
export const getDashboardStats = async (): Promise<DashboardStats> => {
  const res = await api.get<{ success: boolean; data: DashboardStats }>("/v1/stats");
  return res.data.data;
};