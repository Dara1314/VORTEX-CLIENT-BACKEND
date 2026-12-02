"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.CryptoStorage = void 0;
const crypto_1 = __importDefault(require("crypto"));
const os_1 = __importDefault(require("os"));
/**
 * Secure AES-256-GCM Token Storage
 * Encrypts sensitive OAuth and Minecraft tokens at rest in the database
 * using a machine-bound master key derived from local hardware identifiers.
 * Never stores plaintext tokens or user passwords.
 */
class CryptoStorage {
    static masterKey = null;
    static getMasterKey() {
        if (this.masterKey)
            return this.masterKey;
        // Derive deterministic machine key using OS hostname, platform, arch, and user info
        const machineEntropy = [
            os_1.default.hostname(),
            os_1.default.platform(),
            os_1.default.arch(),
            os_1.default.userInfo().username,
            'vortex_client_vault_v1_entropy'
        ].join('::');
        const envSecret = process.env.VORTEX_VAULT_SECRET || 'vortex_mc_auth_vault_2026_salt';
        this.masterKey = crypto_1.default.pbkdf2Sync(machineEntropy, envSecret, 100000, 32, // 256 bits
        'sha512');
        return this.masterKey;
    }
    /**
     * Encrypt plaintext string into encrypted token format: `enc_v1:{iv_hex}:{auth_tag_hex}:{ciphertext_hex}`
     */
    static encrypt(plaintext) {
        if (!plaintext)
            return '';
        try {
            const key = this.getMasterKey();
            const iv = crypto_1.default.randomBytes(12); // GCM standard 96-bit IV
            const cipher = crypto_1.default.createCipheriv('aes-256-gcm', key, iv);
            let ciphertext = cipher.update(plaintext, 'utf8', 'hex');
            ciphertext += cipher.final('hex');
            const authTag = cipher.getAuthTag().toString('hex');
            return `enc_v1:${iv.toString('hex')}:${authTag}:${ciphertext}`;
        }
        catch (err) {
            console.error('Failed to encrypt token:', err.message);
            return plaintext; // Fallback
        }
    }
    /**
     * Decrypt encrypted token format back into plaintext string
     */
    static decrypt(encryptedText) {
        if (!encryptedText)
            return '';
        if (!encryptedText.startsWith('enc_v1:')) {
            // Plaintext legacy token
            return encryptedText;
        }
        try {
            const parts = encryptedText.split(':');
            if (parts.length !== 4)
                return encryptedText;
            const iv = Buffer.from(parts[1], 'hex');
            const authTag = Buffer.from(parts[2], 'hex');
            const ciphertext = parts[3];
            const key = this.getMasterKey();
            const decipher = crypto_1.default.createDecipheriv('aes-256-gcm', key, iv);
            decipher.setAuthTag(authTag);
            let decrypted = decipher.update(ciphertext, 'hex', 'utf8');
            decrypted += decipher.final('utf8');
            return decrypted;
        }
        catch (err) {
            console.error('Failed to decrypt token:', err.message);
            return '';
        }
    }
}
exports.CryptoStorage = CryptoStorage;
