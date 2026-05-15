import { ZaloService } from './zalo.service';
import { ZaloCredentials, ZaloAccountConfig, FindUserResult, SendResult, AccountEntry } from './types';

export class ZaloAccountManager {
  private accounts: Map<string, AccountEntry> = new Map();
  private onMessageHandler: ((accountId: string, message: unknown) => void) | null = null;

  /**
   * Set a global message handler to be used by all account listeners.
   */
  setMessageHandler(handler: (accountId: string, message: unknown) => void) {
    this.onMessageHandler = handler;
  }

  /**
   * Get account status from memory.
   */
  getAccountStatus(accountId: string): 'ACTIVE' | 'ERROR' | 'OFFLINE' {
    const acc = this.accounts.get(accountId);
    if (!acc) return 'OFFLINE';
    return acc.status;
  }

  /**
   * Initialize or update an account login.
   */
  async loginAccount(
    accountId: string, 
    credentials: ZaloCredentials, 
    config: ZaloAccountConfig,
    stats?: { sentToday?: number; lastSendAt?: Date | null }
  ): Promise<void> {
    const service = new ZaloService();
    
    try {
      await service.login(credentials);
      
      this.accounts.set(accountId, {
        id: accountId,
        api: service,
        config,
        status: 'ACTIVE',
        sentToday: stats?.sentToday ?? 0,
        lastSendAt: stats?.lastSendAt ? stats.lastSendAt.getTime() : 0,
      });
      
      console.log(`[ZaloAccountManager] Account ${accountId} logged in successfully.`);

      // If we have a global handler, start listener immediately for this account
      if (this.onMessageHandler) {
        this.startListenerForAccount(accountId);
      }
    } catch (error) {
      console.error(`[ZaloAccountManager] Failed to login account ${accountId}:`, error);
      
      this.accounts.set(accountId, {
        id: accountId,
        api: null,
        config,
        status: 'ERROR',
        sentToday: stats?.sentToday ?? 0,
        lastSendAt: stats?.lastSendAt ? stats.lastSendAt.getTime() : 0,
      });
      
      throw error;
    }
  }

  /**
   * Start listener for a specific account.
   */
  private startListenerForAccount(accountId: string) {
    const acc = this.accounts.get(accountId);
    if (acc && acc.status === 'ACTIVE' && acc.api && this.onMessageHandler) {
      try {
        const service = acc.api as ZaloService;
        service.stopListener();
        service.startListener((msg) => this.onMessageHandler!(accountId, msg));
        console.log(`[ZaloAccountManager] Started listener for account ${accountId}`);

        const apiInstance = service.getApi();
        if (apiInstance && apiInstance.listener) {
           apiInstance.listener.on('closed', (reason: string) => {
              console.warn(`[ZaloAccountManager] Account ${accountId} listener closed: ${reason}.`);
              acc.status = 'ERROR';
           });
        }
      } catch (error) {
        console.error(`[ZaloAccountManager] Failed to start listener for ${accountId}:`, error);
      }
    }
  }

  /**
   * Start listeners for all active accounts.
   */
  startListeners(onMessage: (accountId: string, message: unknown) => void) {
    this.onMessageHandler = onMessage;
    for (const accountId of this.accounts.keys()) {
      this.startListenerForAccount(accountId);
    }
  }

  /**
   * Get an account entry by ID.
   */
  getAccount(accountId: string): AccountEntry | null {
    return this.accounts.get(accountId) || null;
  }

  /**
   * Stop all listeners.
   */
  stopAllListeners() {
    for (const acc of this.accounts.values()) {
      if (acc.api) {
        try {
          (acc.api as ZaloService).stopListener();
        } catch {
          // ignore
        }
      }
    }
  }
}

// Export a singleton instance
export const accountManager = new ZaloAccountManager();
