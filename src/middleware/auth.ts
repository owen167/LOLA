import { Request, Response, NextFunction } from 'express';
import { adminAuth } from '../lib/firebase-admin.ts';
import { db, withRetry } from '../db/index.ts';
import { users } from '../db/schema.ts';
import { eq } from 'drizzle-orm';
import { DecodedIdToken } from 'firebase-admin/auth';

export interface AuthRequest extends Request {
  user?: DecodedIdToken;
  dbUser?: {
    id: number;
    uid: string;
    email: string;
    name: string | null;
    role: string | null;
  };
}

export const requireAuth = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Unauthorized: Missing or invalid authorization token format' });
  }

  const token = authHeader.split('Bearer ')[1];
  try {
    // 1. Check for developer bypass/mock token (helpful inside sandboxed iframe without authorized domains configured)
    if (token.startsWith('MockToken:')) {
      const parts = token.split(':');
      const email = parts[1] || 'mn0022435@gmail.com';
      const name = parts[2] || email.split('@')[0];
      const uid = 'mock-uid-' + email.replace(/[^a-zA-Z0-9]/g, '');

      // Determine starting role
      const assignedRole = email === 'mn0022435@gmail.com' || email.includes('mn0022435') ? 'creator' : 'user';

      // Find or create user
      let userRecords = await withRetry(() => db.select().from(users).where(eq(users.uid, uid)));
      let dbUserRecord;

      if (userRecords.length === 0) {
        const insertResult = await withRetry(() => db.insert(users)
          .values({
            uid,
            email,
            name,
            role: assignedRole,
          })
          .returning());
        dbUserRecord = insertResult[0];
        console.log(`[Developer Bypass] Registered mock user in SQL: ${email} with role: ${assignedRole}`);
      } else {
        dbUserRecord = userRecords[0];
      }

      req.user = {
        uid,
        email,
        name,
        email_verified: true,
        auth_time: Math.floor(Date.now() / 1000),
        exp: Math.floor(Date.now() / 1000) + 3600,
        firebase: { sign_in_provider: 'google.com', identities: {} },
        aud: '',
        iss: '',
        sub: uid,
      } as any;

      req.dbUser = dbUserRecord;
      return next();
    }

    // 2. Verify token with Firebase Admin SDK
    const decodedToken = await adminAuth.verifyIdToken(token);
    req.user = decodedToken;

    // 2. Synchronize user with PostgreSQL database
    const email = decodedToken.email || 'anonymous@gmail.com';
    const uid = decodedToken.uid;
    const name = decodedToken.name || email.split('@')[0];

    // Find or create user
    let userRecords = await withRetry(() => db.select().from(users).where(eq(users.uid, uid)));
    let dbUserRecord;

    if (userRecords.length === 0) {
      // Determine if they are the first user to register (active Creator/Owner admin privileges!)
      const existingCountResult = await withRetry(() => db.execute(`SELECT COUNT(*) as count FROM users;`));
      const userCount = parseInt((existingCountResult as any).rows[0]?.count || '0', 10);
      const assignedRole = userCount === 0 ? 'creator' : 'user';

      const insertResult = await withRetry(() => db.insert(users)
        .values({
          uid,
          email,
          name,
          role: assignedRole,
        })
        .returning());
      dbUserRecord = insertResult[0];
      console.log(`Registered new user in SQL: ${email} with role: ${assignedRole}`);
    } else {
      dbUserRecord = userRecords[0];
    }

    req.dbUser = dbUserRecord;
    next();
  } catch (error) {
    console.error('Error verifying Firebase ID token:', error);
    return res.status(401).json({ error: 'Unauthorized: Invalid credentials or expired session token' });
  }
};
export default requireAuth;
