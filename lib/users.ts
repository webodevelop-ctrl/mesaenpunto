import { getPool } from "./db.ts";

/** Una cuenta del personal, sin el hash de la contraseña. */
export type User = {
  id: number;
  name: string;
  email: string;
  createdAt: Date;
};

export class EmailTakenError extends Error {}

const COLUMNS = `id, name, email, created_at AS "createdAt"`;

async function queryUsers(sql: string, values: unknown[] = []) {
  try {
    return (await getPool().query<User>(sql, values)).rows;
  } catch (error) {
    // 23505: unique_violation. El único valor repetible es el correo.
    if (error instanceof Error && "code" in error && error.code === "23505") {
      throw new EmailTakenError();
    }
    throw error;
  }
}

export function listUsers(): Promise<User[]> {
  return queryUsers(`SELECT ${COLUMNS} FROM users ORDER BY name, id`);
}

export async function findUser(id: number): Promise<User | undefined> {
  return (
    await queryUsers(`SELECT ${COLUMNS} FROM users WHERE id = $1`, [id])
  )[0];
}

/** Para iniciar sesión: el hash no sale de aquí por ninguna otra función. */
export async function findCredentials(
  email: string,
): Promise<{ id: number; passwordHash: string } | undefined> {
  const { rows } = await getPool().query<{ id: number; passwordHash: string }>(
    `SELECT id, password_hash AS "passwordHash" FROM users WHERE email = $1`,
    [email],
  );
  return rows[0];
}

export async function createUser(input: {
  name: string;
  email: string;
  passwordHash: string;
}): Promise<User> {
  const rows = await queryUsers(
    `INSERT INTO users (name, email, password_hash) VALUES ($1, $2, $3) RETURNING ${COLUMNS}`,
    [input.name, input.email, input.passwordHash],
  );
  return rows[0];
}

export async function updateUser(
  id: number,
  changes: { name?: string; email?: string },
): Promise<User | undefined> {
  const rows = await queryUsers(
    `UPDATE users SET name = COALESCE($2, name), email = COALESCE($3, email) WHERE id = $1 RETURNING ${COLUMNS}`,
    [id, changes.name ?? null, changes.email ?? null],
  );
  return rows[0];
}

/** Devuelve `false` si la cuenta no existe. */
export async function deleteUser(id: number): Promise<boolean> {
  const rows = await queryUsers(
    `DELETE FROM users WHERE id = $1 RETURNING ${COLUMNS}`,
    [id],
  );
  return rows.length > 0;
}
