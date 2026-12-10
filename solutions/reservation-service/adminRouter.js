// REFERENCE IMPLEMENTATION ONLY -- pre-lab setup section 3 (the 20%
// overbooking feature). NEW file -- drop into src/routes/adminRouter.js
// only if you didn't finish building this feature in the pre-lab exercise;
// see Section 1's Readiness check for the full catch-up procedure.
//
// Mount in src/app.js alongside the existing routes:
//   const adminRouter = require('./routes/adminRouter');
//   app.use('/api/admin', adminRouter);
const { Router } = require('express');
const overbookingPolicy = require('../services/overbookingPolicy');

// Runtime admin override of a property's overbooking percentage -- a
// separate operation from the booking flow itself (spec.md's Non-Goals).
const router = Router();

router.get('/properties/:propertyId/overbooking-percentage', (req, res) => {
  res.json({ percentage: overbookingPolicy.getPercentage(req.params.propertyId) });
});

router.put('/properties/:propertyId/overbooking-percentage', (req, res) => {
  try {
    overbookingPolicy.setPercentage(req.params.propertyId, req.body.percentage);
    res.json({ percentage: req.body.percentage });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

module.exports = router;
