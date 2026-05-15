import bcrypt from 'bcrypt';
import { z } from 'zod';

const signupSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
  name: z.string(),
  pharmacyName: z.string(),
  gstin: z.string(),
  licenseNumber: z.string(),
  address: z.string(),
  city: z.string()
});

export default async function authRoutes(fastify, options) {
  const { prisma } = fastify;

  // SIGNUP
  fastify.post('/signup', async (request, reply) => {
    try {
      const data = signupSchema.parse(request.body);
      
      // Check if user exists
      const existingUser = await prisma.user.findUnique({ where: { email: data.email } });
      if (existingUser) return reply.status(400).send({ message: 'User already exists' });

      // Hash password
      const hashedPassword = await bcrypt.hash(data.password, 10);

      // Create User and Pharmacy in a transaction
      const result = await prisma.$transaction(async (tx) => {
        const pharmacy = await tx.pharmacy.create({
          data: {
            name: data.pharmacyName,
            gstin: data.gstin,
            licenseNumber: data.licenseNumber,
            address: data.address,
            city: data.city
          }
        });

        const user = await tx.user.create({
          data: {
            email: data.email,
            password: hashedPassword,
            name: data.name,
            role: 'PHARMACIST',
            pharmacyId: pharmacy.id
          }
        });

        return { user, pharmacy };
      });

      const token = fastify.jwt.sign({ 
        id: result.user.id, 
        role: result.user.role, 
        pharmacyId: result.pharmacy.id 
      });

      return { token, user: { email: result.user.email, name: result.user.name, role: result.user.role } };
    } catch (error) {
      fastify.log.error(error);
      return reply.status(400).send(error);
    }
  });

  // LOGIN
  fastify.post('/login', async (request, reply) => {
    const { email, password } = request.body;

    const user = await prisma.user.findUnique({
      where: { email },
      include: { pharmacy: true }
    });

    if (!user || !(await bcrypt.compare(password, user.password))) {
      return reply.status(401).send({ message: 'Invalid credentials' });
    }

    const token = fastify.jwt.sign({ 
      id: user.id, 
      role: user.role, 
      pharmacyId: user.pharmacyId 
    });

    return { 
      token, 
      user: { 
        email: user.email, 
        name: user.name, 
        role: user.role,
        pharmacyId: user.pharmacyId
      } 
    };
  });
}
