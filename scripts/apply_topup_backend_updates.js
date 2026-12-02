const fs = require('fs');
const path = require('path');

// 1. Update cutluyPaymentService.js
const paymentServicePath = path.join(__dirname, '../electron/services/cutluyPaymentService.js');
let payService = fs.readFileSync(paymentServicePath, 'utf8');

const targetCode = `this.db.run('UPDATE users SET coin_balance = ?, updated_at = ? WHERE id = ?', [balanceAfter, now, userId]);`;
const replacementCode = `this.db.run('UPDATE users SET coin_balance = ?, updated_at = ? WHERE id = ?', [balanceAfter, now, userId]);
        this.db.run('UPDATE coin_wallets SET balance = ?, total_deposited = total_deposited + ?, updated_at = ? WHERE user_id = ?', [balanceAfter, coinsToAdd, now, userId]);`;

if (payService.includes(targetCode) && !payService.includes('UPDATE coin_wallets SET balance = ?, total_deposited')) {
  payService = payService.replace(targetCode, replacementCode);
  fs.writeFileSync(paymentServicePath, payService, 'utf8');
  console.log('[OK] Patched cutluyPaymentService.js for coin_wallets synchronization.');
} else {
  console.log('[INFO] cutluyPaymentService.js already synchronized or pattern not matched.');
}

// 2. Update ipcHandlers.ts to ensure store:getCoinPackages and full wallet sync
const ipcPath = path.join(__dirname, '../electron/ipcHandlers.ts');
let ipcCode = fs.readFileSync(ipcPath, 'utf8');

// Add store:getCoinPackages if not present
if (!ipcCode.includes("'store:getCoinPackages'")) {
  const targetIpc = `ipcMain.handle('store:getWallet',`;
  const additionIpc = `ipcMain.handle('store:getCoinPackages', () => {
    if (backend.paymentService) {
      try {
        const pkgs = backend.paymentService.getCoinPackages();
        return { success: true, packages: pkgs };
      } catch (err: any) {
        console.warn('Backend getCoinPackages fallback:', err.message);
      }
    }
    const defaultPackages = [
      { id: 'coin_10k', name: '10,000 COIN', coinAmount: 10000, price: 1.50, badge: 'STARTER', popular: false },
      { id: 'coin_25k', name: '25,000 COIN', coinAmount: 25000, price: 3.50, badge: null, popular: false },
      { id: 'coin_50k', name: '50,000 COIN', coinAmount: 50000, price: 6.50, badge: 'MOST POPULAR', popular: true },
      { id: 'coin_100k', name: '100,000 COIN', coinAmount: 100000, price: 12.00, badge: '+15% BONUS', popular: false },
      { id: 'coin_250k', name: '250,000 COIN', coinAmount: 250000, price: 28.00, badge: 'BEST VALUE', popular: true },
      { id: 'coin_500k', name: '500,000 COIN', coinAmount: 500000, price: 50.00, badge: '+40% BONUS', popular: false },
      { id: 'coin_1m', name: '1,000,000 COIN', coinAmount: 1000000, price: 95.00, badge: 'MEGA DEAL', popular: false },
    ];
    return { success: true, packages: defaultPackages };
  });

  ` + targetIpc;

  ipcCode = ipcCode.replace(targetIpc, additionIpc);
}

// Ensure store:confirmPayment updates coin_wallets and coin_balances too
if (ipcCode.includes("backend.db.run('UPDATE users SET coin_balance = coin_balance + ? WHERE id = ?', [coinsToAdd, 'usr_admin_001']);") &&
    !ipcCode.includes("UPDATE coin_wallets SET balance = balance + ?")) {
  ipcCode = ipcCode.replace(
    "backend.db.run('UPDATE users SET coin_balance = coin_balance + ? WHERE id = ?', [coinsToAdd, 'usr_admin_001']);",
    `backend.db.run('UPDATE users SET coin_balance = coin_balance + ? WHERE id = ?', [coinsToAdd, 'usr_admin_001']);
        backend.db.run('UPDATE coin_wallets SET balance = balance + ?, total_deposited = total_deposited + ?, updated_at = ? WHERE user_id = ?', [coinsToAdd, coinsToAdd, new Date().toISOString(), 'usr_admin_001']);
        backend.db.run('UPDATE coin_balances SET balance = balance + ?, updated_at = ? WHERE user_id = ?', [coinsToAdd, new Date().toISOString(), 'usr_admin_001']);`
  );
}

fs.writeFileSync(ipcPath, ipcCode, 'utf8');
console.log('[OK] Patched electron/ipcHandlers.ts for store:getCoinPackages and wallet sync.');
