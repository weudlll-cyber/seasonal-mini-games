/**
 * @file   apps/server/test/chatProvider.integration.test.ts
 * @module server/test
 * @brief  The chat's three providers with Postgres and the gateway (moved out of
 *         ./chat.integration.test to keep that file under the size limit).
 *
 * Responsibility: with the provider `none` or `hostEmbed` the routes and intents answer
 *                 CHAT_DISABLED, /chat/config names the provider, the CSP frames the host chat,
 *                 and the builtin chat works again once the settings are put back. Settings are
 *                 restored, the match aborted and the chat rows removed.
 * Depends on:     vitest, ./chatKit, ./harness, ./session, ./socketKit
 * Spec:           docs/spec/07-integration.md §2; docs/spec/09-testing-strategy.md §2
 */
import type { ChatConfigView, ChatRoomView } from '@smg/contracts';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { inRoom, removeChatRows, say, setSettings, until, type InRoom } from './chatKit.js';
import { SUITE_TIMEOUT_MS } from './harness.js';
import { signIn, type Client } from './session.js';
import { startSocketKit, type SocketKit } from './socketKit.js';

let kit: SocketKit;
let admin: Client;
let code: string;
let room: ChatRoomView;
let p1: InRoom;
const restore: (() => Promise<void>)[] = [];

beforeAll(async () => {
  kit = await startSocketKit();
  admin = await signIn(kit.harness.built.fastify, 'admin');
  // Dev accounts are new: without this they would wait 10 s between two messages.
  restore.push(
    await setSettings(admin, 'chat', {
      'chat.newAccountSlowModeHours': { value: 0 },
      'chat.rateMessages': { value: 50 },
    }),
  );
  code = await kit.openMatch(['player-1', 'player-2']);
  room = (await kit.clients['player-1'].get(`/api/v1/chat/rooms/match/${code}`)).json();
  p1 = await inRoom(kit, kit.clients['player-1'].cookie, room.id);
}, SUITE_TIMEOUT_MS);

afterAll(async () => {
  for (const r of restore.reverse()) await r();
  await kit.clients.host.post(`/api/v1/matches/${code}/abort`, { reason: 'test done' });
  await removeChatRows(kit);
  await kit.close();
});

describe('the provider', () => {
  const config = async () =>
    (await kit.clients['player-1'].get('/api/v1/chat/config')).json<ChatConfigView>();

  it('answers CHAT_DISABLED with none and hostEmbed, and frames the host chat', async () => {
    const back = await setSettings(admin, 'integrations', {
      'integrations.chatProvider': { value: 'none' },
    });
    try {
      expect(await config()).toEqual({ provider: 'none', hostChatUrl: null });
      const lobby = await kit.clients['player-1'].get('/api/v1/chat/rooms/lobby');
      expect(lobby.json()).toMatchObject({ code: 'CHAT_DISABLED' });
      expect(lobby.statusCode).toBe(409);
      expect(await say(kit, p1, room.id, 'anyone?')).toMatchObject({ code: 'CHAT_DISABLED' });
      expect(await kit.send(p1.socket, 'chat.join', { roomId: room.id })).toMatchObject({
        code: 'CHAT_DISABLED',
      });
      expect((await admin.get('/api/v1/admin/profanity-lists')).statusCode).toBe(200);
      expect((await admin.get('/api/v1/admin/chat/sanctions')).statusCode).toBe(409);
      const url = 'https://chat.example/embed/chat?room=mini-games';
      // `back` puts the overrides from before 'none' back, so this one needs no own restore.
      await setSettings(admin, 'integrations', {
        'integrations.chatProvider': { value: 'hostEmbed' },
        'integrations.hostChatUrl': { value: url },
      });
      expect(await config()).toEqual({ provider: 'hostEmbed', hostChatUrl: url });
      expect((await kit.clients['player-1'].get('/api/v1/chat/rooms/lobby')).statusCode).toBe(409);
      await until(async () => {
        const csp = (await kit.clients['player-1'].get('/api/v1/chat/config')).headers[
          'content-security-policy'
        ];
        return String(csp).includes('frame-src https://chat.example');
      });
    } finally {
      await back();
    }
    expect(await config()).toEqual({ provider: 'builtin', hostChatUrl: null });
    expect((await say(kit, p1, room.id, 'back on')).ok).toBe(true);
  });
});
