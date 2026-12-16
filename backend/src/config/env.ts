import 'dotenv/config';
import { z } from 'zod';
const schema=z.object({
 NODE_ENV:z.enum(['development','test','production']).default('development'),
 PORT:z.coerce.number().int().positive().default(5000),
 DATABASE_URL:z.string().min(1),
 JWT_SECRET:z.string().min(32,'JWT_SECRET must be at least 32 characters'),
 JWT_EXPIRES_IN:z.enum(['15m','30m','1h','2h','1d']).default('1h'),
 FRONTEND_URL:z.url().default('http://localhost:5173'),
});
export function loadEnv(source:NodeJS.ProcessEnv=process.env){
 const parsed=schema.safeParse(source);
 if(!parsed.success)throw new Error('Invalid backend environment: '+parsed.error.issues.map(i=>i.path.join('.')+': '+i.message).join('; '));
 return parsed.data;
}
export type AppEnv=ReturnType<typeof loadEnv>;
