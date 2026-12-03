import postgres from 'postgres';
import bcrypt from 'bcryptjs';
import {readFileSync} from 'node:fs';
const email=process.argv[2],password=readFileSync(0,'utf8').replace(/\r?\n$/,'');
if(!process.env.DATABASE_URL || !/^\S+@\S+\.\S+$/.test(email||'') || password.length<12) throw Error('Perlu DATABASE_URL, email valid, dan password minimal 12 karakter melalui stdin.');
const sql=postgres(process.env.DATABASE_URL);
try {
  const hash=await bcrypt.hash(password,12);
  await sql`insert into admin(email,password,created_at,updated_at) values(${email},${hash},now(),now())`;
  console.log('Admin dibuat.');
} finally {await sql.end();}
