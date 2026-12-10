// REFERENCE IMPLEMENTATION ONLY -- pre-lab setup section 3 (the 20%
// overbooking feature). NEW file -- drop into
// src/services/overbookingPolicy.js only if you didn't finish building
// this feature in the pre-lab exercise; see Section 1's Readiness check
// for the full catch-up procedure.
//
// Per-property runtime override of the overbooking percentage, falling
// back to the default (20). In-memory only -- overrides reset when
// reservation-service restarts, which is acceptable for this lab (spec.md's
// Non-Goals / plan.md's Assumptions and limits).
const DEFAULT_PERCENTAGE = Number(process.env.OVERBOOKING_DEFAULT_PERCENTAGE || 20);

const overrides = new Map();

function getPercentage(propertyId) {
  return overrides.has(propertyId) ? overrides.get(propertyId) : DEFAULT_PERCENTAGE;
}

function setPercentage(propertyId, percentage) {
  if (typeof percentage !== 'number' || Number.isNaN(percentage) || percentage < 0 || percentage > 100) {
    throw new RangeError(`Overbooking percentage must be between 0 and 100, got ${percentage}`);
  }
  overrides.set(propertyId, percentage);
}

module.exports = { getPercentage, setPercentage, DEFAULT_PERCENTAGE };
