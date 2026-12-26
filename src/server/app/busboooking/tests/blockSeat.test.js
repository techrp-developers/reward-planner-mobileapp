const test = require("node:test");
const assert = require("node:assert/strict");

function stub(name, exports) {
  const file = require.resolve(name);
  require.cache[file] = { id: file, filename: file, loaded: true, exports };
}

test("blockSeat forwards validated passengers and saves the pending booking", async () => {
  const connection = {
    async beginTransaction() {},
    async commit() {},
    async rollback() {},
    release() {},
  };
  let sent, saved, order;
  stub("../../../config/database", { getConnection: async () => connection });
  stub("../../service/v1/middlewares/razorpay", {});
  stub("../models/busModel", {});
  stub("../services/bookingService", {});
  stub("../services/refundService", {});
  stub("../../../services/alertService", {});
  stub("../models/busBookingOrderModel", {
    async create(data) {
      order = data;
      return { id: 123, order_ref: "test-order" };
    },
    async createPassengers(id, passengers) { saved = passengers; },
  });
  stub("../utils/srdvClient", {
    async post(url, body) {
      sent = body.Passengers;
      return { data: { BlockKey: "test-block", Price: 750 } };
    },
  });
  process.env.SRDV_BLOCK_URL = "https://provider.invalid/block";
  process.env.SRDV_API_TOKEN = "test";
  const { blockSeat } = require("../controllers/busController");
  const body = {
    traceId: "123", resultIndex: "bus-123", refId: "ref-123",
    boardingPointId: "1", droppingPointId: "2",
    passengers: [{
      Title: "Mr", FirstName: "Test", LastName: "Passenger", Gender: "1",
      Age: "31", IdType: "", IdNumber: "", LeadPassenger: true, SeatName: "A1", Address: "Test Address",
      Email: "test@example.com", PhoneNo: "9876543210", Seat: { SeatFare: 1 },
    }],
  };
  const res = {
    status(code) { this.code = code; return this; },
    json(value) { this.body = value; },
  };
  await blockSeat({ user: { user_id: 1 }, body }, res);
  assert.equal(res.code, 200, res.body.message);
  assert.equal(sent[0].Age, 31);
  assert.equal(sent[0].SeatName, "A1");
  assert.equal(sent[0].Seat, undefined);
  assert.deepEqual(saved, sent);
  assert.equal(order.seat_count, 1);
  assert.equal(res.body.payableAmount, 750);
  assert.equal(res.body.localOrderId, 123);
  assert.deepEqual(res.body.passengers, sent);
});
