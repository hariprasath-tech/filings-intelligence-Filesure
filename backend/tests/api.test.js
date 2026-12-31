import request from 'supertest';
import { describe, expect, it } from 'vitest';
import app from '../src/app.js';

describe('Backend API routes & error handling', () => {
  it('GET /api/health returns 503 when database is disconnected', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(503);
    expect(res.body).toEqual({ api: 'ok', db: 'disconnected' });
  });

  it('GET /api/story returns 503 when database is disconnected', async () => {
    const res = await request(app).get('/api/story');
    expect(res.status).toBe(503);
    expect(res.body.error).toMatch(/Database is currently unavailable/i);
  });

  it('GET /api/unknown returns 404 JSON error', async () => {
    const res = await request(app).get('/api/unknown');
    expect(res.status).toBe(404);
    expect(res.body.error).toMatch(/Route not found/i);
  });

  it('POST /api/analyze rejects empty object {} with 400', async () => {
    const res = await request(app).post('/api/analyze').send({});
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/company/i);
  });

  it('POST /api/analyze rejects empty array [] with 400', async () => {
    const res = await request(app).post('/api/analyze').send([]);
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/expected a JSON object/i);
  });

  it('POST /api/analyze rejects wrong types & MongoDB operator injection with 400', async () => {
    const wrongTypes = await request(app)
      .post('/api/analyze')
      .send({ company: 12345, filings: 'not-an-array' });
    expect(wrongTypes.status).toBe(400);

    const injection = await request(app)
      .post('/api/analyze')
      .send({
        company: 'Test Co',
        filings: [{ form: 'Accounts', $where: '1===1' }],
      });
    expect(injection.status).toBe(400);
    expect(injection.body.error).toMatch(/\$/);
  });

  it('POST /api/analyze rejects invalid JSON syntax with 400', async () => {
    const res = await request(app)
      .post('/api/analyze')
      .set('Content-Type', 'application/json')
      .send('{bad json');
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/Invalid JSON body/i);
  });

  it('POST /api/analyze rejects very large body (> 1 MB) with 413', async () => {
    const hugeNote = 'x'.repeat(1024 * 1024 + 2048);
    const res = await request(app)
      .post('/api/analyze')
      .send({
        company: 'Big Co',
        filings: [{ form: 'Accounts', filed: '2024-10-01', note: hugeNote }],
      });
    expect(res.status).toBe(413);
    expect(res.body.error).toMatch(/Payload too large/i);
  });

  it('POST /api/analyze handles very long text and many years (25 years)', async () => {
    const manyFilings = Array.from({ length: 25 }, (_, idx) => ({
      id: `F${1000 + idx}`,
      form: 'Accounts',
      filed: `${2001 + idx}-10-15`,
      financial_year: `${2000 + idx}-${String(2001 + idx).slice(-2)}`,
      unit: 'lakhs',
      revenue: 50 + idx * 5,
      profit: 5 + idx,
      note: 'Long description '.repeat(20),
    }));

    const res = await request(app)
      .post('/api/analyze')
      .send({
        company: 'Quarter Century Packaging Ltd',
        filings: manyFilings,
      });

    expect(res.status).toBe(200);
    expect(res.body.company).toEqual({ name: 'Quarter Century Packaging Ltd' });
    expect(res.body.years).toHaveLength(25);
    expect(res.body.years[0].year).toBe(2000);
    expect(res.body.years[24].year).toBe(2024);
  });

  it('POST /api/ask rejects empty or >500-char questions and invalid payloads with 400', async () => {
    const emptyQ = await request(app).post('/api/ask').send({ question: '   ' });
    expect(emptyQ.status).toBe(400);

    const longQ = await request(app)
      .post('/api/ask')
      .send({ question: 'a'.repeat(501) });
    expect(longQ.status).toBe(400);

    const badPayload = await request(app)
      .post('/api/ask')
      .send({ question: 'What is revenue?', payload: { company: '', filings: [] } });
    expect(badPayload.status).toBe(400);
  });

  it('POST /api/ask answers from payload in basic mode, flags unreliable years, and reports missing facts', async () => {
    const samplePayload = {
      company: 'Test Packaging Pvt Ltd',
      filings: [
        {
          id: 'T1',
          form: 'Accounts',
          filed: '2023-10-29',
          financial_year: '2022-23',
          unit: 'lakhs',
          revenue: 638,
          profit: 54,
        },
        {
          id: 'T2',
          form: 'Accounts',
          filed: '2024-10-30',
          financial_year: '2023-24',
          unit: 'lakhs',
          revenue: 8.91,
          profit: 0.77,
        },
      ],
    };

    const resRev = await request(app)
      .post('/api/ask')
      .send({ question: 'What is the latest reliable revenue?', payload: samplePayload });
    expect(resRev.status).toBe(200);
    expect(resRev.body.mode).toBe('basic');
    expect(resRev.body.answer).toMatch(/2022-23/);
    expect(resRev.body.answer).toMatch(/638/);

    const resUnreliable = await request(app)
      .post('/api/ask')
      .send({ question: 'What happened in 2023-24?', payload: samplePayload });
    expect(resUnreliable.status).toBe(200);
    expect(resUnreliable.body.answer).toMatch(/unreliable/i);

    const resMissing = await request(app)
      .post('/api/ask')
      .send({ question: 'What is the employee count?', payload: samplePayload });
    expect(resMissing.status).toBe(200);
    expect(resMissing.body.answer).toMatch(/not in the filings/i);
  });
});
