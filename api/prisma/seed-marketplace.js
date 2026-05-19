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

  // 3. Apollo Medicines & Listings
  const medicinesDataApollo = [
    { name: 'Augmentin 625mg', manufacturer: 'GSK', batchNumber: 'AUG9988', qty: 150, unit: 'Strips', price: 120.0, discount: 94.0 },
    { name: 'Amoxicillin 500mg', manufacturer: 'Sandoz', batchNumber: 'AMX3322', qty: 100, unit: 'Strips', price: 150.0, discount: 105.0 },
    { name: 'Metformin 500mg', manufacturer: 'Abbott', batchNumber: 'MET8877', qty: 200, unit: 'Strips', price: 60.0, discount: 40.0 }
  ];

  for (const item of medicinesDataApollo) {
    const med = await prisma.medicine.upsert({
      where: {
        batchNumber_pharmacyId: {
          batchNumber: item.batchNumber,
          pharmacyId: apolloUser.pharmacy.id
        }
      },
      update: {},
      create: {
        name: item.name,
        manufacturer: item.manufacturer,
        batchNumber: item.batchNumber,
        expiryDate: new Date(Date.now() + 45 * 24 * 60 * 60 * 1000),
        quantity: item.qty,
        unit: item.unit,
        price: item.price,
        pharmacyId: apolloUser.pharmacy.id
      }
    });

    // Create active listing
    await prisma.listing.create({
      data: {
        medicineId: med.id,
        sellerId: apolloUser.pharmacy.id,
        discountPrice: item.discount,
        quantity: Math.floor(item.qty * 0.4),
        status: 'ACTIVE'
      }
    });
  }

  // 4. MedPlus Medicines & Listings
  const medicinesDataMedPlus = [
    { name: 'Lipitor 10mg', manufacturer: 'Pfizer', batchNumber: 'LIP5544', qty: 100, unit: 'Strips', price: 400.0, discount: 280.0 },
    { name: 'Atorvastatin 20mg', manufacturer: 'L Lupin', batchNumber: 'ATO4411', qty: 80, unit: 'Strips', price: 250.0, discount: 175.0 },
    { name: 'Pantoprazole 40mg', manufacturer: 'Sun Pharma', batchNumber: 'PAN1100', qty: 120, unit: 'Strips', price: 110.0, discount: 75.0 }
  ];

  for (const item of medicinesDataMedPlus) {
    const med = await prisma.medicine.upsert({
      where: {
        batchNumber_pharmacyId: {
          batchNumber: item.batchNumber,
          pharmacyId: medplusUser.pharmacy.id
        }
      },
      update: {},
      create: {
        name: item.name,
        manufacturer: item.manufacturer,
        batchNumber: item.batchNumber,
        expiryDate: new Date(Date.now() + 60 * 24 * 60 * 60 * 1000),
        quantity: item.qty,
        unit: item.unit,
        price: item.price,
        pharmacyId: medplusUser.pharmacy.id
      }
    });

    // Create active listing
    await prisma.listing.create({
      data: {
        medicineId: med.id,
        sellerId: medplusUser.pharmacy.id,
        discountPrice: item.discount,
        quantity: Math.floor(item.qty * 0.5),
        status: 'ACTIVE'
      }
    });
  }

  console.log('B2B Marketplace seed completed successfully with extra demo medicines!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
