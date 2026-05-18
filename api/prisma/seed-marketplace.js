import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding B2B Marketplace partners and listings...');

  // Hash password for seed users
  const passwordHash = await bcrypt.hash('password123', 10);

  // 1. Create Apollo Pharmacy
  const apolloUser = await prisma.user.upsert({
    where: { email: 'apollo@medshelf.com' },
    update: {},
    create: {
      email: 'apollo@medshelf.com',
      password: passwordHash,
      name: 'Apollo Pharmacist',
      role: 'PHARMACIST',
      pharmacy: {
        create: {
          name: 'Apollo Pharmacy, Indiranagar',
          gstin: '29AAAAA1111B1Z1',
          licenseNumber: 'DL-11111',
          address: '100 Feet Rd, Indiranagar',
          city: 'Bangalore',
          location: '12.9716,77.6412'
        }
      }
    },
    include: { pharmacy: true }
  });

  // 2. Create MedPlus Pharmacy
  const medplusUser = await prisma.user.upsert({
    where: { email: 'medplus@medshelf.com' },
    update: {},
    create: {
      email: 'medplus@medshelf.com',
      password: passwordHash,
      name: 'MedPlus Pharmacist',
      role: 'PHARMACIST',
      pharmacy: {
        create: {
          name: 'MedPlus Pharmacy, Koramangala',
          gstin: '29BBBBB2222C2Z2',
          licenseNumber: 'DL-22222',
          address: '80 Feet Rd, Koramangala',
          city: 'Bangalore',
          location: '12.9352,77.6246'
        }
      }
    },
    include: { pharmacy: true }
  });

  // 3. Create medicines and marketplace listings for Apollo
  const apolloMed1 = await prisma.medicine.upsert({
    where: {
      batchNumber_pharmacyId: {
        batchNumber: 'AUG9988',
        pharmacyId: apolloUser.pharmacy.id
      }
    },
    update: {},
    create: {
      name: 'Augmentin 625mg',
      manufacturer: 'GSK',
      batchNumber: 'AUG9988',
      expiryDate: new Date(Date.now() + 45 * 24 * 60 * 60 * 1000), // Expiry in 45 days
      quantity: 150,
      unit: 'Strips',
      price: 120.0,
      pharmacyId: apolloUser.pharmacy.id
    }
  });

  // Create an active listing for Apollo's Augmentin
  await prisma.listing.create({
    data: {
      medicineId: apolloMed1.id,
      sellerId: apolloUser.pharmacy.id,
      discountPrice: 94.0, // Listed at ₹94 (MRP ₹120)
      quantity: 40,
      status: 'ACTIVE'
    }
  });

  // 4. Create medicines and marketplace listings for MedPlus
  const medplusMed1 = await prisma.medicine.upsert({
    where: {
      batchNumber_pharmacyId: {
        batchNumber: 'LIP5544',
        pharmacyId: medplusUser.pharmacy.id
      }
    },
    update: {},
    create: {
      name: 'Lipitor 10mg',
      manufacturer: 'Pfizer',
      batchNumber: 'LIP5544',
      expiryDate: new Date(Date.now() + 60 * 24 * 60 * 60 * 1000), // Expiry in 60 days
      quantity: 100,
      unit: 'Strips',
      price: 400.0,
      pharmacyId: medplusUser.pharmacy.id
    }
  });

  // Create an active listing for MedPlus's Lipitor
  await prisma.listing.create({
    data: {
      medicineId: medplusMed1.id,
      sellerId: medplusUser.pharmacy.id,
      discountPrice: 280.0, // Listed at ₹280 (MRP ₹400)
      quantity: 50,
      status: 'ACTIVE'
    }
  });

  console.log('B2B Marketplace seed completed successfully!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
