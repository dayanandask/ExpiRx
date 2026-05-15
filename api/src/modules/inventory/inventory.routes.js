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
      const medicine = await prisma.medicine.create({
        data: {
          ...data,
          pharmacyId
        }
      });
      return medicine;
    } catch (error) {
      return reply.status(400).send(error);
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
