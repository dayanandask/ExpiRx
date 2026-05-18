export default async function alertRoutes(fastify, options) {
  const { prisma } = fastify;

  fastify.addHook('onRequest', async (request, reply) => {
    try {
      await request.jwtVerify();
    } catch (err) {
      reply.send(err);
    }
  });

  // Get all unread alerts for a pharmacy
  fastify.get('/', async (request, reply) => {
    const { pharmacyId } = request.user;
    
    if (!pharmacyId) {
      return reply.code(400).send({ error: 'User does not belong to a pharmacy' });
    }

    const alerts = await prisma.alert.findMany({
      where: {
        pharmacyId,
        isRead: false
      },
      orderBy: {
        createdAt: 'desc'
      }
    });
    return alerts;
  });

  // Mark an alert as read
  fastify.put('/:id/read', async (request, reply) => {
    const { id } = request.params;
    const { pharmacyId } = request.user;

    try {
      const alert = await prisma.alert.update({
        where: {
          id,
          pharmacyId
        },
        data: {
          isRead: true
        }
      });
      return { success: true, alert };
    } catch (error) {
      return reply.code(404).send({ error: 'Alert not found or unauthorized' });
    }
  });

  // MANUALLY TRIGGER EXPIRY ALERT CHECK (For Testing/Demo)
  fastify.post('/trigger-check', async (request, reply) => {
    // Run the alert logic immediately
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

    let createdCount = 0;

    for (const medicine of expiringMedicines) {
      let type = 'EXPIRY_WARNING';
      let message = '';
      
      if (medicine.expiryDate <= next7Days) {
        message = `${medicine.name} (${medicine.batchNumber}) is expiring in less than 7 days!`;
        type = 'EXPIRY_URGENT';
      } else if (medicine.expiryDate <= next15Days) {
        message = `${medicine.name} (${medicine.batchNumber}) is expiring in less than 15 days.`;
      } else {
        message = `${medicine.name} (${medicine.batchNumber}) is expiring in less than 30 days.`;
      }

      // Check if alert exists
      const existingAlert = await prisma.alert.findFirst({
        where: {
          pharmacyId: medicine.pharmacyId,
          message: message,
          isRead: false
        }
      });

      if (!existingAlert) {
        await prisma.alert.create({
          data: {
            pharmacyId: medicine.pharmacyId,
            type: type,
            message: message,
          }
        });
        createdCount++;
      }
    }

    return { 
      success: true, 
      message: `Expiry check completed manually.`, 
      foundCount: expiringMedicines.length,
      createdAlertsCount: createdCount
    };
  });
}
