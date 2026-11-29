import api from "@/services/api";

interface ChangePasswordPayload {
  currentPassword: string;
  newPassword: string;
}

export const authService = {
  changePassword: async (payload: ChangePasswordPayload): Promise<void> => {
    await api.patch("/auth/password", payload);
  },
};
