import { baseApi } from "@/lib/api/base-api";
import type {
  PublicWhatsAppConfig,
  WhatsAppSettingsConfig,
  UpdateWhatsAppSettingsInput,
} from "../types/whatsapp";

export const whatsappApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getPublicWhatsAppConfig: builder.query<
      { success: boolean; data: PublicWhatsAppConfig },
      void
    >({
      query: () => "/public/whatsapp",
      providesTags: ["AdminSetting"],
    }),
    getAdminWhatsAppSettings: builder.query<
      { success: boolean; data: WhatsAppSettingsConfig },
      void
    >({
      query: () => "/admin/settings/whatsapp",
      providesTags: ["AdminSetting"],
    }),
    updateAdminWhatsAppSettings: builder.mutation<
      { success: boolean; data: WhatsAppSettingsConfig; message?: string },
      UpdateWhatsAppSettingsInput
    >({
      query: (body) => ({
        url: "/admin/settings/whatsapp",
        method: "PUT",
        body,
      }),
      invalidatesTags: ["AdminSetting"],
    }),
  }),
  overrideExisting: false,
});

export const {
  useGetPublicWhatsAppConfigQuery,
  useGetAdminWhatsAppSettingsQuery,
  useUpdateAdminWhatsAppSettingsMutation,
} = whatsappApi;
