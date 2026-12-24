import assert from "node:assert/strict";
import { test } from "node:test";
import { isActiveStatus, vnDateKey } from "../src/booking-jobs.js";
import { createSampleData } from "../src/sample-data.js";

// Early morning, midnight, noon and the last evening of the year, all in Vietnam.
const moments = ["2026-12-24T01:10:00Z", "2026-12-24T17:00:00Z", "2027-03-01T05:00:00Z", "2026-12-31T16:40:00Z"];

for (const moment of moments) {
  test(`sample data is consistent when created at ${moment}`, () => {
    const now = new Date(moment);
    const db = createSampleData(now);
    const find = (list, id) => db[list].find((item) => item.id === id);
    assert.ok(db.bookings.length > 60);
    assert.equal(new Set(db.bookings.map((item) => item.id)).size, db.bookings.length);

    for (const booking of db.bookings) {
      const label = `${booking.id} ${booking.status}`;
      assert.ok(find("users", booking.userId) && find("services", booking.serviceId) && find("technicians", booking.technicianId), label);
      assert.ok(Date.parse(booking.createdAt) < now.getTime(), `${label} was created in the future`);
      if (isActiveStatus(booking.status) && booking.status !== "Chờ xác nhận thanh toán") {
        assert.ok(vnDateKey(new Date(booking.scheduledAt)) >= vnDateKey(new Date(now.getTime() - 2 * 3_600_000)), `${label} is overdue`);
      }
      if (booking.paymentId) assert.ok(find("payments", booking.paymentId).amount >= booking.amount, label);
      if (booking.reviewId) assert.equal(find("reviews", booking.reviewId).bookingId, booking.id);
    }
    for (const job of db.technicianJobs) {
      const times = job.history.map((item) => Date.parse(item.at));
      assert.deepEqual(times, [...times].sort((a, b) => a - b), `${job.id} history runs backwards`);
      assert.ok(times.at(-1) <= now.getTime(), `${job.id} history lies in the future`);
      assert.equal(job.history.at(-1).status, job.status);
      assert.equal(find("bookings", job.bookingId).technicianId, job.technicianId);
    }
    for (const review of db.reviews) assert.ok(Date.parse(review.createdAt) < now.getTime(), review.id);
  });
}

test("the same moment always gives the same data", () => {
  assert.deepEqual(createSampleData(new Date(moments[0])), createSampleData(new Date(moments[0])));
});
