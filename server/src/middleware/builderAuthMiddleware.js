const jwt = require('jsonwebtoken');
const { builderSigningSecret } = require('../utils/portfolioBuilder');

const builderAuthMiddleware = (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ message: 'Unauthorized: missing token' });
  }

  try {
    const token = authHeader.slice('Bearer '.length);
    const decoded = jwt.verify(token, builderSigningSecret());
    if (decoded.scope !== 'portfolio-builder' || !decoded.id) {
      return res.status(401).json({ message: 'Unauthorized: invalid token' });
    }
    req.builder = { id: decoded.id };
    return next();
  } catch (error) {
    return res.status(401).json({ message: 'Unauthorized: invalid token' });
  }
};

module.exports = builderAuthMiddleware;
