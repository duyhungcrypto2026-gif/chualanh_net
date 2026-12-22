export interface QuizOption {
  id: string;
  label: string;
  score: number; // negative = nghiêng Âm, 0 = quân bình, positive = nghiêng Dương
}

export interface QuizQuestion {
  id: string;
  question: string;
  options: QuizOption[];
}

export interface QuizEvaluation {
  totalScore: number;
  profile: 'strongly_yin' | 'balanced' | 'strongly_yang';
  title: string;
  summary: string;
  recommendedFoodSlugs: string[];
  recommendedProtocolSlug: string;
  ctaSlug: string;
  dailyMicroSwap: string;
}

export const YIN_YANG_QUIZ_QUESTIONS: QuizQuestion[] = [
  {
    id: 'q1-grain',
    question: 'Nguồn tinh bột chính trong bữa cơm hôm nay của bạn là gì?',
    options: [
      { id: 'a', label: 'Bánh ngọt, bún phở trắng hoặc mì ăn liền', score: -2 },
      { id: 'b', label: 'Cơm gạo trắng nấu mềm ăn kèm rau canh', score: -1 },
      { id: 'c', label: 'Cơm gạo lứt đỏ hoặc ngũ cốc nguyên hạt nhai kỹ', score: 0 },
      { id: 'd', label: 'Ít tinh bột, nhiều thịt nướng hoặc đồ chiên mặn', score: 2 },
    ],
  },
  {
    id: 'q2-drink',
    question: 'Thức uống bạn dùng nhiều nhất từ sáng đến chiều?',
    options: [
      { id: 'a', label: 'Trà sữa, nước ngọt có gas hoặc nước đá lạnh', score: -2 },
      { id: 'b', label: 'Cà phê sữa đá hoặc nước ép trái cây nhiều đường', score: -1 },
      { id: 'c', label: 'Nước ấm lọc hoặc trà gạo lứt rang (Bancha)', score: 0 },
      { id: 'd', label: 'Ít uống nước, chỉ uống cà phê đen đậm hoặc rượu bia', score: 2 },
    ],
  },
  {
    id: 'q3-dinner-time',
    question: 'Bạn thường kết thúc bữa ăn tối vào khung giờ nào?',
    options: [
      { id: 'a', label: 'Sau 20h30, thường ăn thêm trái cây lạnh hoặc đồ ngọt khuya', score: -2 },
      { id: 'b', label: 'Khoảng 19h30 – 20h30', score: -1 },
      { id: 'c', label: 'Trước 18h30 với canh rau củ ấm bụng', score: 0 },
      { id: 'd', label: 'Ăn muộn kèm nhiều thịt đỏ, món chiên xào đậm muối', score: 2 },
    ],
  },
  {
    id: 'q4-body-signal',
    question: 'Cảm giác cơ thể dễ nhận thấy nhất của bạn vài ngày gần đây?',
    options: [
      { id: 'a', label: 'Lạnh tay chân, hay buồn ngủ sau ăn, bụng dễ đầy hơi', score: -2 },
      { id: 'b', label: 'Năng lượng lên xuống thất thường vào cuối buổi chiều', score: -1 },
      { id: 'c', label: 'Bụng nhẹ, ngủ sâu và thức dậy tương đối tỉnh táo', score: 0 },
      { id: 'd', label: 'Khô miệng, nóng trong người, vai gáy căng cứng khó thả lỏng', score: 2 },
    ],
  },
  {
    id: 'q5-chewing',
    question: 'Tốc độ ăn bữa chính trung bình của bạn là bao lâu?',
    options: [
      { id: 'a', label: 'Dưới 10 phút, vừa ăn vừa xem điện thoại', score: -1 },
      { id: 'b', label: 'Khoảng 10 – 15 phút, nuốt nhanh', score: 0 },
      { id: 'c', label: 'Trên 20 phút, nhai kỹ từng miếng và tập trung', score: 0 },
      { id: 'd', label: 'Ăn nhanh nhiều món mặn, khô và ít rau canh', score: 1 },
    ],
  },
];

export function evaluateYinYangQuiz(selectedScores: number[]): QuizEvaluation {
  const totalScore = selectedScores.reduce((sum, val) => sum + val, 0);

  if (totalScore <= -3) {
    return {
      totalScore,
      profile: 'strongly_yin',
      title: 'Bữa ăn đang nghiêng Âm (Lạnh & nhiều đường tinh chế)',
      summary:
        'Cơ thể có xu hướng mất ấm bụng, dễ dao động đường huyết và uể oải sau ăn. Ưu tiên thu gọn nhóm Câu 3 (đường trắng, nước đá) và đưa các món ấm thuộc nhóm Câu 5 vào bữa trưa ngay tuần này.',
      recommendedFoodSlugs: [
        'gao-lut-do-nguyen-cam',
        'tuong-miso-tamari-len-men-lau-nam',
        'muoi-me-den-rang-moc',
      ],
      recommendedProtocolSlug: 'phac-do-7-buoc-quan-binh-tu-nhien',
      ctaSlug: 'mua-thuc-pham-cau-5',
      dailyMicroSwap: 'Đổi ly nước ngọt/đá lạnh buổi chiều thành 1 cốc trà gạo lứt rang ấm và ăn tối trước 18h30.',
    };
  }

  if (totalScore >= 3) {
    return {
      totalScore,
      profile: 'strongly_yang',
      title: 'Bữa ăn đang nghiêng Dương (Nhiều đạm mặn & khô nóng)',
      summary:
        'Lượng đạm động vật, đồ chiên mặn và thói quen thiếu rau xanh dễ làm cơ thể căng cứng, khô nhiệt và khó hạ nhịp vào buổi tối. Cần tăng canh rau củ thanh ấm và giảm lượng muối tinh luyện.',
      recommendedFoodSlugs: [
        'cu-sen-tuoi-va-bot-cu-sen',
        'gao-lut-do-nguyen-cam',
        'tuong-miso-tamari-len-men-lau-nam',
      ],
      recommendedProtocolSlug: 'nghi-thuc-ngu-khung-gio-vang-22h-02h',
      ctaSlug: 'tu-van-lo-trinh-7-ngay',
      dailyMicroSwap: 'Thêm 1 chén canh củ sen – bí đỏ ấm vào bữa chiều và dành 10 phút thở cơ hoành trước 22h.',
    };
  }

  return {
    totalScore,
    profile: 'balanced',
    title: 'Bữa ăn đang tiến gần trạng thái Quân bình',
    summary:
      'Bạn đã có nền tảng ăn uống khá ôn hòa. Để duy trì sức bền ổn định suốt ngày dài, hãy tập trung tối ưu thói quen nhai kỹ 40 lần/miếng và giữ vững khung giờ ngủ vàng 22h–02h.',
    recommendedFoodSlugs: [
      'gao-lut-do-nguyen-cam',
      'cu-sen-tuoi-va-bot-cu-sen',
      'muoi-me-den-rang-moc',
    ],
    recommendedProtocolSlug: 'phac-do-7-buoc-quan-binh-tu-nhien',
    ctaSlug: 'tu-van-lo-trinh-7-ngay',
    dailyMicroSwap: 'Duy trì đặt đũa xuống khi nhai cơm lứt và giữ lịch tắm nắng sáng 15 phút trong 7 ngày liên tiếp.',
  };
}
