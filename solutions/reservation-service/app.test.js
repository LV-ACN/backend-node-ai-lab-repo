// REFERENCE IMPLEMENTATION ONLY -- pre-lab setup section 3 (the 20%
// overbooking feature). REPLACES the existing file at test/app.test.js
// only if you didn't finish building this feature in the pre-lab exercise;
// see Section 1's Readiness check for the full catch-up procedure.
//
// Adds allowance-aware assertions on top of the starter's health check,
// with inventoryClient replaced by a jest.mock double so no running
// inventory-service is needed to run this test (same convention as
// reservation-service/reference/sampleStockApi.test.js).
const request = require('supertest');

jest.mock('../src/clients/inventoryClient');
const inventoryClient = require('../src/clients/inventoryClient');

const app = require('../src/app');
const reservationService = require('../src/services/reservationService');

describe('reservation-service', () => {
  beforeEach(() => {
    reservationService._reset();
    jest.clearAllMocks();
  });

  test('health check responds UP', async () => {
    const response = await request(app).get('/health');
    expect(response.status).toBe(200);
    expect(response.body).toEqual({ status: 'UP' });
  });

  test('capacity endpoint applies the default 20% allowance', async () => {
    // spec.md's user scenario: 10 published, 20% allowance -> capacity 12.
    inventoryClient.getInventory.mockResolvedValue({ publishedRooms: 10, bookedRooms: 0 });

    const response = await request(app).get('/api/properties/BLR-001/rooms/DELUXE/capacity');

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      publishedRooms: 10,
      bookedRooms: 0,
      percentage: 20,
      capacity: 12,
      available: 12,
    });
  });

  test('booking within the allowance is accepted', async () => {
    inventoryClient.getInventory.mockResolvedValue({ publishedRooms: 10, bookedRooms: 11 });
    inventoryClient.incrementBooked.mockResolvedValue({ publishedRooms: 10, bookedRooms: 12 });

    const response = await request(app).post('/api/reservations').send({
      propertyId: 'BLR-001',
      roomType: 'DELUXE',
      rooms: 1,
      guestName: 'Asha Rao',
      guestEmail: 'asha@example.com',
      checkIn: '2026-01-10',
      checkOut: '2026-01-12',
    });

    expect(response.status).toBe(201);
    expect(response.body.reservationNumber).toMatch(/^BWR-/);
  });

  test('booking beyond the allowance is rejected with 409', async () => {
    inventoryClient.getInventory.mockResolvedValue({ publishedRooms: 10, bookedRooms: 11 });

    const response = await request(app).post('/api/reservations').send({
      propertyId: 'BLR-001',
      roomType: 'DELUXE',
      rooms: 2,
      guestName: 'Asha Rao',
      guestEmail: 'asha@example.com',
      checkIn: '2026-01-10',
      checkOut: '2026-01-12',
    });

    expect(response.status).toBe(409);
    expect(response.body.error).toBeDefined();
    expect(inventoryClient.incrementBooked).not.toHaveBeenCalled();
  });
});
