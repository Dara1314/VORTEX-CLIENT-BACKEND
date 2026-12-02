"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.SupportService = void 0;
class SupportService {
    db;
    logger;
    constructor(db, logger) {
        this.db = db;
        this.logger = logger;
    }
    getUserTickets(userId) {
        const tickets = this.db.query('SELECT * FROM support_tickets WHERE user_id = ? ORDER BY updatedAt DESC, createdAt DESC', [userId]);
        return tickets.map(t => {
            const messages = this.db.query('SELECT * FROM support_messages WHERE ticket_id = ? ORDER BY created_at ASC', [t.id]);
            return {
                id: t.id,
                userId: t.user_id,
                subject: t.subject,
                category: t.category,
                status: t.status,
                createdAt: t.created_at,
                updatedAt: t.updated_at,
                messages: messages.map(m => ({
                    id: m.id,
                    sender: m.sender,
                    isAdmin: m.is_admin === 1,
                    text: m.message,
                    timestamp: m.created_at,
                })),
            };
        });
    }
    getAllTickets() {
        const tickets = this.db.query('SELECT * FROM support_tickets ORDER BY updated_at DESC');
        return tickets.map(t => {
            const messages = this.db.query('SELECT * FROM support_messages WHERE ticket_id = ? ORDER BY created_at ASC', [t.id]);
            return {
                id: t.id,
                userId: t.user_id,
                subject: t.subject,
                category: t.category,
                status: t.status,
                createdAt: t.created_at,
                updatedAt: t.updated_at,
                messages: messages.map(m => ({
                    id: m.id,
                    sender: m.sender,
                    isAdmin: m.is_admin === 1,
                    text: m.message,
                    timestamp: m.created_at,
                })),
            };
        });
    }
    createTicket(userId, username, subject, category, initialMessage) {
        const ticketId = `tkt_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
        const now = new Date().toISOString();
        this.db.run(`INSERT INTO support_tickets (id, user_id, subject, category, status, created_at, updated_at)
       VALUES (?, ?, ?, ?, 'Open', ?, ?)`, [ticketId, userId, subject, category, now, now]);
        const messageId = `msg_${Date.now()}`;
        this.db.run(`INSERT INTO support_messages (id, ticket_id, sender, is_admin, message, created_at)
       VALUES (?, ?, ?, 0, ?, ?)`, [messageId, ticketId, username, initialMessage, now]);
        this.logger.log('auth', `User ${userId} created support ticket: ${subject}`);
        return {
            id: ticketId,
            userId,
            subject,
            category,
            status: 'Open',
            createdAt: now,
            updatedAt: now,
            messages: [{
                    id: messageId,
                    sender: username,
                    isAdmin: false,
                    text: initialMessage,
                    timestamp: now,
                }],
        };
    }
    replyToTicket(ticketId, sender, isAdmin, message) {
        const now = new Date().toISOString();
        const messageId = `msg_${Date.now()}`;
        this.db.run(`INSERT INTO support_messages (id, ticket_id, sender, is_admin, message, created_at)
       VALUES (?, ?, ?, ?, ?, ?)`, [messageId, ticketId, sender, isAdmin ? 1 : 0, message, now]);
        const newStatus = isAdmin ? 'Answered' : 'In Progress';
        this.db.run('UPDATE support_tickets SET status = ?, updated_at = ? WHERE id = ?', [newStatus, now, ticketId]);
        this.logger.log('auth', `Reply added to ticket ${ticketId} by ${sender}`);
    }
    closeTicket(ticketId) {
        this.db.run('UPDATE support_tickets SET status = "Closed", updated_at = ? WHERE id = ?', [new Date().toISOString(), ticketId]);
        this.logger.log('auth', `Closed ticket: ${ticketId}`);
    }
}
exports.SupportService = SupportService;
