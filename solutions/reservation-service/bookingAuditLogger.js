// REFERENCE IMPLEMENTATION ONLY -- pre-lab setup section 3 (the 20%
// overbooking feature). NEW file -- drop into
// src/services/bookingAuditLogger.js only if you didn't finish building
// this feature in the pre-lab exercise; see Section 1's Readiness check
// for the full catch-up procedure.
//
// One structured log line per booking decision, accepted or rejected,
// carrying every field an operator would need to explain the decision from
// the log alone (spec.md FR-6 / plan.md's Observability row).
function accepted({ propertyId, roomType, inventory, percentage, capacity, rooms, reservationNumber }) {
  console.log(
    `[booking-audit] accepted propertyId=${propertyId} roomType=${roomType} ` +
      `publishedRooms=${inventory.publishedRooms} bookedRooms=${inventory.bookedRooms} ` +
      `percentage=${percentage} capacity=${capacity} requestedRooms=${rooms} ` +
      `reservationNumber=${reservationNumber}`
  );
}

function rejected({ propertyId, roomType, inventory, percentage, capacity, rooms }) {
  console.log(
    `[booking-audit] rejected propertyId=${propertyId} roomType=${roomType} ` +
      `publishedRooms=${inventory.publishedRooms} bookedRooms=${inventory.bookedRooms} ` +
      `percentage=${percentage} capacity=${capacity} requestedRooms=${rooms}`
  );
}

module.exports = { accepted, rejected };
