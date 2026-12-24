import {
  AuthUser,
  KarachiDistrict,
  RegisteredAccountSummary,
  UserRole,
} from '../types';

const ACCOUNTS_KEY = 'saaf_karachi_accounts_v1';
const SESSION_KEY = 'saaf_karachi_session_v1';

interface StoredAccount {
  id: string;
  name: string;
  email: string;
  district: KarachiDistrict;
  role?: UserRole | 'resident';
  salt: string;
  passwordHash: string;
  createdAt: string;
}

function normalizeRole(role?: string): UserRole {
  if (role === 'admin') return 'admin';
  if (role === 'employee') return 'employee';
  return 'citizen';
}

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function generateSalt(): string {
  const arr = new Uint8Array(16);
  crypto.getRandomValues(arr);
  return bytesToHex(arr);
}

async function hashPassword(password: string, salt: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(`${salt}:${password}`);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return bytesToHex(new Uint8Array(digest));
}

function readAccounts(): StoredAccount[] {
  try {
    const raw = localStorage.getItem(ACCOUNTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeAccounts(accounts: StoredAccount[]): void {
  localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts));
}

function toAuthUser(account: StoredAccount): AuthUser {
  return {
    id: account.id,
    name: account.name,
    email: account.email,
    district: account.district,
    role: normalizeRole(account.role),
    createdAt: account.createdAt,
  };
}

function toAccountSummary(account: StoredAccount): RegisteredAccountSummary {
  return {
    id: account.id,
    name: account.name,
    email: account.email,
    district: account.district,
    role: normalizeRole(account.role),
    createdAt: account.createdAt,
  };
}

export function getActiveSession(): AuthUser | null {
  try {
    const raw =
      localStorage.getItem(SESSION_KEY) || sessionStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as AuthUser & { role?: string };
    return { ...parsed, role: normalizeRole(parsed.role) };
  } catch {
    return null;
  }
}

export function saveSession(user: AuthUser, remember: boolean): void {
  try {
    localStorage.removeItem(SESSION_KEY);
    sessionStorage.removeItem(SESSION_KEY);
    if (remember) {
      localStorage.setItem(SESSION_KEY, JSON.stringify(user));
    } else {
      sessionStorage.setItem(SESSION_KEY, JSON.stringify(user));
    }
  } catch {
    // ignore storage errors
  }
}

export function clearSession(): void {
  try {
    localStorage.removeItem(SESSION_KEY);
    sessionStorage.removeItem(SESSION_KEY);
  } catch {
    // ignore storage errors
  }
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

export async function registerAccount(params: {
  name: string;
  email: string;
  password: string;
  district: KarachiDistrict;
  role?: UserRole;
  remember?: boolean;
}): Promise<{ user?: AuthUser; error?: string }> {
  const normalizedEmail = params.email.trim().toLowerCase();
  const cleanName = params.name.trim();

  if (cleanName.length < 2) {
    return { error: 'Please enter your full name (at least 2 characters).' };
  }
  if (!isValidEmail(normalizedEmail)) {
    return { error: 'Please enter a valid email address.' };
  }
  if (params.password.length < 6) {
    return { error: 'Password must be at least 6 characters long.' };
  }

  const accounts = readAccounts();
  if (accounts.some((acc) => acc.email === normalizedEmail)) {
    return {
      error: 'An account with this email already exists. Please log in instead.',
    };
  }

  const salt = generateSalt();
  const passwordHash = await hashPassword(params.password, salt);
  const newAccount: StoredAccount = {
    id: `usr-${Date.now()}`,
    name: cleanName,
    email: normalizedEmail,
    district: params.district,
    role: params.role ?? (accounts.length === 0 ? 'admin' : 'citizen'),
    salt,
    passwordHash,
    createdAt: new Date().toISOString(),
  };

  writeAccounts([...accounts, newAccount]);
  const user = toAuthUser(newAccount);
  saveSession(user, params.remember ?? true);
  return { user };
}

export async function loginAccount(params: {
  email: string;
  password: string;
  remember: boolean;
}): Promise<{ user?: AuthUser; error?: string }> {
  const normalizedEmail = params.email.trim().toLowerCase();

  if (!isValidEmail(normalizedEmail)) {
    return { error: 'Please enter a valid email address.' };
  }
  if (!params.password) {
    return { error: 'Please enter your password.' };
  }

  const accounts = readAccounts();
  const account = accounts.find((acc) => acc.email === normalizedEmail);
  if (!account) {
    return {
      error: 'No account found for this email. Switch to Sign Up to create one.',
    };
  }

  const candidateHash = await hashPassword(params.password, account.salt);
  if (candidateHash !== account.passwordHash) {
    return { error: 'Incorrect password. Please check your credentials and try again.' };
  }

  const user = toAuthUser(account);
  saveSession(user, params.remember);
  return { user };
}

export function getRegisteredCount(): number {
  return readAccounts().length;
}

export function getRegisteredAccounts(): RegisteredAccountSummary[] {
  return readAccounts().map(toAccountSummary);
}

export function setAccountRole(
  accountId: string,
  role: UserRole
): RegisteredAccountSummary[] {
  const accounts = readAccounts().map((acc) =>
    acc.id === accountId ? { ...acc, role } : acc
  );
  writeAccounts(accounts);
  return accounts.map(toAccountSummary);
}

export function deleteAccount(accountId: string): RegisteredAccountSummary[] {
  const accounts = readAccounts().filter((acc) => acc.id !== accountId);
  writeAccounts(accounts);
  return accounts.map(toAccountSummary);
}
