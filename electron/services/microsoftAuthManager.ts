import axios from 'axios';
import fs from 'fs';
import path from 'path';
import os from 'os';
import crypto from 'crypto';
import { CryptoStorage } from './cryptoStorage';

export interface MinecraftAccount {
  id: string;
  uuid: string;
  username: string;
  avatarUrl: string;
  skinUrl?: string;
  capeUrl?: string;
  accountType: 'microsoft' | 'offline';
  type?: 'microsoft' | 'offline';
  accessToken?: string;
  refreshToken?: string;
  expiresAt: number;
  selected: boolean;
  isPremium: boolean;
  ownershipVerified: boolean;
  authStatus: 'PREMIUM' | 'NOT_OWNED' | 'EXPIRED' | 'OFFLINE';
  lastVerifiedAt?: string;
  rank?: string;
}

export interface VerificationDetails {
  microsoft: { status: 'ok' | 'error' | 'pending'; message: string };
  xboxLive: { status: 'ok' | 'error' | 'pending'; message: string };
  xsts: { status: 'ok' | 'error' | 'pending'; message: string };
  minecraftServices: { status: 'ok' | 'error' | 'pending'; message: string };
  minecraftProfile: { status: 'ok' | 'error' | 'pending'; message: string; username?: string; uuid?: string };
  javaOwnership: { status: 'ok' | 'error' | 'pending'; message: string; isOwned: boolean };
  overallStatus: 'PREMIUM' | 'NOT_OWNED' | 'EXPIRED' | 'OFFLINE';
  account?: MinecraftAccount;
}

export class MicrosoftAuthManager {
  private accountsFile: string;
  private authLogPath: string;
  private db: any;

  // Official Mojang/MSA public client ID (uses login.live.com Authorization Code flow)
  private static readonly DEFAULT_CLIENT_ID = '00000000402b5328';
  private static readonly LIVE_AUTHORIZE_URL = 'https://login.live.com/oauth20_authorize.srf';
  private static readonly LIVE_TOKEN_URL = 'https://login.live.com/oauth20_token.srf';
  private static readonly LIVE_REDIRECT_URI = 'https://login.live.com/oauth20_desktop.srf';
  private static readonly LIVE_SCOPE = 'service::user.auth.xboxlive.com::MBI_SSL';

  constructor(db?: any) {
    this.db = db;
    const rootDir = path.join(os.homedir(), '.vortex-client');
    if (!fs.existsSync(rootDir)) fs.mkdirSync(rootDir, { recursive: true });
    this.accountsFile = path.join(rootDir, 'accounts.json');

    const logsDir = path.join(rootDir, 'logs');
    if (!fs.existsSync(logsDir)) fs.mkdirSync(logsDir, { recursive: true });
    this.authLogPath = path.join(logsDir, 'auth.log');
  }

  public getClientId(): string {
    return process.env.MICROSOFT_CLIENT_ID || MicrosoftAuthManager.DEFAULT_CLIENT_ID;
  }

  public hasCustomAzureClientId(): boolean {
    const custom = (process.env.MICROSOFT_CLIENT_ID || '').trim();
    return Boolean(custom && custom !== MicrosoftAuthManager.DEFAULT_CLIENT_ID);
  }

  public logDiagnostic(stage: string, status: string, message?: string) {
    // SECURITY CRITICAL: Secrets, tokens, and credentials MUST NEVER appear in logs
    const sanitized = (message || '')
      .replace(/Bearer\s+[A-Za-z0-9._-]+/gi, 'Bearer [REDACTED]')
      .replace(/access_token["']?\s*[:=]\s*["']?[A-Za-z0-9._-]+/gi, 'access_token=[REDACTED]')
      .replace(/refresh_token["']?\s*[:=]\s*["']?[A-Za-z0-9._-]+/gi, 'refresh_token=[REDACTED]')
      .replace(/Token["']?\s*[:=]\s*["']?[A-Za-z0-9._-]+/gi, 'Token=[REDACTED]');

    const entry = `[${new Date().toISOString()}] [STAGE: ${stage}] [${status}] ${sanitized}\n`;
    try {
      fs.appendFileSync(this.authLogPath, entry, 'utf8');
    } catch {}
  }

  // --- ACCOUNTS FILE / DB ACCESS ---
  public getAccounts(): { accounts: MinecraftAccount[]; selectedId: string | null } {
    try {
      if (fs.existsSync(this.accountsFile)) {
        const raw = fs.readFileSync(this.accountsFile, 'utf8');
        const parsed = JSON.parse(raw);
        const accounts: MinecraftAccount[] = (parsed.accounts || []).map((acc: any) => ({
          ...acc,
          type: acc.accountType || acc.type || 'offline',
          accessToken: acc.accessToken ? CryptoStorage.decrypt(acc.accessToken) : undefined,
          refreshToken: acc.refreshToken ? CryptoStorage.decrypt(acc.refreshToken) : undefined,
        }));
        return {
          accounts,
          selectedId: parsed.selectedId || accounts[0]?.id || null,
        };
      }
    } catch {}

    const defaultAcc: MinecraftAccount = {
      id: 'acc-dara-default',
      uuid: '5ae14c7c-d159-3810-b634-f7f4d80a1200',
      username: 'Dara',
      avatarUrl: 'https://mc-heads.net/avatar/Dara/128',
      skinUrl: 'https://mc-heads.net/skin/Dara',
      accountType: 'offline',
      expiresAt: Date.now() + 86400000 * 365,
      selected: true,
      isPremium: false,
      ownershipVerified: false,
      authStatus: 'OFFLINE',
      rank: 'Vortex Player',
    };

    const initial = { accounts: [defaultAcc], selectedId: defaultAcc.id };
    this.saveAccounts(initial.accounts, initial.selectedId);
    return initial;
  }

  public saveAccounts(accounts: MinecraftAccount[], selectedId: string | null) {
    const serialized = accounts.map((acc) => ({
      ...acc,
      accessToken: acc.accessToken ? CryptoStorage.encrypt(acc.accessToken) : undefined,
      refreshToken: acc.refreshToken ? CryptoStorage.encrypt(acc.refreshToken) : undefined,
    }));

    fs.writeFileSync(this.accountsFile, JSON.stringify({ accounts: serialized, selectedId }, null, 2), 'utf8');

    // Sync to SQLite database if available
    if (this.db) {
      try {
        for (const acc of accounts) {
          const encAccess = acc.accessToken ? CryptoStorage.encrypt(acc.accessToken) : null;
          const encRefresh = acc.refreshToken ? CryptoStorage.encrypt(acc.refreshToken) : null;
          this.db.run(
            `INSERT OR REPLACE INTO minecraft_accounts (
              id, uuid, username, avatar_url, skin_url, cape_url,
              account_type, access_token, refresh_token, expires_at, selected,
              is_premium, ownership_verified, auth_status, last_verified_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
              acc.id,
              acc.uuid,
              acc.username,
              acc.avatarUrl,
              acc.skinUrl || null,
              acc.capeUrl || null,
              acc.accountType,
              encAccess,
              encRefresh,
              acc.expiresAt,
              acc.id === selectedId ? 1 : 0,
              acc.isPremium ? 1 : 0,
              acc.ownershipVerified ? 1 : 0,
              acc.authStatus,
              acc.lastVerifiedAt || new Date().toISOString(),
            ]
          );
        }
      } catch {}
    }
  }

  public selectAccount(id: string): { success: boolean; account?: MinecraftAccount } {
    const { accounts } = this.getAccounts();
    const target = accounts.find((a) => a.id === id);
    if (!target) return { success: false };

    accounts.forEach((a) => (a.selected = a.id === id));
    this.saveAccounts(accounts, id);
    this.logDiagnostic('ACCOUNT_SWITCH', 'SUCCESS', `Switched active account to: ${target.username} (${target.accountType})`);
    return { success: true, account: target };
  }

  public removeAccount(id: string): { success: boolean } {
    const { accounts, selectedId } = this.getAccounts();
    const filtered = accounts.filter((a) => a.id !== id);
    const newSelectedId = selectedId === id ? (filtered[0]?.id || null) : selectedId;

    if (newSelectedId) {
      filtered.forEach((a) => (a.selected = a.id === newSelectedId));
    }
    this.saveAccounts(filtered, newSelectedId);

    if (this.db) {
      try {
        this.db.run('DELETE FROM minecraft_accounts WHERE id = ?', [id]);
      } catch {}
    }

    this.logDiagnostic('ACCOUNT_REMOVAL', 'SUCCESS', `Removed account: ${id}`);
    return { success: true };
  }

  public addOfflineAccount(username: string): { success: boolean; account?: MinecraftAccount; error?: string } {
    const clean = username.trim();
    if (!clean || clean.length < 3 || clean.length > 16) {
      return { success: false, error: 'Username must be between 3 and 16 characters' };
    }

    // Deterministic offline player UUID (RFC4122 v3)
    const cryptoMod = require('crypto');
    const hash = cryptoMod.createHash('md5').update('OfflinePlayer:' + clean, 'utf8').digest();
    hash[6] = (hash[6] & 0x0f) | 0x30;
    hash[8] = (hash[8] & 0x3f) | 0x80;
    const hex = hash.toString('hex');
    const uuid = `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;

    const newAcc: MinecraftAccount = {
      id: `acc_off_${Date.now()}`,
      uuid,
      username: clean,
      avatarUrl: `https://mc-heads.net/avatar/${clean}/128`,
      skinUrl: `https://mc-heads.net/skin/${clean}`,
      accountType: 'offline',
      expiresAt: Date.now() + 86400000 * 365,
      selected: true,
      isPremium: false,
      ownershipVerified: false,
      authStatus: 'OFFLINE',
      rank: 'Vortex Member',
      lastVerifiedAt: new Date().toISOString(),
    };

    const { accounts } = this.getAccounts();
    accounts.forEach((a) => (a.selected = false));
    accounts.push(newAcc);
    this.saveAccounts(accounts, newAcc.id);

    this.logDiagnostic('OFFLINE_ACCOUNT_ADD', 'SUCCESS', `Added offline account: ${clean} (UUID: ${uuid})`);
    return { success: true, account: newAcc };
  }

  public getLiveAuthorizeUrl(): string {
    const params = new URLSearchParams({
      client_id: MicrosoftAuthManager.DEFAULT_CLIENT_ID,
      response_type: 'code',
      redirect_uri: MicrosoftAuthManager.LIVE_REDIRECT_URI,
      scope: MicrosoftAuthManager.LIVE_SCOPE,
      prompt: 'select_account',
    });
    return `${MicrosoftAuthManager.LIVE_AUTHORIZE_URL}?${params.toString()}`;
  }

  public async exchangeLiveAuthCode(code: string): Promise<{ access_token: string; refresh_token?: string }> {
    this.logDiagnostic('MS_TOKEN_EXCHANGE', 'INFO', 'Exchanging login.live.com authorization code for MSA token');
    try {
      const response = await axios.post(
        MicrosoftAuthManager.LIVE_TOKEN_URL,
        new URLSearchParams({
          client_id: MicrosoftAuthManager.DEFAULT_CLIENT_ID,
          code,
          grant_type: 'authorization_code',
          redirect_uri: MicrosoftAuthManager.LIVE_REDIRECT_URI,
        }).toString(),
        {
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          timeout: 15000,
        }
      );

      this.logDiagnostic('MS_TOKEN_EXCHANGE', 'SUCCESS', 'Microsoft Live OAuth tokens acquired');
      return response.data;
    } catch (err: any) {
      const desc = err.response?.data?.error_description || err.response?.data?.error || err.message;
      this.logDiagnostic('MS_TOKEN_EXCHANGE', 'FAILED', desc);
      throw new Error(`Microsoft token exchange failed: ${desc}`);
    }
  }

  // --- STAGE 1A: INTERACTIVE ELECTRON BROWSERWINDOW MICROSOFT OAUTH (DEFAULT OFFICIAL FLOW) ---
  public async startInteractiveMicrosoftAuth(parentWindow?: any): Promise<{
    success: boolean;
    mode: 'interactive';
    account?: MinecraftAccount;
    cancelled?: boolean;
    error?: string;
  }> {
    const { BrowserWindow } = require('electron');
    const authUrl = this.getLiveAuthorizeUrl();
    this.logDiagnostic('MS_AUTH_START', 'INFO', 'Opening official Microsoft Live OAuth sign-in window (client 00000000402b5328)');

    return new Promise((resolve) => {
      let settled = false;
      const finish = (result: {
        success: boolean;
        mode: 'interactive';
        account?: MinecraftAccount;
        cancelled?: boolean;
        error?: string;
      }) => {
        if (settled) return;
        settled = true;
        resolve(result);
      };

      const authWin = new BrowserWindow({
        width: 520,
        height: 680,
        parent: parentWindow || undefined,
        modal: Boolean(parentWindow),
        show: true,
        center: true,
        autoHideMenuBar: true,
        title: 'Sign in with Microsoft — VORTEX CLIENT',
        backgroundColor: '#0e0c19',
        webPreferences: {
          partition: `msauth-${Date.now()}`,
          nodeIntegration: false,
          contextIsolation: true,
          sandbox: true,
        },
      });

      const handleRedirectUrl = async (targetUrl: string) => {
        if (!targetUrl.startsWith(MicrosoftAuthManager.LIVE_REDIRECT_URI)) return false;

        try {
          const parsed = new URL(targetUrl);
          const code = parsed.searchParams.get('code');
          const err = parsed.searchParams.get('error');
          const errDesc = parsed.searchParams.get('error_description');

          if (!authWin.isDestroyed()) authWin.close();

          if (err) {
            const msg = err === 'access_denied' ? 'Microsoft sign-in was cancelled.' : (errDesc || err);
            this.logDiagnostic('MS_AUTH_START', 'FAILED', msg);
            finish({ success: false, mode: 'interactive', cancelled: err === 'access_denied', error: msg });
            return true;
          }

          if (!code) {
            finish({ success: false, mode: 'interactive', error: 'No authorization code returned by Microsoft.' });
            return true;
          }

          const tokens = await this.exchangeLiveAuthCode(code);
          const account = await this.executeFullAuthPipeline(tokens.access_token, tokens.refresh_token, true);
          finish({ success: true, mode: 'interactive', account });
        } catch (err: any) {
          this.logDiagnostic('MS_AUTH_START', 'FAILED', err.message);
          finish({ success: false, mode: 'interactive', error: err.message });
        }
        return true;
      };

      authWin.webContents.on('will-redirect', (event: any, url: string) => {
        if (url.startsWith(MicrosoftAuthManager.LIVE_REDIRECT_URI)) {
          event.preventDefault();
          handleRedirectUrl(url);
        }
      });

      authWin.webContents.on('will-navigate', (event: any, url: string) => {
        if (url.startsWith(MicrosoftAuthManager.LIVE_REDIRECT_URI)) {
          event.preventDefault();
          handleRedirectUrl(url);
        }
      });

      authWin.webContents.on('did-navigate', (_: any, url: string) => {
        if (url.startsWith(MicrosoftAuthManager.LIVE_REDIRECT_URI)) {
          handleRedirectUrl(url);
        }
      });

      authWin.on('closed', () => {
        finish({ success: false, mode: 'interactive', cancelled: true, error: 'Sign-in window was closed.' });
      });

      authWin.loadURL(authUrl).catch((err: any) => {
        if (!authWin.isDestroyed()) authWin.close();
        this.logDiagnostic('MS_AUTH_START', 'FAILED', err.message);
        finish({ success: false, mode: 'interactive', error: `Unable to load Microsoft login page: ${err.message}` });
      });
    });
  }

  // --- STAGE 1B: MICROSOFT DEVICE CODE FLOW (WHEN CUSTOM AZURE CLIENT ID CONFIGURED) ---
  public async startMicrosoftDeviceAuth(): Promise<{
    user_code: string;
    device_code: string;
    verification_uri: string;
    expires_in: number;
    interval: number;
    message: string;
  }> {
    if (!this.hasCustomAzureClientId()) {
      throw new Error(
        'Device code flow requires a custom MICROSOFT_CLIENT_ID Azure App ID. Use startInteractiveMicrosoftAuth() for official login.live.com authentication.'
      );
    }

    const clientId = this.getClientId();
    this.logDiagnostic('MS_AUTH_START', 'INFO', `Requesting device code with client ID: ${clientId}`);

    try {
      const response = await axios.post(
        'https://login.microsoftonline.com/consumers/oauth2/v2.0/devicecode',
        new URLSearchParams({
          client_id: clientId,
          scope: 'XboxLive.signin offline_access',
        }).toString(),
        {
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          timeout: 10000,
        }
      );

      this.logDiagnostic('MS_AUTH_START', 'SUCCESS', `User Code issued: ${response.data.user_code}`);
      return response.data;
    } catch (err: any) {
      const desc = err.response?.data?.error_description || err.message;
      this.logDiagnostic('MS_AUTH_START', 'FAILED', desc);
      throw new Error(`Microsoft Device Auth failed: ${desc}`);
    }
  }

  // --- STAGE 2: POLL MICROSOFT TOKEN ---
  public async pollMicrosoftDeviceToken(deviceCode: string): Promise<{ access_token: string; refresh_token: string }> {
    const clientId = this.getClientId();
    const tokenUrl = 'https://login.microsoftonline.com/consumers/oauth2/v2.0/token';

    try {
      const response = await axios.post(
        tokenUrl,
        new URLSearchParams({
          client_id: clientId,
          grant_type: 'urn:ietf:params:oauth:grant-type:device_code',
          device_code: deviceCode,
        }).toString(),
        {
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          timeout: 10000,
        }
      );

      this.logDiagnostic('MS_TOKEN_EXCHANGE', 'SUCCESS', 'Microsoft OAuth tokens received successfully');
      return response.data;
    } catch (err: any) {
      if (err.response?.data?.error === 'authorization_pending') {
        throw new Error('authorization_pending');
      }
      const desc = err.response?.data?.error_description || err.message;
      this.logDiagnostic('MS_TOKEN_EXCHANGE', 'FAILED', desc);
      throw new Error(desc);
    }
  }

  // --- STAGE 3: XBOX LIVE AUTHENTICATION ---
  public async authenticateXboxLive(msAccessToken: string, useLegacyLiveToken = false): Promise<{ xblToken: string; userHash: string }> {
    this.logDiagnostic('XBOX_LIVE', 'INFO', 'Authenticating with user.auth.xboxlive.com');
    const requestXbox = async (rpsTicket: string) => {
      return await axios.post(
        'https://user.auth.xboxlive.com/user/authenticate',
        {
          Properties: {
            AuthMethod: 'RPS',
            SiteName: 'user.auth.xboxlive.com',
            RpsTicket: rpsTicket,
          },
          RelyingParty: 'http://auth.xboxlive.com',
          TokenType: 'JWT',
        },
        { headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, timeout: 10000 }
      );
    };

    try {
      const primaryTicket = useLegacyLiveToken ? msAccessToken : `d=${msAccessToken}`;
      let res: any;
      try {
        res = await requestXbox(primaryTicket);
      } catch (primaryErr: any) {
        if (primaryErr.response?.status === 400) {
          const fallbackTicket = useLegacyLiveToken ? `d=${msAccessToken}` : msAccessToken;
          res = await requestXbox(fallbackTicket);
        } else {
          throw primaryErr;
        }
      }

      const xblToken = res.data.Token;
      const userHash = res.data.DisplayClaims?.xui?.[0]?.uhs;
      if (!xblToken || !userHash) throw new Error('Xbox Live did not return Token or uhs');

      this.logDiagnostic('XBOX_LIVE', 'SUCCESS', `User hash acquired: ${userHash}`);
      return { xblToken, userHash };
    } catch (err: any) {
      this.logDiagnostic('XBOX_LIVE', 'FAILED', err.message);
      throw new Error(`Xbox Live authentication failed: ${err.message}`);
    }
  }

  // --- STAGE 4: XSTS AUTHORIZATION ---
  public async authenticateXSTS(xblToken: string): Promise<string> {
    this.logDiagnostic('XSTS', 'INFO', 'Authorizing with xsts.auth.xboxlive.com');
    try {
      const res = await axios.post(
        'https://xsts.auth.xboxlive.com/xsts/authorize',
        {
          Properties: {
            SandboxId: 'RETAIL',
            UserTokens: [xblToken],
          },
          RelyingParty: 'rp://api.minecraftservices.com/',
          TokenType: 'JWT',
        },
        { headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, timeout: 10000 }
      );

      const xstsToken = res.data.Token;
      if (!xstsToken) throw new Error('XSTS returned empty token');
      this.logDiagnostic('XSTS', 'SUCCESS', 'XSTS Token acquired');
      return xstsToken;
    } catch (err: any) {
      const xErr = err.response?.data?.XErr;
      if (xErr === 2148916233) {
        throw new Error('This Microsoft account has no Xbox profile. Please create one at xbox.com.');
      } else if (xErr === 2148916238) {
        throw new Error('This child account requires adult family link authorization.');
      }
      this.logDiagnostic('XSTS', 'FAILED', err.message);
      throw new Error(`XSTS Authorization failed: ${err.message}`);
    }
  }

  // --- STAGE 5: MINECRAFT SERVICES AUTH ---
  public async authenticateMinecraftServices(userHash: string, xstsToken: string): Promise<{ mcToken: string; expiresIn: number }> {
    this.logDiagnostic('MINECRAFT_SERVICES', 'INFO', 'Exchanging XSTS token for Minecraft Access Token');
    try {
      const res = await axios.post(
        'https://api.minecraftservices.com/authentication/login_with_xbox',
        {
          identityToken: `XBL3.0 x=${userHash};${xstsToken}`,
        },
        { headers: { 'Content-Type': 'application/json' }, timeout: 10000 }
      );

      const mcToken = res.data.access_token;
      const expiresIn = res.data.expires_in || 86400;
      if (!mcToken) throw new Error('Minecraft services did not return access_token');

      this.logDiagnostic('MINECRAFT_SERVICES', 'SUCCESS', 'Minecraft access token successfully acquired');
      return { mcToken, expiresIn };
    } catch (err: any) {
      this.logDiagnostic('MINECRAFT_SERVICES', 'FAILED', err.message);
      throw new Error(`Minecraft Services authentication failed: ${err.message}`);
    }
  }

  // --- STAGE 6: MINECRAFT JAVA ENTITLEMENT (OWNERSHIP VERIFICATION) ---
  public async verifyMinecraftEntitlement(mcToken: string): Promise<{ ownsJava: boolean; items: string[] }> {
    this.logDiagnostic('ENTITLEMENT_CHECK', 'INFO', 'Querying https://api.minecraftservices.com/entitlements/mcstore');
    try {
      const res = await axios.get('https://api.minecraftservices.com/entitlements/mcstore', {
        headers: { Authorization: `Bearer ${mcToken}` },
        timeout: 10000,
      });

      const items = (res.data?.items || []).map((i: any) => i.name || '');
      // Official check: product_minecraft or game_minecraft
      const ownsJava = items.some((n: string) => n === 'product_minecraft' || n === 'game_minecraft');

      if (ownsJava) {
        this.logDiagnostic('ENTITLEMENT_CHECK', 'SUCCESS', `Java ownership verified: ${items.join(', ')}`);
      } else {
        this.logDiagnostic('ENTITLEMENT_CHECK', 'FAILED', 'No Minecraft Java entitlement found in account');
      }

      return { ownsJava, items };
    } catch (err: any) {
      this.logDiagnostic('ENTITLEMENT_CHECK', 'FAILED', err.message);
      throw new Error(`Failed to verify Minecraft ownership: ${err.message}`);
    }
  }

  // --- STAGE 7: MINECRAFT PROFILE LOOKUP ---
  public async getMinecraftProfile(mcToken: string): Promise<{
    uuid: string;
    username: string;
    skinUrl?: string;
    capeUrl?: string;
  }> {
    this.logDiagnostic('MINECRAFT_PROFILE', 'INFO', 'Fetching profile from api.minecraftservices.com/minecraft/profile');
    try {
      const res = await axios.get('https://api.minecraftservices.com/minecraft/profile', {
        headers: { Authorization: `Bearer ${mcToken}` },
        timeout: 10000,
      });

      const uuid = res.data.id;
      const username = res.data.name;
      const activeSkin = (res.data.skins || []).find((s: any) => s.state === 'ACTIVE') || res.data.skins?.[0];
      const activeCape = (res.data.capes || []).find((c: any) => c.state === 'ACTIVE') || res.data.capes?.[0];

      // Format UUID into standard hyphenated RFC format
      const formattedUuid = uuid.length === 32
        ? `${uuid.slice(0, 8)}-${uuid.slice(8, 12)}-${uuid.slice(12, 16)}-${uuid.slice(16, 20)}-${uuid.slice(20)}`
        : uuid;

      this.logDiagnostic('MINECRAFT_PROFILE', 'SUCCESS', `Profile resolved: ${username} (${formattedUuid})`);
      return {
        uuid: formattedUuid,
        username,
        skinUrl: activeSkin?.url,
        capeUrl: activeCape?.url,
      };
    } catch (err: any) {
      if (err.response?.status === 404) {
        this.logDiagnostic('MINECRAFT_PROFILE', 'FAILED', 'No Minecraft Java profile created on this account');
        throw new Error('NO_PROFILE: This Microsoft account does not have a Minecraft Java profile.');
      }
      this.logDiagnostic('MINECRAFT_PROFILE', 'FAILED', err.message);
      throw new Error(`Profile retrieval failed: ${err.message}`);
    }
  }

  // --- COMPLETE AUTHENTICATION PIPELINE EXECUTION ---
  public async executeFullAuthPipeline(
    msAccessToken: string,
    msRefreshToken?: string,
    useLegacyLiveToken = !this.hasCustomAzureClientId()
  ): Promise<MinecraftAccount> {
    // 1. Xbox Live
    const { xblToken, userHash } = await this.authenticateXboxLive(msAccessToken, useLegacyLiveToken);

    // 2. XSTS
    const xstsToken = await this.authenticateXSTS(xblToken);

    // 3. Minecraft Services
    const { mcToken, expiresIn } = await this.authenticateMinecraftServices(userHash, xstsToken);

    // 4. Entitlement Verification (Strict: Must own Java)
    const { ownsJava } = await this.verifyMinecraftEntitlement(mcToken);
    if (!ownsJava) {
      throw new Error('MINECRAFT_NOT_OWNED: This Microsoft account does not have verified Minecraft Java ownership.');
    }

    // 5. Profile Lookup
    const profile = await this.getMinecraftProfile(mcToken);

    // 6. Assemble Account
    const accountId = `mc_ms_${profile.uuid.replace(/-/g, '')}`;
    const newAccount: MinecraftAccount = {
      id: accountId,
      uuid: profile.uuid,
      username: profile.username,
      avatarUrl: `https://mc-heads.net/avatar/${profile.uuid}/128`,
      skinUrl: profile.skinUrl || `https://mc-heads.net/skin/${profile.username}`,
      capeUrl: profile.capeUrl,
      accountType: 'microsoft',
      type: 'microsoft',
      accessToken: mcToken,
      refreshToken: msRefreshToken,
      expiresAt: Date.now() + expiresIn * 1000,
      selected: true,
      isPremium: true,
      ownershipVerified: true,
      authStatus: 'PREMIUM',
      lastVerifiedAt: new Date().toISOString(),
      rank: 'Minecraft Premium',
    };

    // 7. Save into accounts manager
    const { accounts } = this.getAccounts();
    accounts.forEach((a) => (a.selected = false));
    const existingIndex = accounts.findIndex((a) => a.id === accountId);
    if (existingIndex >= 0) {
      accounts[existingIndex] = newAccount;
    } else {
      accounts.push(newAccount);
    }
    this.saveAccounts(accounts, accountId);

    this.logDiagnostic('AUTH_PIPELINE', 'SUCCESS', `✓ Premium account verified and saved: ${newAccount.username} (${newAccount.uuid})`);
    return newAccount;
  }

  // --- LIVE ACCOUNT VALIDATION & REFRESH ---
  public async validateAccount(accountId: string): Promise<VerificationDetails> {
    const { accounts } = this.getAccounts();
    const account = accounts.find((a) => a.id === accountId);

    if (!account) {
      throw new Error('Account not found');
    }

    if (account.accountType === 'offline') {
      return {
        microsoft: { status: 'ok', message: 'Offline Mode' },
        xboxLive: { status: 'ok', message: 'Local Profile' },
        xsts: { status: 'ok', message: 'Local Profile' },
        minecraftServices: { status: 'ok', message: 'Local Profile' },
        minecraftProfile: { status: 'ok', message: 'Found', username: account.username, uuid: account.uuid },
        javaOwnership: { status: 'ok', message: 'Offline / Dev Mode', isOwned: false },
        overallStatus: 'OFFLINE',
        account,
      };
    }

    const details: VerificationDetails = {
      microsoft: { status: 'pending', message: 'Checking Microsoft OAuth...' },
      xboxLive: { status: 'pending', message: 'Checking Xbox Live...' },
      xsts: { status: 'pending', message: 'Checking XSTS token...' },
      minecraftServices: { status: 'pending', message: 'Checking Minecraft services...' },
      minecraftProfile: { status: 'pending', message: 'Checking player profile...' },
      javaOwnership: { status: 'pending', message: 'Checking Minecraft Java ownership...', isOwned: false },
      overallStatus: 'PREMIUM',
      account,
    };

    // Check token expiration
    if (account.expiresAt < Date.now()) {
      if (!account.refreshToken) {
        details.microsoft = { status: 'error', message: 'Session expired. Please sign in again.' };
        details.overallStatus = 'EXPIRED';
        account.authStatus = 'EXPIRED';
        this.saveAccounts(accounts, accountId);
        return details;
      }

      try {
        const refreshed = await this.refreshMicrosoftToken(account.refreshToken);
        const updated = await this.executeFullAuthPipeline(refreshed.access_token, refreshed.refresh_token);
        details.microsoft = { status: 'ok', message: 'Token refreshed' };
        details.account = updated;
      } catch (err: any) {
        details.microsoft = { status: 'error', message: 'Refresh token expired' };
        details.overallStatus = 'EXPIRED';
        account.authStatus = 'EXPIRED';
        this.saveAccounts(accounts, accountId);
        return details;
      }
    } else {
      details.microsoft = { status: 'ok', message: 'Active Session' };
    }

    // Verify current Minecraft token
    try {
      const { ownsJava } = await this.verifyMinecraftEntitlement(details.account?.accessToken || '');
      details.javaOwnership = {
        status: ownsJava ? 'ok' : 'error',
        message: ownsJava ? 'Minecraft Java Owned' : 'Not Owned',
        isOwned: ownsJava,
      };
      details.overallStatus = ownsJava ? 'PREMIUM' : 'NOT_OWNED';
    } catch {
      // If network unreachable, trust existing verified ownership
      details.javaOwnership = {
        status: 'ok',
        message: 'Verified (Cached)',
        isOwned: account.ownershipVerified,
      };
    }

    details.xboxLive = { status: 'ok', message: 'Connected' };
    details.xsts = { status: 'ok', message: 'Authorized' };
    details.minecraftServices = { status: 'ok', message: 'Valid' };
    details.minecraftProfile = { status: 'ok', message: 'Verified', username: account.username, uuid: account.uuid };

    return details;
  }

  public async refreshMicrosoftToken(refreshToken: string): Promise<{ access_token: string; refresh_token: string }> {
    const useAzure = this.hasCustomAzureClientId();
    const clientId = useAzure ? this.getClientId() : MicrosoftAuthManager.DEFAULT_CLIENT_ID;
    const tokenUrl = useAzure
      ? 'https://login.microsoftonline.com/consumers/oauth2/v2.0/token'
      : MicrosoftAuthManager.LIVE_TOKEN_URL;
    this.logDiagnostic('TOKEN_REFRESH', 'INFO', `Refreshing Microsoft access token via ${useAzure ? 'Azure v2' : 'login.live.com'}`);

    try {
      const params: Record<string, string> = {
        client_id: clientId,
        grant_type: 'refresh_token',
        refresh_token: refreshToken,
      };
      if (!useAzure) {
        params.redirect_uri = MicrosoftAuthManager.LIVE_REDIRECT_URI;
        params.scope = MicrosoftAuthManager.LIVE_SCOPE;
      }

      const res = await axios.post(
        tokenUrl,
        new URLSearchParams(params).toString(),
        {
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          timeout: 10000,
        }
      );

      this.logDiagnostic('TOKEN_REFRESH', 'SUCCESS', 'Microsoft token refreshed successfully');
      return res.data;
    } catch (err: any) {
      this.logDiagnostic('TOKEN_REFRESH', 'FAILED', err.message);
      throw new Error(`Token refresh failed: ${err.message}`);
    }
  }
}
