import { z } from 'zod';

const createListingSchema = z.object({
  medicineId: z.string(),
  discountPrice: z.number().positive(),
  quantity: z.number().int().positive()
});

const buyListingSchema = z.object({
  quantity: z.number().int().positive()
});

export default async function marketplaceRoutes(fastify, options) {
  const { prisma } = fastify;

  // Add authentication preHandler hook
  fastify.addHook('preHandler', async (request, reply) => {
    try {
      await request.jwtVerify();
    } catch (err) {
      return reply.status(401).send({ error: 'Unauthorized' });
    }
  });

  // GET ACTIVE MARKETPLACE LISTINGS (localized by buyer's city, excluding own)
  fastify.get('/', async (request, reply) => {
    const { pharmacyId } = request.user;

    try {
      // Find the current buyer's pharmacy details to get their city
      const buyerPharmacy = await prisma.pharmacy.findUnique({
        where: { id: pharmacyId }
      });

      const buyerCity = buyerPharmacy?.city || '';

      // Query active listings from other pharmacies
      const listings = await prisma.listing.findMany({
        where: {
          status: 'ACTIVE',
          sellerId: { not: pharmacyId },
          quantity: { gt: 0 }
        },
        include: {
          medicine: true,
          seller: {
            select: {
              name: true,
              city: true,
              address: true
            }
          }
        },
        orderBy: [
          // Sort by proximity (matching city first), then by creation date
          { createdAt: 'desc' }
        ]
      });

      // Simple localization relevance sort: matching city comes first
      const sortedListings = listings.sort((a, b) => {
        const aCityMatch = a.seller.city.toLowerCase() === buyerCity.toLowerCase() ? 1 : 0;
        const bCityMatch = b.seller.city.toLowerCase() === buyerCity.toLowerCase() ? 1 : 0;
        return bCityMatch - aCityMatch;
      });

      return sortedListings;
    } catch (error) {
      fastify.log.error(error);
      return reply.status(500).send({ error: 'Failed to retrieve marketplace listings' });
    }
  });

  // GET OWN ACTIVE LISTINGS
  fastify.get('/my-listings', async (request, reply) => {
    const { pharmacyId } = request.user;

    try {
      const myListings = await prisma.listing.findMany({
        where: {
          sellerId: pharmacyId
        },
        include: {
          medicine: true
        },
        orderBy: {
          createdAt: 'desc'
        }
      });
      return myListings;
    } catch (error) {
      return reply.status(500).send({ error: 'Failed to fetch your listings' });
    }
  });

  // CREATE NEW LISTING
  fastify.post('/list', async (request, reply) => {
    const { pharmacyId } = request.user;

    try {
      const data = createListingSchema.parse(request.body);

      // Verify the medicine exists and belongs to this pharmacy
      const medicine = await prisma.medicine.findFirst({
        where: {
          id: data.medicineId,
          pharmacyId
        }
      });

      if (!medicine) {
        return reply.status(404).send({ error: 'Medicine not found or unauthorized' });
      }

      if (medicine.quantity < data.quantity) {
        return reply.status(400).send({ error: 'Insufficient quantity in inventory to list' });
      }

      // Create listing
      const listing = await prisma.listing.create({
        data: {
          medicineId: data.medicineId,
          sellerId: pharmacyId,
          discountPrice: data.discountPrice,
          quantity: data.quantity,
          status: 'ACTIVE'
        },
        include: {
          medicine: true
        }
      });

      return { success: true, listing };
    } catch (error) {
      if (error instanceof z.ZodError) {
        return reply.status(400).send(error.errors);
      }
      fastify.log.error(error);
      return reply.status(500).send({ error: 'Failed to create listing' });
    }
  });

  // BUY / TRANSACT LISTING (Liquidation & Stock migration)
  fastify.post('/buy/:id', async (request, reply) => {
    const { pharmacyId: buyerId } = request.user;
    const { id } = request.params; // listingId

    try {
      const { quantity } = buyListingSchema.parse(request.body);

      // Perform transaction in database transaction block
      const result = await prisma.$transaction(async (tx) => {
        // 1. Fetch listing details
        const listing = await tx.listing.findUnique({
          where: { id },
          include: { medicine: true }
        });

        if (!listing || listing.status !== 'ACTIVE') {
          throw new Error('Listing is no longer active or does not exist');
        }

        if (listing.quantity < quantity) {
          throw new Error('Requested quantity exceeds available stock');
        }

        if (listing.sellerId === buyerId) {
          throw new Error('You cannot buy your own listings');
        }

        const totalAmount = listing.discountPrice * quantity;

        // 2. Decrement quantity from seller's original inventory medicine record
        const updatedSellerMedicine = await tx.medicine.update({
          where: { id: listing.medicineId },
          data: {
            quantity: {
              decrement: quantity
            }
          }
        });

        // 3. Create or Update buyer's inventory with this batch! (Circular Stock Refilling)
        let buyerMedicine = await tx.medicine.findFirst({
          where: {
            batchNumber: listing.medicine.batchNumber,
            pharmacyId: buyerId
          }
        });

        if (buyerMedicine) {
          // If buyer already has this batch, increment the quantity
          buyerMedicine = await tx.medicine.update({
            where: { id: buyerMedicine.id },
            data: {
              quantity: {
                increment: quantity
              }
            }
          });
        } else {
          // If buyer does NOT have this batch, create a new record in their inventory
          buyerMedicine = await tx.medicine.create({
            data: {
              name: listing.medicine.name,
              manufacturer: listing.medicine.manufacturer,
              batchNumber: listing.medicine.batchNumber,
              expiryDate: listing.medicine.expiryDate,
              quantity: quantity,
              unit: listing.medicine.unit,
              price: listing.medicine.price, // Keep original retail price reference
              pharmacyId: buyerId
            }
          });
        }

        // 4. Update the marketplace listing quantity remaining
        const newListingQty = listing.quantity - quantity;
        const updatedListing = await tx.listing.update({
          where: { id },
          data: {
            quantity: newListingQty,
            status: newListingQty === 0 ? 'SOLD' : 'ACTIVE'
          }
        });

        // 5. Log the B2B Order settlement
        const order = await tx.order.create({
          data: {
            listingId: id,
            buyerId,
            sellerId: listing.sellerId,
            quantity,
            totalAmount,
            status: 'DELIVERED' // auto-completed for simplified local settlement
          }
        });

        // 6. Create a transactional alert for the seller notifying them of liquidation!
        await tx.alert.create({
          data: {
            pharmacyId: listing.sellerId,
            type: 'LIQUIDATION_SUCCESS',
            message: `Congratulations! ${quantity} units of ${listing.medicine.name} (Batch: ${listing.medicine.batchNumber}) have been liquidated on the marketplace for ₹${totalAmount}!`
          }
        });

        return { order, updatedListing, buyerMedicine };
      });

      return { success: true, message: 'Stock liquidated successfully!', details: result };
    } catch (error) {
      fastify.log.error(error);
      return reply.status(400).send({ error: error.message || 'Transaction failed' });
    }
  });

  // DELIST / CANCEL LISTING
  fastify.delete('/list/:id', async (request, reply) => {
    const { id } = request.params;
    const { pharmacyId } = request.user;

    try {
      const listing = await prisma.listing.findUnique({
        where: { id }
      });

      if (!listing || listing.sellerId !== pharmacyId) {
        return reply.status(404).send({ error: 'Listing not found or unauthorized' });
      }

      await prisma.listing.update({
        where: { id },
        data: {
          status: 'CANCELLED'
        }
      });

      return { success: true, message: 'Listing cancelled successfully' };
    } catch (error) {
      return reply.status(500).send({ error: 'Failed to cancel listing' });
    }
  });
}
