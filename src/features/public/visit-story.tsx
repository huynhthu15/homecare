import { cardClass } from '@/components/ui/card'

const story = [
  { time: 'Tối hôm trước', text: 'Chị Hà đặt vệ sinh máy lạnh lúc 09:00, giá 192.000 đ.' },
  { time: '08:35', text: 'Kỹ thuật viên lên đường. Chị thấy vị trí trên bản đồ.' },
  { time: '09:02', text: 'Đến nơi, chụp ảnh trước khi làm.' },
  { time: '10:05', text: 'Làm xong. Ảnh trước và sau nằm trong lịch hẹn.' },
]

/** What a visit is like, told with times instead of numbered steps. */
export const VisitStory = () => (
  <div className={`${cardClass} p-5 sm:p-6`}>
    <h3 className="text-lg font-semibold">Một lần hẹn diễn ra thế nào</h3>
    <ol className="mt-4 space-y-4">
      {story.map((item) => (
        <li key={item.time}>
          <p className="text-sm font-semibold text-primary">{item.time}</p>
          <p>{item.text}</p>
        </li>
      ))}
    </ol>
  </div>
)
