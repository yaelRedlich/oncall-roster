import request from 'supertest';
import { createApp } from '../../src/app';

export const app = createApp();

/** Logs in and returns an agent that keeps the auth cookie for the following requests. */
export async function loginAs(credentials: { email: string; password: string }) {
  const agent = request.agent(app);
  await agent.post('/api/auth/login').send(credentials).expect(200);
  return agent;
}
