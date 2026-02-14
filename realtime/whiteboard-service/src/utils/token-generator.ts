import jwt from 'jsonwebtoken';
import { config } from '../config';

/**
 * Generate a JWT token for testing purposes
 * In production, this will be handled by the auth service
 */
export const generateTestToken = (
  userId: string,
  role: 'teacher' | 'student',
  name: string,
  email?: string
): string => {
  const payload = {
    userId,
    role,
    name,
    email: email || `${userId}@example.com`,
  };

  return jwt.sign(payload, config.jwtSecret, {
    expiresIn: '24h',
  });
};

/**
 * Example usage:
 * 
 * const teacherToken = generateTestToken('teacher1', 'teacher', 'Mr. Smith');
 * const studentToken = generateTestToken('student1', 'student', 'Alice');
 */

// Command-line token generator
if (require.main === module) {
  const args = process.argv.slice(2);
  
  if (args.length < 3) {
    console.log('Usage: ts-node token-generator.ts <userId> <role> <name> [email]');
    console.log('Example: ts-node token-generator.ts teacher1 teacher "Mr. Smith"');
    process.exit(1);
  }

  const [userId, role, name, email] = args;

  if (!['teacher', 'student'].includes(role)) {
    console.error('Role must be either "teacher" or "student"');
    process.exit(1);
  }

  const token = generateTestToken(userId, role as 'teacher' | 'student', name, email);

  console.log('\n=== JWT Token Generated ===');
  console.log(`User ID: ${userId}`);
  console.log(`Role: ${role}`);
  console.log(`Name: ${name}`);
  console.log(`\nToken:\n${token}`);
  console.log('\n=========================\n');
}
