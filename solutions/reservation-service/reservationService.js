// REFERENCE IMPLEMENTATION ONLY -- pre-lab setup section 3 (the 20%
// overbooking feature). REPLACES the existing file at
// src/services/reservationService.js only if you didn't finish building
// this feature in the pre-lab exercise; see Section 1's Readiness check
// for the full catch-up procedure.
//
// What changed from the starter version: book() now applies the
// overbooking formula (Math.floor(publishedRooms * (1 + percentage/100)))
// instead of the strict capacity === publishedRooms cap, under an
// async mutex keyed by propertyId + roomType that covers the whole
// read-check-increment sequence (plan.md's concurrency guard), and logs
// every decision via bookingAuditLogger. getCapacity()/checkAvailability()
// are new -- the single source of truth the MCP tools (Section 2), the
// A2A interface (Section 5) and the new capacity route all call, instead
// of each recomputing the formula themselves.
const inventoryClient = require('../clients/inventoryClient');
const overbookingPolicy = require('./overbookingPolicy');
const bookingAuditLogger = require('./bookingAuditLogger');
const { BookingRejectedError, ReservationNotFoundError } = require('../errors');

const reservations = new Map();
let sequence = 100000;

// Per-(propertyId, roomType) async mutex: each key's promise chain
// serializes the whole read-check-increment sequence for that key, so two
// concurrent bookings for the same key can never both pass the check
// before either increments (see
// solutions/specs/001-overbooking-allowance/plan.md).
const locks = new Map();
function withLock(key, fn) {
  const previous = locks.get(key) || Promise.resolve();
  const run = previous.catch(() => {}).then(fn);
  locks.set(key, run.catch(() => {}));
  return run;
}

function capacityFor(inventory, percentage) {
  return Math.floor(inventory.publishedRooms * (1 + percentage / 100));
}

async function book(request) {
  return withLock(`${request.propertyId}|${request.roomType}`, async () => {
    const inventory = await inventoryClient.getInventory(request.propertyId, request.roomType);
    const percentage = overbookingPolicy.getPercentage(request.propertyId);
    const capacity = capacityFor(inventory, percentage);
    const available = capacity - inventory.bookedRooms;

    if (request.rooms > available) {
      bookingAuditLogger.rejected({
        propertyId: request.propertyId,
        roomType: request.roomType,
        inventory,
        percentage,
        capacity,
        rooms: request.rooms,
      });
      throw new BookingRejectedError(
        `Not enough available ${request.roomType} rooms at ${request.propertyId}: ${request.rooms} requested, ${available} available`
      );
    }

    await inventoryClient.incrementBooked(request.propertyId, request.roomType, request.rooms);

    const reservationNumber = `BWR-${sequence++}`;
    const response = {
      reservationNumber,
      propertyId: request.propertyId,
      roomType: request.roomType,
      rooms: request.rooms,
      guestName: request.guestName,
      checkIn: request.checkIn,
      checkOut: request.checkOut,
    };

    reservations.set(reservationNumber, response);
    bookingAuditLogger.accepted({
      propertyId: request.propertyId,
      roomType: request.roomType,
      inventory,
      percentage,
      capacity,
      rooms: request.rooms,
      reservationNumber,
    });
    return response;
  });
}

function find(reservationNumber) {
  const response = reservations.get(reservationNumber);
  if (!response) {
    throw new ReservationNotFoundError(`No reservation found with number ${reservationNumber}`);
  }
  return response;
}

async function getCapacity(propertyId, roomType) {
  const inventory = await inventoryClient.getInventory(propertyId, roomType);
  const percentage = overbookingPolicy.getPercentage(propertyId);
  const capacity = capacityFor(inventory, percentage);
  const available = capacity - inventory.bookedRooms;
  return { publishedRooms: inventory.publishedRooms, bookedRooms: inventory.bookedRooms, percentage, capacity, available };
}

async function checkAvailability(propertyId, roomType, rooms) {
  const info = await getCapacity(propertyId, roomType);
  return { canBook: rooms <= info.available, available: info.available };
}

// Test-only escape hatch so Jest can reset in-memory state between cases,
// the same way restarting reservation-service does in the lab.
function _reset() {
  reservations.clear();
  sequence = 100000;
}

module.exports = { book, find, getCapacity, checkAvailability, _reset };
