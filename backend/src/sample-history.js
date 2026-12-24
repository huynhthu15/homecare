import { addVisit, at } from "./sample-visits.js";
import { catalogue } from "./seed-data.js";
import { technicians } from "./sample-people.js";

const comments = {
  5: ["Đến đúng giờ, làm gọn gàng.", "Rất hài lòng, sẽ đặt lại.", "Giải thích rõ trước khi làm.", "Nhiệt tình, dọn sạch sau khi xong.", "Nhanh và cẩn thận."],
  4: ["Làm tốt, đến trễ một chút.", "Ổn, giá hợp lý.", "Tốt, nhưng cần hướng dẫn kỹ hơn."],
  3: ["Tạm được, phải nhắc lau lại sàn."]
};
const tagsFor = { 5: ["Đúng giờ", "Gọn gàng"], 4: ["Thân thiện"], 3: [] };
const clocks = ["08:30", "10:30", "13:30", "15:30"];
const gateways = ["vnpay", "momo", "napas", "cash"];

/** The same numbers every time, so screenshots and tests do not change from run to run. */
function randomizer(seed) {
  let state = seed;
  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  };
}

/** A year of finished visits for customers three to six, busier in recent months. */
export function addPastVisits(db, now) {
  const random = randomizer(347);
  const pick = (list) => list[Math.floor(random() * list.length)];
  let number = 20001;

  for (let day = -360; day <= -3; day += 2 + Math.floor(random() * (day < -180 ? 7 : 4))) {
    const service = pick(catalogue.services);
    const technician = pick(technicians.filter((item) => item.domains.includes(service.domain)));
    const rating = random() < 0.7 ? 5 : random() < 0.8 ? 4 : 3;
    addVisit(db, {
      number: number++, customer: 3 + Math.floor(random() * 4), service: service.id, technician: technician.id, gateway: pick(gateways),
      scheduled: at(now, day, pick(clocks)), reached: "Hoàn thành",
      ...(random() < 0.08 && { cancelled: pick(["Bận đột xuất", "Đã tự sửa được", "Muốn đổi dịch vụ khác"]) }),
      ...(random() < 0.55 && { review: [rating, pick(comments[rating]), tagsFor[rating]] })
    });
  }
}
