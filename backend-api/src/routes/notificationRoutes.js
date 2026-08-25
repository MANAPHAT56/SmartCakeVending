import express from 'express';
import {
  listNotifications,
  getNotification,
  markRead,
  markOutOfStockItemRead,
  markAllOutOfStockItemsRead,
  completeOutOfStockItem,
  completeAllOutOfStockItemsController,
  markAllRead,
  resolveNotif,
} from '../controllers/notificationController.js';

const router = express.Router();

// ⚠️  /read-all ต้องอยู่เหนือ /:id
// มิฉะนั้น Express จะตีความ "read-all" เป็น :id แทน
router.patch('/read-all', markAllRead);
router.patch('/:id/resolve', resolveNotif);
router.get('/',        listNotifications);
router.get('/:id',     getNotification);
router.patch('/:id/items/read-all', markAllOutOfStockItemsRead);
router.patch('/:id/items/complete-all', completeAllOutOfStockItemsController);
router.patch('/:id/items/:itemId/read', markOutOfStockItemRead);
router.patch('/:id/items/:itemId/complete', completeOutOfStockItem);
router.patch('/:id/read', markRead);

export default router;
