export interface PublicWhatsAppConfig {
  businessNumber: string;
  floatingButtonEnabled: boolean;
  tourEnquiryEnabled: boolean;
  bookingConfirmationEnabled: boolean;
  defaultWelcomeMessage: string;
  tourEnquiryTemplate: string;
  bookingConfirmationTemplate: string;
}

export interface WhatsAppSettingsConfig extends PublicWhatsAppConfig {
  countryCode: string;
  phoneNumber: string;
}

export interface UpdateWhatsAppSettingsInput {
  countryCode?: string;
  phoneNumber?: string;
  floatingButtonEnabled?: boolean;
  tourEnquiryEnabled?: boolean;
  bookingConfirmationEnabled?: boolean;
  defaultWelcomeMessage?: string;
  tourEnquiryTemplate?: string;
  bookingConfirmationTemplate?: string;
}
