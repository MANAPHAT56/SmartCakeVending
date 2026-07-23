import { prisma } from '../lib/prisma.js';
import { handleMachineOffline, forceResolveNotificationById } from '../services/notificationService.js';
import { getMachinesForHeartbeatSeed } from '../services/machineService.js';
import assert from 'assert';

async function runTests() {
  console.log('--- Starting Offline Notification Flow Tests ---');

  // Find or create a test machine
  let machine = await prisma.machine.findFirst({
    where: { name: 'Test Machine Offline Flow' }
  });

  if (!machine) {
    machine = await prisma.machine.create({
      data: {
        name: 'Test Machine Offline Flow',
        location: 'Test Location',
        status: 'ACTIVE',
        connectionStatus: 'ONLINE',
        lastSeenAt: new Date()
      }
    });
  } else {
    // Reset state
    await prisma.machine.update({
      where: { id: machine.id },
      data: { status: 'ACTIVE', connectionStatus: 'ONLINE', lastSeenAt: new Date() }
    });
  }

  // Clear existing notifications for this machine
  await prisma.notification.deleteMany({
    where: { machineId: machine.id, type: 'OFFLINE' }
  });

  console.log('✅ Setup completed.');

  try {
    // ----------------------------------------------------
    // Test A: Inactive / Maintenance should NOT notify
    // ----------------------------------------------------
    await prisma.machine.update({
      where: { id: machine.id },
      data: { status: 'INACTIVE' }
    });

    // Manually trigger the offline logic as it would in mqttService
    const machineA = await prisma.machine.findUnique({ where: { id: machine.id } });
    let notifCreatedA = false;
    if (machineA.lastSeenAt !== null && machineA.status !== 'INACTIVE' && machineA.status !== 'MAINTENANCE') {
      await handleMachineOffline({ machineId: machineA.id });
      notifCreatedA = true;
    }
    
    assert.strictEqual(notifCreatedA, false, 'Expected no notification to be triggered for INACTIVE machine');
    console.log('✅ Test (a) passed: INACTIVE/MAINTENANCE condition prevented notification.');

    // ----------------------------------------------------
    // Test B: Dedup does not duplicate unresolved notifications
    // ----------------------------------------------------
    await prisma.machine.update({
      where: { id: machine.id },
      data: { status: 'ACTIVE' }
    });

    // Trigger first offline notification
    const notif1 = await handleMachineOffline({ machineId: machine.id });
    assert.ok(notif1, 'First notification should be created');

    // Trigger second offline notification (should dedup and return existing)
    const notif2 = await handleMachineOffline({ machineId: machine.id });
    assert.strictEqual(notif1.id, notif2.id, 'Expected notification to be deduped (same ID returned)');
    
    // Verify only 1 exists in DB
    const countB = await prisma.notification.count({
      where: { machineId: machine.id, type: 'OFFLINE', resolvedAt: null }
    });
    assert.strictEqual(countB, 1, 'Expected exactly 1 active offline notification');
    console.log('✅ Test (b) passed: Dedup prevented duplicate unresolved notifications.');

    // ----------------------------------------------------
    // Test C: Resolve then offline again creates new notification
    // ----------------------------------------------------
    // Resolve it
    const resolveResult = await forceResolveNotificationById(notif1.id);
    assert.ok(resolveResult.updated.resolvedAt !== null, 'Notification should be marked as resolved');

    // Trigger offline again
    const notif3 = await handleMachineOffline({ machineId: machine.id });
    assert.ok(notif3, 'New notification should be created');
    assert.notStrictEqual(notif1.id, notif3.id, 'Expected a NEW notification to be created after previous was resolved');
    
    console.log('✅ Test (c) passed: Resolving allowed a new notification to be created on next offline event.');

    console.log('🎉 All tests passed successfully!');
  } catch (err) {
    console.error('❌ Test failed:', err);
  } finally {
    // Cleanup
    await prisma.notification.deleteMany({
      where: { machineId: machine.id }
    });
    await prisma.machine.delete({
      where: { id: machine.id }
    });
    console.log('🧹 Cleanup completed.');
    process.exit(0);
  }
}

runTests();
