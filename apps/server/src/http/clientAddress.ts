/**
 * @file   apps/server/src/http/clientAddress.ts
 * @module server/http
 * @brief  The key a rate limit counts a client by.
 *
 * Responsibility: `limitKey` is the kit's `rateLimitKey` (IPv4 itself, IPv6 by its /64) with the
 *                 kit's answer for text that is no address (null) turned into one shared key,
 *                 as the kit asks of the caller.
 * Depends on:     @seasonal/kit/server (rateLimitKey)
 * Used by:        ./routes/auth, ./routes/accountExport, ./routes/handoff, ./routes/password,
 *                 ./routes/websiteSignIn, ../auth/sessionPlugin
 * Spec:           docs/PRIVACY-DATA.md; kit HANDBOOK "Addresses a game stores or counts"
 */
import { rateLimitKey } from '@seasonal/kit/server';

// The one key of every request whose address is no address.
const NO_ADDRESS = 'no-address';

export const limitKey = (ip: string): string => rateLimitKey(ip) ?? NO_ADDRESS;
