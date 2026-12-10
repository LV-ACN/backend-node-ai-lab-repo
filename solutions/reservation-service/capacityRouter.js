// REFERENCE IMPLEMENTATION ONLY -- pre-lab setup section 3 (the 20%
// overbooking feature). NEW file -- drop into src/routes/capacityRouter.js
// only if you didn't finish building this feature in the pre-lab exercise;
// see Section 1's Readiness check for the full catch-up procedure.
//
// Mount in src/app.js alongside the existing routes:
//   const capacityRouter = require('./routes/capacityRouter');
//   app.use('/api/properties', capacityRouter);
const { Router } = require('express');
const reservationService = require('../services/reservationService');

// Read-only -- no capacity math here, just translating the route into the
// same reservationService.getCapacity() call the REST path (Section 1's
// pre-lab feature) and the MCP tools (Section 2) use.
const router = Router();

router.get('/:propertyId/rooms/:roomType/capacity', async (req, res, next) => {
  try {
    const result = await reservationService.getCapacity(req.params.propertyId, req.params.roomType);
    res.json(result);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
