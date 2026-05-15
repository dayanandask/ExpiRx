export const authorize = (allowedRoles = []) => {
  return async (request, reply) => {
    try {
      // Ensure user is authenticated first
      await request.jwtVerify();
      
      const { role } = request.user;

      if (allowedRoles.length > 0 && !allowedRoles.includes(role)) {
        return reply.status(403).send({
          message: 'Access denied. Insufficient permissions.'
        });
      }
    } catch (err) {
      return reply.status(401).send({ message: 'Unauthorized' });
    }
  };
};
