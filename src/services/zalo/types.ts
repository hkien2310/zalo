export interface ZaloCredentials {
  cookie: string;
  imei: string;
  userAgent: string;
}

export interface ZaloAccountConfig {
  id: string;
  dailyLimit: number;
}

export interface FindUserResult {
  uid: string;
  zaloName: string;
  displayName: string;
}

export interface SendResult {
  success: boolean;
  messageId?: string;
  error?: string;
}

export interface AccountEntry {
  id: string;
  api: unknown; // We'll keep it simple for now, using ZCA's API instance type
  config: ZaloAccountConfig;
  status: 'ACTIVE' | 'ERROR';
  sentToday: number;
  lastSendAt?: number;
}
