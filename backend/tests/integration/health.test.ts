import { describe,it,expect } from 'vitest';
import request from 'supertest';
import {createApp} from '../../src/app.js';
const app=createApp({FRONTEND_URL:'http://localhost:5173'});
describe('API foundation',()=>{
  it('returns a successful health check',async()=>{
    const response=await request(app).get('/api/health');
    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({status:'ok',service:'bakhsh-api'});
  });
  it('returns a safe structured 404',async()=>{
    const response=await request(app).get('/api/does-not-exist');
    expect(response.status).toBe(404);
    expect(response.body.error.code).toBe('NOT_FOUND');
  });
  it('sends security headers',async()=>{
    const response=await request(app).get('/api/health');
    expect(response.headers['x-content-type-options']).toBe('nosniff');
  });
});