// REFERENCE IMPLEMENTATION ONLY -- pre-lab setup section 3 (the 20%
// overbooking feature). REPLACES the existing file at src/app.js only if
// you didn't finish building this feature in the pre-lab exercise; see
// Section 1's Readiness check for the full catch-up procedure.
//
// Only addition vs. the starter file: mounting capacityRouter and
// adminRouter alongside the existing reservationsRouter.
const express = require('express');
const reservationsRouter = require('./routes/reservationsRouter');
const capacityRouter = require('./routes/capacityRouter');
const adminRouter = require('./routes/adminRouter');
const { errorHandler } = require('./errors');

const app = express();
app.use(express.json());

app.get('/health', (req, res) => {
  res.json({ status: 'UP' });
});

app.use('/api/reservations', reservationsRouter);
app.use('/api/properties', capacityRouter);
app.use('/api/admin', adminRouter);

// Agent interfaces (MCP in Section 2, A2A in Section 5) get mounted here
// too, alongside the REST routes above -- same app, same service module,
// no second process.

app.use(errorHandler);

module.exports = app;
