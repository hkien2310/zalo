import { Zalo, ThreadType } from 'zca-js';
import { ZaloCredentials, FindUserResult, SendResult } from './types';
import { env } from '@/lib/env';

export class ZaloService {
  private zalo: Zalo;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private api: any = null; // API instance returned from login

  constructor() {
    this.zalo = new Zalo({
      selfListen: true,
      checkUpdate: true,
    });
  }

  /**
   * Login using cookie, imei, and userAgent.
   */
  async login(credentials: ZaloCredentials): Promise<void> {
    if (env.MOCK_ZALO) {
      console.log('[MockZalo] Logging in with mock credentials...');
      this.api = { mock: true };
      return;
    }

    try {
      let cookieData: any = credentials.cookie;
      
      // Try to parse if it's a JSON string
      if (typeof credentials.cookie === 'string' && (credentials.cookie.startsWith('[') || credentials.cookie.startsWith('{'))) {
        try {
          cookieData = JSON.parse(credentials.cookie);
        } catch (e) {
          console.warn('Failed to parse cookie as JSON, using as raw string');
        }
      }

      // zca-js expects an array of cookies. If we have a raw string, we might need to parse it
      if (typeof cookieData === 'string') {
        const cookieArray = cookieData.split(';').map(part => {
          const [name, ...valueParts] = part.trim().split('=');
          if (!name) return null;
          const value = valueParts.join('=');
          
          let domain = '.zalo.me';
          if (name === 'zpw_sek') domain = 'chat.zalo.me';
          
          return {
            name: name,
            value: value,
            domain: domain,
            path: '/',
          };
        }).filter(Boolean);

        // Auto-extract or Generate IMEI
        let imei = credentials.imei;
        if (!imei || imei.trim() === '') {
           const imeiCookie = cookieArray.find(c => c?.name === '_z_imei');
           imei = imeiCookie ? imeiCookie.value : `7a277021-4dd1-5299-fd71-${Math.random().toString(16).slice(2, 14)}`;
        }

        // Ensure _z_imei is present in cookies
        if (!cookieArray.find(c => c?.name === '_z_imei')) {
          cookieArray.push({
            name: '_z_imei',
            value: imei,
            domain: '.zalo.me',
            path: '/',
          });
        }
        
        cookieData = cookieArray;
        credentials.imei = imei; // Update for the login call below
      }

      console.log(`[ZaloService] Attempting login with IMEI: ${credentials.imei}`);
      this.api = await this.zalo.login({
        cookie: cookieData,
        imei: credentials.imei,
        userAgent: credentials.userAgent,
      });
      console.log(`[ZaloService] Login successful!`);

      // Register custom APIs that are missing from zca-js but needed for sync
      this.registerCustomApis();
    } catch (error) {
      console.error('Failed to login to Zalo:', error);
      throw error;
    }
  }

  private registerCustomApis() {
    if (!this.api || this.api.mock) return;

    // 1-1 Chat History
    this.api.custom('getUserChatHistory', async ({ ctx, utils, props }: any) => {
      const { userId, count = 50 } = props;
      const serviceURL = utils.makeURL(`${this.api.zpwServiceMap.chat[0]}/api/message/history`);
      const params = {
        toid: userId,
        count: count,
        imei: ctx.imei,
      };
      const encryptedParams = utils.encodeAES(JSON.stringify(params));
      const response = await utils.request(utils.makeURL(serviceURL, { params: encryptedParams }), {
        method: "GET",
      });
      return utils.resolve(response, (result: any) => {
        let data = result.data;
        if (typeof data === 'string') data = JSON.parse(data);
        return data;
      });
    });

    // Conversation List (Recent chats)
    this.api.custom('getConversationList', async ({ ctx, utils, props }: any) => {
      const { count = 50 } = props || {};
      const serviceURL = utils.makeURL(`${this.api.zpwServiceMap.conversation[0]}/api/conversation/getlist`);
      const params = {
        count: count,
        imei: ctx.imei,
      };
      const encryptedParams = utils.encodeAES(JSON.stringify(params));
      const response = await utils.request(utils.makeURL(serviceURL, { params: encryptedParams }), {
        method: "GET",
      });
      return utils.resolve(response, (result: any) => {
        let data = result.data;
        if (typeof data === 'string') data = JSON.parse(data);
        return data;
      });
    });
  }

  /**
   * Get message history for a user
   */
  async getUserHistory(userId: string, count = 50) {
    if (!this.api) throw new Error('Not logged in');
    if (this.api.mock) return { msgs: [] };
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    return (this.api as any).getUserChatHistory({ userId, count });
  }

  /**
   * Get recent conversation list
   */
  async getConversations(count = 50) {
    if (!this.api) throw new Error('Not logged in');
    if (this.api.mock) return { data: [] };
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    return (this.api as any).getConversationList({ count });
  }

  /**
   * Find a user by phone number.
   */
  async findUser(phone: string): Promise<FindUserResult | null> {
    if (!this.api) throw new Error('Not logged in');
    
    if (env.MOCK_ZALO) {
      // Simulate finding a user with 90% success rate
      if (Math.random() > 0.1) {
        return {
          uid: `mock_uid_${phone}`,
          zaloName: `Mock User ${phone}`,
          displayName: `Mock User ${phone}`,
        };
      }
      return null;
    }

    try {
      // zca-js api.findUser takes the phone number and returns user details
      const result = await this.api.findUser(phone);
      if (result && result.uid) {
        return {
          uid: result.uid,
          zaloName: result.zaloName || result.name || '',
          displayName: result.displayName || result.name || '',
        };
      }
      return null;
    } catch (error) {
      console.error(`findUser failed for ${phone}:`, error);
      return null;
    }
  }

  /**
   * Send a text message to a user.
   */
  async sendMessage(uid: string, content: string): Promise<SendResult> {
    if (!this.api) throw new Error('Not logged in');

    if (env.MOCK_ZALO) {
      console.log(`[MockZalo] Sending message to ${uid}: ${content}`);
      // Simulate sending with 95% success rate
      await new Promise(resolve => setTimeout(resolve, 500)); // Simulate delay
      
      if (Math.random() > 0.05) {
        return {
          success: true,
          messageId: `mock_msg_${Date.now()}`,
        };
      }
      return {
        success: false,
        error: 'Mock sending failure',
      };
    }

    try {
      // Using ThreadType.User for direct messages
      const response = await this.api.sendMessage(
        { msg: content },
        uid,
        ThreadType.User
      );
      
      return {
        success: true,
        messageId: response?.msgId || response?.msg_id || undefined,
      };
    } catch (error) {
      const err = error as Error;
      console.error(`sendMessage failed for ${uid}:`, err);
      return {
        success: false,
        error: err.message || 'Unknown error',
      };
    }
  }

  /**
   * Start listening for incoming messages.
   * Takes a callback function to handle messages.
   */
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  startListener(onMessage: (message: any) => void): void {
    if (!this.api) throw new Error('Not logged in');

    if (env.MOCK_ZALO) {
      console.log('[MockZalo] Starting mock listener...');
      // Disable automatic mock messages to keep data clean as requested
      /*
      const interval = setInterval(() => {
        onMessage({
          senderId: 'mock_uid_incoming',
          threadId: 'mock_uid_incoming',
          senderName: 'Mock Zalo User',
          content: 'Hello from Mock Zalo!',
          messageId: `mock_incoming_${Date.now()}`,
          isMe: false,
          timestamp: Date.now(),
        });
      }, 45000);
      (this as any)._mockInterval = interval;
      */
      return;
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    this.api.listener.on('message', (message: any) => {
      const { type, data, isSelf } = message;
      
      console.log(`[ZaloService] Raw event received: type=${type}, isSelf=${isSelf}, from=${data?.uidFrom}, thread=${data?.threadId}`);

      // We only care about direct user messages (type 0)
      if (type !== ThreadType.User) {
        console.log(`[ZaloService] Ignoring non-user message type: ${type}`);
        return;
      }

      // Normalize structure for the sync worker
      const normalized = {
        senderId: data.uidFrom,
        threadId: data.threadId,
        content: typeof data.content === 'string' ? data.content : (data.content?.title || '[Non-text message]'),
        messageId: data.msgId,
        isMe: !!isSelf,
        timestamp: data.timestamp,
      };

      onMessage(normalized);
    });

    this.api.listener.start();
  }

  /**
   * Stop the listener.
   */
  stopListener(): void {
    if (env.MOCK_ZALO) {
      const self = this as unknown as { _mockInterval?: NodeJS.Timeout };
      if (self._mockInterval) {
        clearInterval(self._mockInterval);
      }
      return;
    }

    if (this.api && this.api.listener) {
      this.api.listener.stop();
    }
  }

  /**
   * Get the internal API instance for advanced usage.
   */
  getApi() {
    return this.api;
  }
}
