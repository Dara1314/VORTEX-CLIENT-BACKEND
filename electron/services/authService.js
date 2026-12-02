"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AuthService = void 0;
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const otplib_1 = require("otplib");
const JWT_SECRET = process.env.VORTEX_JWT_SECRET || 'vortex_jwt_secret_dev_2026';
class AuthService {
    db;
    logger;
    constructor(db, logger) {
        this.db = db;
        this.logger = logger;
    }
    async register(username, email, password) {
        const existing = this.db.queryOne('SELECT id FROM users WHERE username = ? OR email = ?', [username, email]);
        if (existing) {
            throw new Error('A user with that username or email already exists.');
        }
        if (password.length < 8) {
            throw new Error('Password must be at least 8 characters.');
        }
        const userId = `usr_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
        const passwordHash = bcryptjs_1.default.hashSync(password, 10);
        const now = new Date().toISOString();
        this.db.run(`INSERT INTO users (id, username, email, password_hash, role, coin_balance, mfa_enabled, created_at, updated_at)
       VALUES (?, ?, ?, ?, 'user', 5000, 0, ?, ?)`, [userId, username, email, passwordHash, now, now]);
        // Initial coin balance
        this.db.run(`INSERT INTO coin_balances (user_id, balance, updated_at) VALUES (?, 5000, ?)`, [userId, now]);
        this.db.run(`INSERT INTO coin_transactions (id, user_id, amount, balance_after, type, description, created_at)
       VALUES (?, ?, 5000, 5000, 'credit', 'Welcome Bonus Coins', ?)`, [`tx_${Date.now()}`, userId, now]);
        this.logger.log('auth', `User registered: ${username} (${email})`, { userId });
        const token = this.generateToken(userId);
        this.createSession(userId, token);
        const user = this.getUserById(userId);
        return { user, token };
    }
    async login(usernameOrEmail, password, mfaToken) {
        const userRow = this.db.queryOne('SELECT * FROM users WHERE username = ? OR email = ?', [usernameOrEmail, usernameOrEmail]);
        if (!userRow) {
            this.logger.log('auth', `Failed login attempt for: ${usernameOrEmail}`);
            throw new Error('Invalid credentials');
        }
        const isValidPassword = bcryptjs_1.default.compareSync(password, userRow.password_hash);
        if (!isValidPassword) {
            this.logger.log('auth', `Invalid password for user: ${userRow.username}`);
            throw new Error('Invalid credentials');
        }
        if (userRow.mfa_enabled === 1) {
            if (!mfaToken) {
                return {
                    user: this.mapUserDTO(userRow),
                    token: '',
                    requiresMfa: true,
                };
            }
            const verified = otplib_1.authenticator.check(mfaToken, userRow.mfa_secret || '');
            if (!verified) {
                throw new Error('Invalid two-factor authentication code');
            }
        }
        const token = this.generateToken(userRow.id);
        this.createSession(userRow.id, token);
        this.logger.log('auth', `User logged in: ${userRow.username}`);
        return {
            user: this.mapUserDTO(userRow),
            token,
        };
    }
    getUserById(userId) {
        const row = this.db.queryOne('SELECT * FROM users WHERE id = ?', [userId]);
        return row ? this.mapUserDTO(row) : null;
    }
    verifyToken(token) {
        try {
            const decoded = jsonwebtoken_1.default.verify(token, JWT_SECRET);
            const session = this.db.queryOne('SELECT * FROM sessions WHERE token = ?', [token]);
            if (!session || session.expires_at < Date.now()) {
                return null;
            }
            return this.getUserById(decoded.userId);
        }
        catch {
            return null;
        }
    }
    logout(token) {
        this.db.run('DELETE FROM sessions WHERE token = ?', [token]);
        this.logger.log('auth', 'Session terminated via logout');
    }
    getActiveSessions(userId) {
        return this.db.query('SELECT * FROM sessions WHERE user_id = ? ORDER BY created_at DESC', [userId]);
    }
    terminateOtherSessions(userId, currentToken) {
        this.db.run('DELETE FROM sessions WHERE user_id = ? AND token != ?', [userId, currentToken]);
    }
    enableMfa(userId) {
        const user = this.getUserById(userId);
        if (!user)
            throw new Error('User not found');
        const secret = otplib_1.authenticator.generateSecret();
        const otpauth = otplib_1.authenticator.keyuri(user.email, 'VORTEX CLIENT', secret);
        this.db.run('UPDATE users SET mfa_secret = ? WHERE id = ?', [secret, userId]);
        return { secret, otpauth };
    }
    verifyAndConfirmMfa(userId, token) {
        const row = this.db.queryOne('SELECT mfa_secret FROM users WHERE id = ?', [userId]);
        if (!row || !row.mfa_secret)
            throw new Error('No MFA setup in progress');
        const isValid = otplib_1.authenticator.check(token, row.mfa_secret);
        if (isValid) {
            this.db.run('UPDATE users SET mfa_enabled = 1 WHERE id = ?', [userId]);
            this.logger.log('auth', `MFA enabled for user: ${userId}`);
            return true;
        }
        return false;
    }
    disableMfa(userId) {
        this.db.run('UPDATE users SET mfa_enabled = 0, mfa_secret = NULL WHERE id = ?', [userId]);
        this.logger.log('auth', `MFA disabled for user: ${userId}`);
    }
    changePassword(userId, oldPass, newPass) {
        const row = this.db.queryOne('SELECT password_hash FROM users WHERE id = ?', [userId]);
        if (!row)
            throw new Error('User not found');
        if (!bcryptjs_1.default.compareSync(oldPass, row.password_hash)) {
            throw new Error('Current password is incorrect');
        }
        if (newPass.length < 8) {
            throw new Error('New password must be at least 8 characters');
        }
        const newHash = bcryptjs_1.default.hashSync(newPass, 10);
        this.db.run('UPDATE users SET password_hash = ?, updated_at = ? WHERE id = ?', [newHash, new Date().toISOString(), userId]);
        this.logger.log('auth', `Password changed for user: ${userId}`);
    }
    generateToken(userId) {
        return jsonwebtoken_1.default.sign({ userId, nonce: `${Date.now()}_${Math.random()}` }, JWT_SECRET, { expiresIn: '7d' });
    }
    createSession(userId, token) {
        const sessionId = `sess_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
        const expiresAt = Date.now() + 7 * 24 * 60 * 60 * 1000;
        this.db.run(`INSERT INTO sessions (id, user_id, token, ip_address, user_agent, expires_at, created_at)
       VALUES (?, ?, ?, '127.0.0.1', 'VortexClient/1.0.0', ?, ?)`, [sessionId, userId, token, expiresAt, new Date().toISOString()]);
    }
    mapUserDTO(row) {
        // Get latest coin balance from coin_balances table
        const balanceRow = this.db.queryOne('SELECT balance FROM coin_balances WHERE user_id = ?', [row.id]);
        const balance = balanceRow ? balanceRow.balance : row.coin_balance;
        return {
            id: row.id,
            username: row.username,
            email: row.email,
            role: row.role,
            coinBalance: balance,
            mfaEnabled: row.mfa_enabled === 1,
            createdAt: row.created_at,
        };
    }
}
exports.AuthService = AuthService;
