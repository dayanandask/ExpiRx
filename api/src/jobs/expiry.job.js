import { Queue, Worker } from 'bullmq';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const redisOptions = {
  host: process.env.REDIS_HOST || 'localhost',
  port: process.env.REDIS_PORT || 6379,
};

// Create a queue for the expiry check
export const expiryQueue = new Queue('expiryCheck', {
  connection: redisOptions,
});

// Create the worker that will process the job
const expiryWorker = new Worker('expiryCheck', async (job) => {
  console.log('Running Expiry Check Job...');
  
  // Calculate thresholds
  const today = new Date();
  const next7Days = new Date(today);
  next7Days.setDate(today.getDate() + 7);
  
  const next15Days = new Date(today);
  next15Days.setDate(today.getDate() + 15);
  
  const next30Days = new Date(today);
  next30Days.setDate(today.getDate() + 30);
  
  // Find medicines expiring within 30 days
  const expiringMedicines = await prisma.medicine.findMany({
    where: {
      expiryDate: {
        lte: next30Days,
        gte: today
      }
    }
  });

  for (const medicine of expiringMedicines) {
    let type = 'EXPIRY_WARNING';
    let message = '';
    
    // Determine the exact urgency message
    if (medicine.expiryDate <= next7Days) {
      message = `${medicine.name} (${medicine.batchNumber}) is expiring in less than 7 days!`;
      type = 'EXPIRY_URGENT';
    } else if (medicine.expiryDate <= next15Days) {
      message = `${medicine.name} (${medicine.batchNumber}) is expiring in less than 15 days.`;
    } else {
      message = `${medicine.name} (${medicine.batchNumber}) is expiring in less than 30 days.`;
    }

    // Check if an alert for this exact medicine and type already exists and isn't read
    const existingAlert = await prisma.alert.findFirst({
      where: {
        pharmacyId: medicine.pharmacyId,
        message: message,
        isRead: false
      }
    });

    // Create alert if it doesn't exist
    if (!existingAlert) {
      await prisma.alert.create({
        data: {
          pharmacyId: medicine.pharmacyId,
          type: type,
          message: message,
        }
      });
      console.log(`Created alert for ${medicine.name}`);
      
      // Here you would trigger Web Push Notifications using web-push library
    }
  }
  
  console.log(`Expiry Check Job Finished: processed ${expiringMedicines.length} items`);
}, {
  connection: redisOptions,
});

export const scheduleExpiryJobs = async () => {
  // Clear old repeatable jobs just in case
  const repeatableJobs = await expiryQueue.getRepeatableJobs();
  for (const job of repeatableJobs) {
    await expiryQueue.removeRepeatableByKey(job.key);
  }

  // Schedule the job to run daily at 8 AM
  await expiryQueue.add('checkExpiries', {}, {
    repeat: {
      pattern: '0 8 * * *' // cron for 8 AM everyday
    }
  });
  
  console.log('Daily expiry check scheduled via BullMQ');
};
