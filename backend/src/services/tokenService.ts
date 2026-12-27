import jwt from 'jsonwebtoken';

export const generateToken = (id: string): string => {
  const secret = process.env.JWT_SECRET || 'dev_secret_change_in_prod';
  return jwt.sign({ id }, secret, { expiresIn: '7d' });
};
