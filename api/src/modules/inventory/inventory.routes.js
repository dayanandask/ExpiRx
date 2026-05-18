import { z } from 'zod';

const medicineSchema = z.object({
  name: z.string(),
  manufacturer: z.string(),
  batchNumber: z.string(),
  expiryDate: z.string().transform((val) => new Date(val)),
  quantity: z.number().int().min(1),
  unit: z.string(),
  price: z.number().min(0)
});

export default async function inventoryRoutes(fastify, options) {
  const { prisma } = fastify;

  // Add Auth Hook to this module
  fastify.addHook('onRequest', async (request, reply) => {
    try {
      await request.jwtVerify();
    } catch (err) {
      reply.send(err);
    }
  });

  // GET ALL INVENTORY
  fastify.get('/', async (request, reply) => {
    const { pharmacyId } = request.user;
    const inventory = await prisma.medicine.findMany({
      where: { pharmacyId },
      orderBy: { expiryDate: 'asc' }
    });
    return inventory;
  });

  // ADD MEDICINE
  fastify.post('/', async (request, reply) => {
    const { pharmacyId } = request.user;
    try {
      const data = medicineSchema.parse(request.body);
      
      // Check for existing medicine with same batch number in this pharmacy
      const existing = await prisma.medicine.findUnique({
        where: {
          batchNumber_pharmacyId: {
            batchNumber: data.batchNumber,
            pharmacyId
          }
        }
      });

      if (existing) {
        return reply.status(409).send({ 
          error: 'Conflict', 
          message: `Medicine with batch number ${data.batchNumber} already exists in your inventory.` 
        });
      }

      const medicine = await prisma.medicine.create({
        data: {
          ...data,
          pharmacyId
        }
      });
      return medicine;
    } catch (error) {
      if (error instanceof z.ZodError) {
        return reply.status(400).send({ error: 'Bad Request', details: error.errors });
      }
      console.error('Error adding medicine:', error);
      return reply.status(500).send({ error: 'Internal Server Error' });
    }
  });

  // DELETE MEDICINE
  fastify.delete('/:id', async (request, reply) => {
    const { id } = request.params;
    const { pharmacyId } = request.user;

    await prisma.medicine.delete({
      where: { id, pharmacyId }
    });

    return { success: true };
  });
}
