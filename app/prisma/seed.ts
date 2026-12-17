/**
 * Demo data so the marketplace is not empty on a fresh database.
 * Safe to run many times: existing demo rows are reused, not duplicated.
 *
 *   npm run db:seed
 *
 * Demo logins (shown on the login page):
 *   demo.user@eventnest.test   / demo1234   (customer)
 *   demo.vendor@eventnest.test / demo1234   (vendor: Spice Route Caterers)
 */
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { randomBytes } from 'crypto';

const prisma = new PrismaClient();

const DEMO_PASSWORD = 'demo1234';

type SeedVendor = {
  email: string;
  ownerName: string;
  /** Only the main demo vendor gets a known password; the others cannot be signed into. */
  login: boolean;
  businessName: string;
  category: 'CATERING' | 'FLORIST' | 'DECORATION' | 'LIGHTING';
  address: string;
  products: { name: string; price: number; description: string }[];
};

const VENDORS: SeedVendor[] = [
  {
    email: 'demo.vendor@eventnest.test',
    ownerName: 'Demo Vendor',
    login: true,
    businessName: 'Spice Route Caterers',
    category: 'CATERING',
    address: 'Park Street, Kolkata',
    products: [
      { name: 'Veg Buffet (per plate)', price: 450, description: 'Two starters, three mains, rice, breads and one dessert.' },
      { name: 'Non-Veg Buffet (per plate)', price: 650, description: 'Chicken and fish starters, four mains, biryani and dessert.' },
      { name: 'Live Chaat Counter', price: 8000, description: 'Pani puri, papdi chaat and aloo tikki for up to 100 guests.' },
      { name: 'Welcome Drinks (per guest)', price: 90, description: 'Choice of mocktails served on arrival.' },
    ],
  },
  {
    email: 'bloom.florist@eventnest.test',
    ownerName: 'Bloom Owner',
    login: false,
    businessName: 'Bloom & Petal Florists',
    category: 'FLORIST',
    address: 'Salt Lake Sector V, Kolkata',
    products: [
      { name: 'Rose Stage Garland', price: 3500, description: 'Fresh red and white rose garland for the main stage.' },
      { name: 'Table Centrepiece', price: 600, description: 'Seasonal flowers in a glass vase, one per table.' },
      { name: 'Marigold Entrance Arch', price: 5200, description: 'Traditional marigold arch for the venue entrance.' },
    ],
  },
  {
    email: 'urban.decor@eventnest.test',
    ownerName: 'Decor Owner',
    login: false,
    businessName: 'Urban Decor Studio',
    category: 'DECORATION',
    address: 'New Town, Kolkata',
    products: [
      { name: 'Stage Backdrop Setup', price: 15000, description: 'Themed fabric backdrop with frame, installed and removed.' },
      { name: 'Photo Booth Corner', price: 7000, description: 'Props, frame and backdrop for guest photos.' },
      { name: 'Balloon Ceiling Pack', price: 4500, description: 'Pastel balloon ceiling for halls up to 2,000 sq ft.' },
    ],
  },
  {
    email: 'glow.lights@eventnest.test',
    ownerName: 'Lighting Owner',
    login: false,
    businessName: 'Glow Event Lighting',
    category: 'LIGHTING',
    address: 'Behala, Kolkata',
    products: [
      { name: 'Fairy Light Canopy', price: 6000, description: 'Warm white fairy lights draped over the seating area.' },
      { name: 'DJ Stage Lights', price: 9000, description: 'Moving heads and LED pars with an operator for 5 hours.' },
      { name: 'Pathway Lanterns (set of 20)', price: 2500, description: 'Solar lanterns to line the entrance path.' },
    ],
  },
];

async function main() {
  const demoHash = await bcrypt.hash(DEMO_PASSWORD, 10);

  await prisma.user.upsert({
    where: { email: 'demo.user@eventnest.test' },
    update: {},
    create: { email: 'demo.user@eventnest.test', name: 'Demo User', role: 'USER', passwordHash: demoHash },
  });

  for (const v of VENDORS) {
    const passwordHash = v.login ? demoHash : await bcrypt.hash(randomBytes(24).toString('hex'), 10);
    const user = await prisma.user.upsert({
      where: { email: v.email },
      update: {},
      create: { email: v.email, name: v.ownerName, role: 'VENDOR', passwordHash },
    });

    const vendor =
      (await prisma.vendor.findUnique({ where: { userId: user.id } })) ??
      (await prisma.vendor.create({
        data: { userId: user.id, businessName: v.businessName, category: v.category, address: v.address },
      }));

    // Only add products to a shop that has none, so vendor edits are never overwritten.
    if ((await prisma.product.count({ where: { vendorId: vendor.id } })) === 0) {
      await prisma.product.createMany({
        data: v.products.map((p) => ({ ...p, vendorId: vendor.id, imageUrl: null })),
      });
    }
  }

  console.log('Seed complete: demo user, 4 demo vendors and their products are ready.');
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
