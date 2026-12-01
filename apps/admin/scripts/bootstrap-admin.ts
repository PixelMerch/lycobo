import postgres from "postgres";
import { hashPassword } from "../src/server/features/auth/password.js";

const connection = process.env.DATABASE_URL;
if (
  !connection ||
  !["localhost", "127.0.0.1", "postgres"].includes(new URL(connection).hostname) ||
  process.env.NODE_ENV === "production"
)
  throw new Error("LOCAL_DATABASE_REQUIRED");
const account = process.env.ADMIN_ACCOUNT,
  password = process.env.ADMIN_PASSWORD;
if (!account || !password) throw new Error("ADMIN_ACCOUNT_AND_PASSWORD_REQUIRED");
const sql = postgres(connection, { max: 1, onnotice: () => undefined });
try {
  const passwordHash = await hashPassword(password);
  await sql.begin(async (tx) => {
    const [row] =
      await tx`insert into admin_users(account,password_hash,is_super_admin) values (${account},${passwordHash},1) on conflict(account) do update set password_hash=excluded.password_hash,is_super_admin=1,disabled_at=null returning id`;
    await tx`delete from admin_sessions where administrator_id=${row?.id}`;
  });
  console.info("Local independent administrator provisioned; sessions revoked");
} finally {
  await sql.end();
}
