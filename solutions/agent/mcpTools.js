// REFERENCE IMPLEMENTATION ONLY -- Section 2.
//
// Drop this file into src/agent/ and mount it from app.js. Verified against
// @modelcontextprotocol/sdk 1.32.2 with a real MCP client (listTools +
// callTool round trip) -- confirm the API still matches if your installed
// version is newer, since this SDK's surface moves faster than the plain
// Express code elsewhere in this repo.
//
//   npm install @modelcontextprotocol/sdk zod
//
// app.js wiring (stateless mode -- simplest for a lab, no session store).
// app.js already calls app.use(express.json()) globally, so req.body is
// already parsed here -- don't add a second express.json() on this route,
// it will try to re-read an already-consumed request stream:
//
//   const { createMcpTransport } = require('./agent/mcpTools');
//   app.post('/mcp', (req, res) => {
//     createMcpTransport().handleRequest(req, res, req.body);
//   });
//
// Every tool handler below calls services/reservationService.js or
// clients/inventoryClient.js directly -- no capacity math here, no second
// HTTP client pointed at this same app.
const { McpServer } = require('@modelcontextprotocol/sdk/server/mcp.js');
const { StreamableHTTPServerTransport } = require('@modelcontextprotocol/sdk/server/streamableHttp.js');
const { z } = require('zod');
const reservationService = require('../services/reservationService');

// Every tool below calls reservationService directly, including for
// capacity and availability: reservationService.getCapacity()/
// checkAvailability() are the single source of truth for the overbooking
// formula (pre-lab setup section 3), so this file never recomputes it.
function buildServer() {
  const server = new McpServer({ name: 'reservation-agent', version: '1.0.0' });

  server.registerTool(
    'get_property_capacity',
    {
      description: 'Read the published rooms, booked rooms and available rooms for a property and room type. Read-only.',
      inputSchema: { propertyId: z.string(), roomType: z.string() },
    },
    async ({ propertyId, roomType }) => {
      const info = await reservationService.getCapacity(propertyId, roomType);
      const result = {
        publishedRooms: info.publishedRooms,
        bookedRooms: info.bookedRooms,
        available: info.available,
      };
      return { content: [{ type: 'text', text: JSON.stringify(result) }] };
    }
  );

  server.registerTool(
    'check_overbooking_availability',
    {
      description:
        'Check whether a given number of rooms can currently be booked for a property and room type, without booking them. Read-only.',
      inputSchema: { propertyId: z.string(), roomType: z.string(), rooms: z.number().int().positive() },
    },
    async ({ propertyId, roomType, rooms }) => {
      const result = await reservationService.checkAvailability(propertyId, roomType, rooms);
      return { content: [{ type: 'text', text: JSON.stringify(result) }] };
    }
  );

  server.registerTool(
    'create_reservation',
    {
      description:
        'Create a reservation for a property, room type, number of rooms and guest. Books exactly the requested number of rooms, or returns the service\'s rejection reason unchanged. State-changing -- requires confirmed: true, which must only be set after the user has explicitly agreed to this exact booking in the conversation; never infer consent from the request\'s wording alone.',
      inputSchema: {
        propertyId: z.string(),
        roomType: z.string(),
        rooms: z.number().int().positive(),
        guestName: z.string(),
        guestEmail: z.string(),
        checkIn: z.string(),
        checkOut: z.string(),
        confirmed: z.boolean(),
      },
    },
    async (input) => {
      // Section 4 hardening: reject before ever calling the service if the
      // caller hasn't set confirmed: true -- same rule Section 5's A2A
      // interface enforces for this same operation.
      if (input.confirmed !== true) {
        throw new Error('create_reservation requires confirmed: true');
      }
      // BookingRejectedError propagates as-is -- the tool layer never
      // soft-catches or rewords the service's rejection reason. The SDK
      // itself catches the throw and returns it as a tool result with
      // isError: true and the message as the content text (verified:
      // 1.32.2), so the agent sees the real rejection, not a transport error.
      const response = await reservationService.book(input);
      return { content: [{ type: 'text', text: JSON.stringify(response) }] };
    }
  );

  return server;
}

// Stateless Streamable HTTP: a fresh transport (and server) per request is
// the simplest correct option for a training lab with one client. A
// production deployment would instead manage sessions via the
// Mcp-Session-Id header -- see the SDK docs.
function createMcpTransport() {
  const transport = new StreamableHTTPServerTransport({ sessionIdGenerator: undefined });
  buildServer().connect(transport);
  return transport;
}

module.exports = { createMcpTransport };
