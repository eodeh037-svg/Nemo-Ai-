import { RefreshToken } from '../../models/RefreshToken.js';
import { User, type UserDocument } from '../../models/User.js';
import { ApiError } from '../../utils/ApiError.js';
import { toPublicUser } from './auth.mapper.js';
import type { AuthSession, LoginInput, PublicUser, RegisterInput } from './auth.types.js';
import { hashPassword, verifyPassword, verifyPasswordAgainstDummy } from './password.js';
import {
  getAccessExpiresIn,
  getRefreshExpiresAt,
  hashToken,
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
} from './token.js';

const invalidCredentials = () => new ApiError(401, 'Invalid email or password.');
const invalidAccessToken = () => new ApiError(401, 'Invalid or expired access token.');
const invalidRefreshToken = () => new ApiError(401, 'Invalid or expired refresh token.');
const duplicateEmail = () => new ApiError(409, 'An account with this email already exists.');

const isDuplicateKeyError = (error: unknown): boolean =>
  typeof error === 'object' && error !== null && 'code' in error && error.code === 11000;

const buildSession = (user: UserDocument, refreshToken: string): AuthSession => {
  const publicUser: PublicUser = toPublicUser(user);

  return {
    user: publicUser,
    accessToken: signAccessToken(publicUser),
    refreshToken,
    expiresIn: getAccessExpiresIn(),
  };
};

const issueSession = async (user: UserDocument): Promise<AuthSession> => {
  const refreshToken = signRefreshToken(user._id.toString());

  await RefreshToken.create({
    userId: user._id,
    tokenHash: hashToken(refreshToken),
    expiresAt: getRefreshExpiresAt(),
  });

  return buildSession(user, refreshToken);
};

export const register = async (input: RegisterInput): Promise<AuthSession> => {
  const email = input.email.trim().toLowerCase();
  const name = input.name.trim();

  // Hash before the write so duplicate attempts take the same work as real ones
  // (no email-existence timing oracle). The unique email index is the source of
  // truth; duplicate-key errors are mapped to the same 409 response.
  const passwordHash = await hashPassword(input.password);

  let user: UserDocument;
  try {
    user = await User.create({ name, email, passwordHash });
  } catch (error) {
    if (isDuplicateKeyError(error)) throw duplicateEmail();
    throw error;
  }

  try {
    return await issueSession(user);
  } catch (error) {
    // If session issuance fails after the user row was created, remove the orphan
    // account so the same registration can be retried without a false "duplicate".
    await User.deleteOne({ _id: user._id }).catch(() => undefined);
    throw error;
  }
};

export const login = async (input: LoginInput): Promise<AuthSession> => {
  const email = input.email.trim().toLowerCase();
  const user = await User.findOne({ email }).select('+passwordHash');

  if (!user) {
    await verifyPasswordAgainstDummy(input.password);
    throw invalidCredentials();
  }

  if (!(await verifyPassword(input.password, user.passwordHash))) throw invalidCredentials();

  return issueSession(user);
};

export const rotateSession = async (token: string): Promise<AuthSession> => {
  const claims = verifyRefreshToken(token);
  const tokenHash = hashToken(token);

  const stored = await RefreshToken.findOne({
    tokenHash,
    revokedAt: null,
    expiresAt: { $gt: new Date() },
  });

  if (!stored || stored.userId.toString() !== claims.sub) throw invalidRefreshToken();

  const user = await User.findById(claims.sub);
  if (!user) throw invalidRefreshToken();

  const nextRefreshToken = signRefreshToken(claims.sub);
  const nextHash = hashToken(nextRefreshToken);

  const revoked = await RefreshToken.findOneAndUpdate(
    { _id: stored._id, revokedAt: null },
    { $set: { revokedAt: new Date(), replacedByHash: nextHash } },
    { returnDocument: 'after' },
  );

  if (!revoked) throw invalidRefreshToken();

  await RefreshToken.create({
    userId: user._id,
    tokenHash: nextHash,
    expiresAt: getRefreshExpiresAt(),
  });

  return buildSession(user, nextRefreshToken);
};

export const logout = async (token: string): Promise<void> => {
  await RefreshToken.updateOne(
    { tokenHash: hashToken(token), revokedAt: null },
    { $set: { revokedAt: new Date() } },
  );
};

export const getMe = async (userId: string): Promise<PublicUser> => {
  const user = await User.findById(userId);
  if (!user) throw invalidAccessToken();
  return toPublicUser(user);
};
