import crypto from 'node:crypto';

const password = process.argv[2];
if (!password || password.length < 8) {
  console.error('Penggunaan: node scripts/hash-password.mjs "PasswordMinimal8Karakter"');
  process.exit(1);
}

const salt = crypto.randomBytes(16).toString('hex');
const derived = crypto.scryptSync(password, salt, 64).toString('hex');
console.log(`scrypt$${salt}$${derived}`);
