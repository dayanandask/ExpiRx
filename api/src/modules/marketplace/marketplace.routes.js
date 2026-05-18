import { z } from 'zod';
import Razorpay from 'razorpay';

const createListingSchema = z.object({
  medicineId: z.string(),
  discountPrice: z.number().positive(),
  quantity: z.number().int().positive()
});

const buyListingSchema = z.object({
  quantity: z.number().int().positive()
});

// Haversine Geolocation Distance Calculator (KM)
const calculateDistance = (lat1, lon1, lat2, lon2) => {
  const R = 6371; // Radius of the Earth in km
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = 
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * 
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
};

// Coordinate String Parser ("lat,lng")
const parseLocation = (locStr) => {
  if (!locStr) return null;
  const parts = locStr.split(',');
  if (parts.length !== 2) return null;
  const lat = parseFloat(parts[0].trim());
  const lng = parseFloat(parts[1].trim());
  if (isNaN(lat) || isNaN(lng)) return null;
  return { lat, lng };
};

// Initialize Razorpay Client (with safe fallback for mock simulation)
const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID || 'rzp_test_mockKey123',
  key_secret: process.env.RAZORPAY_KEY_SECRET || 'mockSecret123'
});

export default async function marketplaceRoutes(fastify, options) {
  const { prisma } = fastify;

  // Auto-verify PostgreSQL pg_trgm extension & GIN index on startup
  prisma.$executeRawUnsafe('CREATE EXTENSION IF NOT EXISTS pg_trgm;')
    .then(() => {
      fastify.log.info('PostgreSQL pg_trgm fuzzy search extension verified.');
      return prisma.$executeRawUnsafe('CREATE INDEX IF NOT EXISTS medicine_name_trgm_idx ON "Medicine" USING gin (name gin_trgm_ops);');
    })
    .then(() => {
      fastify.log.info('PostgreSQL GIN trigram index on Medicine.name verified.');
    })
    .catch(err => {
      fastify.log.warn(`PostgreSQL pg_trgm initialization skipped: ${err.message}`);
    });

  // Add authentication preHandler hook
  fastify.addHook('preHandler', async (request, reply) => {
    try {
      await request.jwtVerify();
    } catch (err) {
      return reply.status(401).send({ error: 'Unauthorized' });
    }
  });

  // GET ACTIVE MARKETPLACE LISTINGS (localized, search-enabled, radius-filtered)
  fastify.get('/', async (request, reply) => {
    const { pharmacyId } = request.user;
    const { search, radius } = request.query;

    try {
      const buyerPharmacy = await prisma.pharmacy.findUnique({
        where: { id: pharmacyId }
      });

      const buyerCity = buyerPharmacy?.city || '';
      const buyerLoc = parseLocation(buyerPharmacy?.location);
      const radiusKm = radius ? parseFloat(radius) : null;

      let listings;

      if (search && search.trim().length > 0) {
        try {
          const matchingMedicines = await prisma.$queryRawUnsafe(
            `SELECT id FROM "Medicine" WHERE similarity(name, $1) > 0.2 AND "pharmacyId" != $2`,
            search,
            pharmacyId
          );

          const matchingMedicineIds = matchingMedicines.map(m => m.id);

          listings = await prisma.listing.findMany({
            where: {
              status: 'ACTIVE',
              sellerId: { not: pharmacyId },
              quantity: { gt: 0 },
              medicineId: { in: matchingMedicineIds }
            },
            include: {
              medicine: true,
              seller: {
                select: {
                  name: true,
                  city: true,
                  address: true,
                  location: true
                }
              }
            }
          });
        } catch (dbErr) {
          listings = await prisma.listing.findMany({
            where: {
              status: 'ACTIVE',
              sellerId: { not: pharmacyId },
              quantity: { gt: 0 },
              medicine: {
                name: {
                  contains: search,
                  mode: 'insensitive'
                }
              }
            },
            include: {
              medicine: true,
              seller: {
                select: {
                  name: true,
                  city: true,
                  address: true,
                  location: true
                }
              }
            }
          });
        }
      } else {
        listings = await prisma.listing.findMany({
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
                address: true,
                location: true
              }
            }
          }
        });
      }

      let processedListings = listings.map(listing => {
        const sellerLoc = parseLocation(listing.seller.location);
        let distance = null;

        if (buyerLoc && sellerLoc) {
          distance = calculateDistance(buyerLoc.lat, buyerLoc.lng, sellerLoc.lat, sellerLoc.lng);
        }

        return {
          ...listing,
          distance: distance !== null ? parseFloat(distance.toFixed(2)) : null
        };
      });

      if (radiusKm) {
        processedListings = processedListings.filter(l => l.distance !== null && l.distance <= radiusKm);
      }

      const sortedListings = processedListings.sort((a, b) => {
        if (a.distance !== null && b.distance !== null) {
          return a.distance - b.distance;
        }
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

  // GET ALL ACTIVE B2B PURCHASE ORDERS & SALES HISTORY
  fastify.get('/orders', async (request, reply) => {
    const { pharmacyId } = request.user;

    try {
      const orders = await prisma.order.findMany({
        where: {
          OR: [
            { buyerId: pharmacyId },
            { sellerId: pharmacyId }
          ]
        },
        include: {
          listing: {
            include: {
              medicine: true
            }
          },
          buyer: {
            select: { name: true, city: true }
          },
          seller: {
            select: { name: true, city: true }
          }
        },
        orderBy: {
          createdAt: 'desc'
        }
      });

      // Fetch wallet balance for pharmacist
      const pharmacy = await prisma.pharmacy.findUnique({
        where: { id: pharmacyId },
        select: { walletBalance: true }
      });

      return {
        orders,
        walletBalance: pharmacy?.walletBalance || 0.0
      };
    } catch (error) {
      fastify.log.error(error);
      return reply.status(500).send({ error: 'Failed to retrieve orders history' });
    }
  });

  // CREATE NEW LISTING
  fastify.post('/list', async (request, reply) => {
    const { pharmacyId } = request.user;

    try {
      const data = createListingSchema.parse(request.body);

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

      // WEEK 9 Saved Searches Matching Stock Alerts Trigger
      try {
        const sellerPharmacy = await prisma.pharmacy.findUnique({
          where: { id: pharmacyId }
        });

        const activeSavedSearches = await prisma.savedSearch.findMany({
          where: {
            pharmacyId: { not: pharmacyId }
          }
        });

        const matchedSavedSearches = activeSavedSearches.filter(search => {
          const queryLower = search.query.toLowerCase().trim();
          const medicineNameLower = medicine.name.toLowerCase().trim();
          return medicineNameLower.includes(queryLower) || queryLower.includes(medicineNameLower);
        });

        for (const savedSearch of matchedSavedSearches) {
          await prisma.alert.create({
            data: {
              pharmacyId: savedSearch.pharmacyId,
              type: 'MATCHING_STOCK_LISTED',
              message: `🔔 Saved Search Match! Expiring stock for "${medicine.name}" has just been listed by ${sellerPharmacy?.name || 'Partner Pharmacy'} (${data.quantity} units at a highly discounted price of ₹${data.discountPrice}). Liquidate now to save cost!`
            }
          });
        }
      } catch (alertErr) {
        fastify.log.error('Failed to dispatch SavedSearch stock alert notification:', alertErr);
      }

      return { success: true, listing };
    } catch (error) {
      if (error instanceof z.ZodError) {
        return reply.status(400).send(error.errors);
      }
      fastify.log.error(error);
      return reply.status(500).send({ error: 'Failed to create listing' });
    }
  });

  // 1. BUY / INITIATE ESCROW (Razorpay Order Generation)
  fastify.post('/buy/:id', async (request, reply) => {
    const { pharmacyId: buyerId } = request.user;
    const { id: listingId } = request.params;

    try {
      const { quantity } = buyListingSchema.parse(request.body);

      // Verify listing exists & active
      const listing = await prisma.listing.findUnique({
        where: { id: listingId },
        include: { medicine: true }
      });

      if (!listing || listing.status !== 'ACTIVE') {
        return reply.status(400).send({ error: 'Listing is no longer active or does not exist' });
      }

      if (listing.quantity < quantity) {
        return reply.status(400).send({ error: 'Requested quantity exceeds available stock' });
      }

      if (listing.sellerId === buyerId) {
        return reply.status(400).send({ error: 'You cannot purchase your own listings' });
      }

      const totalAmount = listing.discountPrice * quantity;

      // Create Razorpay Order
      let razorpayOrder;
      try {
        razorpayOrder = await razorpay.orders.create({
          amount: Math.round(totalAmount * 100), // in Paisa
          currency: 'INR',
          receipt: `rcpt_${listingId.slice(0, 10)}`,
          notes: { listingId, buyerId, quantity: String(quantity) }
        });
      } catch (payErr) {
        // Fallback simulator order if key credentials are mock
        fastify.log.warn('Using simulated Razorpay Order fallback...');
        razorpayOrder = {
          id: `order_sim_${Math.random().toString(36).substring(2, 12)}`,
          amount: Math.round(totalAmount * 100),
          currency: 'INR'
        };
      }

      // Initialize pending order in PostgreSQL
      const order = await prisma.order.create({
        data: {
          listingId,
          buyerId,
          sellerId: listing.sellerId,
          quantity,
          totalAmount,
          status: 'PENDING',
          paymentStatus: 'PENDING',
          razorpayOrderId: razorpayOrder.id
        }
      });

      return {
        success: true,
        order,
        razorpayOrderId: razorpayOrder.id,
        amount: razorpayOrder.amount,
        currency: razorpayOrder.currency
      };
    } catch (error) {
      fastify.log.error(error);
      return reply.status(400).send({ error: error.message || 'Escrow initialization failed' });
    }
  });

  // 2. CONFIRM PAYMENT (Hold Funds in Escrow)
  fastify.post('/confirm-payment/:orderId', async (request, reply) => {
    const { orderId } = request.params;
    const { paymentId } = request.body;

    try {
      const order = await prisma.order.findUnique({
        where: { id: orderId },
        include: { listing: { include: { medicine: true } } }
      });

      if (!order) {
        return reply.status(404).send({ error: 'Order not found' });
      }

      // Update payment state to Held in Escrow
      const updatedOrder = await prisma.order.update({
        where: { id: orderId },
        data: {
          status: 'PAID',
          paymentStatus: 'HELD_IN_ESCROW',
          paymentId: paymentId || `pay_sim_${Math.random().toString(36).substring(2, 12)}`
        }
      });

      // Dispatch Notifications
      await prisma.alert.create({
        data: {
          pharmacyId: order.sellerId,
          type: 'ESCROW_HELD',
          message: `Stock Locked! Buyer paid ₹${order.totalAmount} for ${order.quantity} units of ${order.listing.medicine.name}. Funds are held securely in Escrow. Please arrange shipment!`
        }
      });

      await prisma.alert.create({
        data: {
          pharmacyId: order.buyerId,
          type: 'PAYMENT_SUCCESS',
          message: `Payment of ₹${order.totalAmount} confirmed! Funds held securely in Escrow. Once received, click "Confirm Receipt" to release payouts.`
        }
      });

      return { success: true, order: updatedOrder };
    } catch (error) {
      fastify.log.error(error);
      return reply.status(500).send({ error: 'Failed to settle escrow payment' });
    }
  });

  // 3. CONFIRM DELIVERY & RELEASE ESCROW (Circular migration & Wallet payout)
  fastify.post('/confirm-delivery/:orderId', async (request, reply) => {
    const { orderId } = request.params;
    const { pharmacyId } = request.user;

    try {
      const result = await prisma.$transaction(async (tx) => {
        // Fetch order details
        const order = await tx.order.findUnique({
          where: { id: orderId },
          include: { listing: { include: { medicine: true } } }
        });

        if (!order || order.buyerId !== pharmacyId) {
          throw new Error('Order not found or unauthorized');
        }

        if (order.status !== 'PAID' || order.paymentStatus !== 'HELD_IN_ESCROW') {
          throw new Error('Order funds are not held in Escrow state');
        }

        // 1. Decrement listing quantity and original seller inventory
        const listing = await tx.listing.findUnique({
          where: { id: order.listingId }
        });

        if (!listing) {
          throw new Error('Active listing has been deleted');
        }

        const remainingListingQty = listing.quantity - order.quantity;
        await tx.listing.update({
          where: { id: order.listingId },
          data: {
            quantity: remainingListingQty,
            status: remainingListingQty <= 0 ? 'SOLD' : 'ACTIVE'
          }
        });

        await tx.medicine.update({
          where: { id: order.listing.medicineId },
          data: {
            quantity: {
              decrement: order.quantity
            }
          }
        });

        // 2. Circular Stock Transfer into buyer inventory
        let buyerMedicine = await tx.medicine.findFirst({
          where: {
            batchNumber: order.listing.medicine.batchNumber,
            pharmacyId: order.buyerId
          }
        });

        if (buyerMedicine) {
          buyerMedicine = await tx.medicine.update({
            where: { id: buyerMedicine.id },
            data: { quantity: { increment: order.quantity } }
          });
        } else {
          buyerMedicine = await tx.medicine.create({
            data: {
              name: order.listing.medicine.name,
              manufacturer: order.listing.medicine.manufacturer,
              batchNumber: order.listing.medicine.batchNumber,
              expiryDate: order.listing.medicine.expiryDate,
              quantity: order.quantity,
              unit: order.listing.medicine.unit,
              price: order.listing.medicine.price,
              pharmacyId: order.buyerId
            }
          });
        }

        // 3. Fee Split (2% Platform Commission, 98% payout)
        const sellerPayout = order.totalAmount * 0.98;
        const platformFee = order.totalAmount * 0.02;

        // Increment seller's wallet balance
        const updatedSeller = await tx.pharmacy.update({
          where: { id: order.sellerId },
          data: {
            walletBalance: {
              increment: sellerPayout
            }
          }
        });

        // 4. Update Order statuses
        const updatedOrder = await tx.order.update({
          where: { id: orderId },
          data: {
            status: 'DELIVERED',
            paymentStatus: 'RELEASED'
          }
        });

        // Dispatch notifications
        await tx.alert.create({
          data: {
            pharmacyId: order.sellerId,
            type: 'ESCROW_RELEASED',
            message: `Payout Released! ₹${sellerPayout.toFixed(2)} has been successfully credited to your wallet (2% platform commission of ₹${platformFee.toFixed(2)} deducted).`
          }
        });

        await tx.alert.create({
          data: {
            pharmacyId: order.buyerId,
            type: 'ESCROW_RELEASED',
            message: `B2B Order successfully finalized! Stock transferred to your live inventory.`
          }
        });

        return { order: updatedOrder, buyerMedicine };
      });

      return { success: true, message: 'Escrow funds successfully released!', result };
    } catch (error) {
      fastify.log.error(error);
      return reply.status(400).send({ error: error.message || 'Delivery confirmation failed' });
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

  // GET SAVED SEARCHES FOR SUBSCRIBED ALERTS
  fastify.get('/saved-searches', async (request, reply) => {
    const { pharmacyId } = request.user;

    try {
      const savedSearches = await prisma.savedSearch.findMany({
        where: { pharmacyId },
        orderBy: { createdAt: 'desc' }
      });
      return savedSearches;
    } catch (error) {
      return reply.status(500).send({ error: 'Failed to fetch saved searches' });
    }
  });

  // SAVE NEW DRUG SEARCH QUERY FOR ALERTS
  fastify.post('/saved-searches', async (request, reply) => {
    const { pharmacyId } = request.user;
    const { query } = request.body || {};

    if (!query || query.trim().length === 0) {
      return reply.status(400).send({ error: 'Search query keyword cannot be empty' });
    }

    try {
      // Avoid duplicate subscriptions for the exact same query
      const existing = await prisma.savedSearch.findFirst({
        where: {
          pharmacyId,
          query: {
            equals: query.trim(),
            mode: 'insensitive'
          }
        }
      });

      if (existing) {
        return { success: true, message: 'Query already saved for alerts', savedSearch: existing };
      }

      const savedSearch = await prisma.savedSearch.create({
        data: {
          query: query.trim(),
          pharmacyId
        }
      });

      return { success: true, message: 'Search subscription saved successfully!', savedSearch };
    } catch (error) {
      fastify.log.error(error);
      return reply.status(500).send({ error: 'Failed to save search subscription' });
    }
  });

  // DELETE/UNSUBSCRIBE SAVED SEARCH
  fastify.delete('/saved-searches/:id', async (request, reply) => {
    const { pharmacyId } = request.user;
    const { id } = request.params;

    try {
      const saved = await prisma.savedSearch.findUnique({
        where: { id }
      });

      if (!saved || saved.pharmacyId !== pharmacyId) {
        return reply.status(404).send({ error: 'Saved search subscription not found or unauthorized' });
      }

      await prisma.savedSearch.delete({
        where: { id }
      });

      return { success: true, message: 'Unsubscribed from drug alert successfully!' };
    } catch (error) {
      return reply.status(500).send({ error: 'Failed to delete saved search subscription' });
    }
  });
}
