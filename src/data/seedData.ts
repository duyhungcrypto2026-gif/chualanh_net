import type {
  AiContentPillar,
  AiEditorialJob,
  AiPromptTemplate,
  Article,
  AustralianHerb,
  CmsAuditLog,
  DiagramItem,
  FoodItem,
  FunnelClickEvent,
  FunnelCtaMapping,
  FunnelDestination,
  GlossaryTerm,
  HealingProtocol,
  HealthCondition,
  KnowledgeUnit,
  MediaUsageLog,
  R2MediaAsset,
  SeoGeoMetadata,
} from '../shared/types';
import { getMasterCatalogAdditions } from './seedCatalogMapper';
import { CANONICAL_DIAGRAMS_18 } from '../web/shared/diagrams/canonicalDiagrams';
import {
  EDITORIAL_PILLARS_5,
  EDITORIAL_TEMPLATES_V2,
  EDITORIAL_TOPICS_36_JOBS,
  EXPANDED_GLOSSARY_V2,
} from './editorialTopics36';
import {
  BATCH1_ARTICLES_01_03,
  BATCH1_MEDIA_ASSETS_01_03,
  BATCH1_MEDIA_USAGE_01_03,
  BATCH1_SEO_META_01_03,
} from './batch1Articles01to03';

export const EDITORIAL_IMAGES = {
  hero: '/src/assets/images/hero_macrobiotic_table_1797954987266.webp',
  foods: '/src/assets/images/foods_whole_grains_1797954989895.webp',
  herbs: '/src/assets/images/herbs_australian_botanical_1797954988830.webp',
  protocol: '/src/assets/images/protocol_morning_breath_1797954990975.webp',
} as const;

export interface SeedDatabaseState {
  foods: FoodItem[];
  herbs: AustralianHerb[];
  protocols: HealingProtocol[];
  conditions: HealthCondition[];
  articles: Article[];
  knowledgeUnits: KnowledgeUnit[];
  funnelDestinations: FunnelDestination[];
  funnelCtas: FunnelCtaMapping[];
  funnelClicks: FunnelClickEvent[];
  seoMeta: SeoGeoMetadata[];
  aiPillars: AiContentPillar[];
  aiTemplates: AiPromptTemplate[];
  aiJobs: AiEditorialJob[];
  mediaAssets: R2MediaAsset[];
  mediaUsageLogs: MediaUsageLog[];
  auditLogs: CmsAuditLog[];
  glossaryTerms: GlossaryTerm[];
  diagrams: DiagramItem[];
}

export function createInitialSeedState(): SeedDatabaseState {
  const { extraFoods, extraHerbs, extraConditions } = getMasterCatalogAdditions(EDITORIAL_IMAGES);
  const dedupeBySlug = <T extends { slug: string }>(base: T[], extras: T[]): T[] => {
    const seen = new Set(base.map((item) => item.slug));
    return [...base, ...extras.filter((item) => !seen.has(item.slug))];
  };

  const state: SeedDatabaseState = {
    foods: [
      {
        id: 'food-gao-lut-do',
        slug: 'gao-lut-do-nguyen-cam',
        name: 'Gạo lứt đỏ nguyên cám',
        name_unsigned: 'gao lut do nguyen cam',
        classification: 'prefer_q5',
        yin_yang_score: 'balanced',
        food_group: 'Ngũ cốc nguyên hạt',
        summary:
          'Hạt gạo giữ nguyên lớp cám giàu chất xơ hòa tan, vitamin nhóm B và khoáng chất giúp ổn định đường huyết sau ăn và tạo cảm giác no bền.',
        cooking_tip:
          'Vo nhẹ 1 lần, ngâm 4–6 giờ với vài hạt muối biển, nấu nồi áp suất tỉ lệ 1 gạo : 1,6 nước và nhai kỹ tối thiểu 40 lần mỗi miếng.',
        caution_note:
          'Người có dạ dày nhạy cảm nên nấu mềm hơn hoặc dùng dạng cháo kem gạo lứt trong tuần đầu chuyển đổi.',
        image_url: EDITORIAL_IMAGES.foods,
        cta_slug: 'mua-thuc-pham-cau-5',
      },
      {
        id: 'food-tuong-miso',
        slug: 'tuong-miso-tamari-len-men-lau-nam',
        name: 'Tương Miso & Tamari lên men tự nhiên',
        name_unsigned: 'tuong miso tamari len men tu nhien',
        classification: 'prefer_q5',
        yin_yang_score: 'yang',
        food_group: 'Gia vị lên men',
        summary:
          'Gia vị lên men chậm từ đậu nành nguyên hạt và muối biển, cung cấp lợi khuẩn đường ruột và vị umami tự nhiên thay cho bột ngọt công nghiệp.',
        cooking_tip:
          'Hòa 1 thìa cà phê Miso vào nước súp ấm dưới 70°C sau khi tắt bếp để bảo toàn hệ men vi sinh sống.',
        caution_note: 'Người cần kiểm soát natri huyết áp nên dùng lượng nhỏ vừa đủ điều vị.',
        image_url: EDITORIAL_IMAGES.foods,
        cta_slug: 'mua-thuc-pham-cau-5',
      },
      {
        id: 'food-cu-sen',
        slug: 'cu-sen-tuoi-va-bot-cu-sen',
        name: 'Củ sen tươi & Trà củ sen',
        name_unsigned: 'cu sen tuoi va bot cu sen',
        classification: 'prefer_q5',
        yin_yang_score: 'balanced',
        food_group: 'Rau củ dưới mặt đất',
        summary:
          'Giàu chất xơ và tanin dịu nhẹ, thường được ứng dụng trong bữa ăn thực dưỡng ấm bụng giúp làm dịu đường hô hấp và hỗ trợ tiêu hóa.',
        cooking_tip:
          'Thái lát mỏng hầm cùng cà rốt, nấm đông cô hoặc pha 1 muỗng bột củ sen với nước ấm thêm vài lát gừng tươi.',
        caution_note: 'Không nên ăn sống chưa qua chế biến nhiệt kỹ.',
        image_url: EDITORIAL_IMAGES.hero,
        cta_slug: 'mua-thuc-pham-cau-5',
      },
      {
        id: 'food-me-den',
        slug: 'muoi-me-den-rang-moc',
        name: 'Muối mè đen rang mộc',
        name_unsigned: 'muoi me den rang moc',
        classification: 'prefer_q5',
        yin_yang_score: 'balanced',
        food_group: 'Hạt & Dầu tự nhiên',
        summary:
          'Kết hợp mè đen giàu canxi thực vật và dầu béo tốt với muối hầm tỉ lệ nhạt (12–15 phần mè : 1 phần muối), giúp ăn cơm lứt đậm đà và dễ tiêu.',
        cooking_tip:
          'Rang mè nhỏ lửa đến khi thơm giòn, giã vỡ vỏ khoảng 70% trong cối gốm có rãnh để cơ thể dễ hấp thu dưỡng chất.',
        caution_note: 'Không nên ăn quá mặn; bảo quản hũ thủy tinh kín tránh ẩm dầu.',
        image_url: EDITORIAL_IMAGES.foods,
        cta_slug: 'mua-thuc-pham-cau-5',
      },
      {
        id: 'food-chao-nano-gao-lut',
        slug: 'chao-nano-gao-lut-do',
        name: 'Cháo Nano gạo lứt đỏ nghiền mịn',
        name_unsigned: 'chao nano gao lut do nghien min',
        classification: 'prefer_q5',
        yin_yang_score: 'balanced',
        food_group: 'Ngũ cốc dễ tiêu hóa',
        summary:
          'Bột gạo lứt đỏ rang chậm và nghiền siêu mịn giúp người lớn tuổi, người dạ dày nhạy cảm hoặc mới chuyển đổi thực dưỡng dễ hấp thu dưỡng chất nguyên cám mà không gây đầy bụng.',
        cooking_tip:
          'Khuấy 3 thìa canh bột với 250ml nước nóng 85°C, đun nhỏ lửa 3 phút đến khi sánh mịn, thêm ít muối mè đen hoặc vài giọt tương Tamari ủ lâu năm.',
        caution_note: 'Nên ăn nóng vào bữa sáng hoặc bữa chiều nhẹ trước 18h30.',
        image_url: EDITORIAL_IMAGES.foods,
        cta_slug: 'mua-thuc-pham-cau-5',
      },
      {
        id: 'food-tao-xoan-spirulina',
        slug: 'tao-xoan-spirulina-huu-co',
        name: 'Tảo xoắn Spirulina hữu cơ',
        name_unsigned: 'tao xoan spirulina huu co',
        classification: 'prefer_q5',
        yin_yang_score: 'yin',
        food_group: 'Vi tảo & Đạm thực vật',
        summary:
          'Nguồn đạm thực vật hoàn chỉnh giàu diệp lục, sắt và vitamin nhóm B giúp người thực hành thực dưỡng hiện đại bổ sung vi chất êm ái mà không tăng tải đạm động vật.',
        cooking_tip:
          'Dùng 3–5 viên hoặc 1/2 thìa cà phê bột hòa nước ấm sau bữa sáng 30 phút; không pha chung nước sôi trên 60°C để giữ trọn enzyme.',
        caution_note: 'Người có bệnh lý tự miễn hoặc rối loạn tuyến giáp cần hỏi ý kiến bác sĩ trước khi dùng thường xuyên.',
        image_url: EDITORIAL_IMAGES.foods,
        cta_slug: 'mua-thuc-pham-cau-5',
      },
      {
        id: 'food-duong-tinh-luyen',
        slug: 'duong-trang-tinh-luyen-va-nuoc-ngot',
        name: 'Đường trắng tinh luyện & Nước ngọt đóng chai',
        name_unsigned: 'duong trang tinh luyen va nuoc ngot dong chai',
        classification: 'avoid_q3',
        yin_yang_score: 'strongly_yin',
        food_group: 'Đường & Đồ uống công nghiệp',
        summary:
          'Tạo dao động đường huyết đột ngột, dễ gây phản ứng viêm âm ỉ và làm cơ thể nhanh mệt mỏi, hụt năng lượng vào cuối buổi chiều.',
        cooking_tip:
          'Thay thế dần bằng vị ngọt tự nhiên từ bí đỏ hấp, cà rốt, củ cải trắng hoặc mạch nha nếp với lượng nhỏ.',
        caution_note: 'Thuộc nhóm Câu số 3 nên tạm cắt giảm tối đa trong giai đoạn lập lại quân bình.',
        image_url: null,
        cta_slug: null,
      },
      {
        id: 'food-ca-phao-mang',
        slug: 'ca-phao-mang-va-nam-cong-nghiep',
        name: 'Cà pháo, măng tươi & thực phẩm muối xổi',
        name_unsigned: 'ca phao mang va nam cong nghiep',
        classification: 'avoid_q3',
        yin_yang_score: 'strongly_yin',
        food_group: 'Rau củ có tính âm mạnh',
        summary:
          'Trong thực dưỡng truyền thống, nhóm rau củ này có tính hàn âm mạnh, dễ gây lạnh bụng hoặc khó chịu khớp ở người có cơ địa nhạy cảm.',
        cooking_tip:
          'Ưu tiên củ cải trắng, bí đỏ, cải bó xôi chần ấm hoặc củ sen hầm để giữ ấm hệ tiêu hóa.',
        caution_note: 'Tạm tránh trong 30 ngày đầu thiết lập thói quen quân bình.',
        image_url: null,
        cta_slug: null,
      },
      {
        id: 'food-sua-bo-che-bien',
        slug: 'sua-bo-cong-nghiep-va-kem-lanh',
        name: 'Sữa bò công nghiệp nhiều đường & Kem lạnh',
        name_unsigned: 'sua bo cong nghiep nhieu duong va kem lanh',
        classification: 'avoid_q3',
        yin_yang_score: 'strongly_yin',
        food_group: 'Chế phẩm lạnh & nhiều đường',
        summary:
          'Nhiệt độ lạnh và lượng đường bổ sung dễ làm chậm nhu động tiêu hóa buổi sáng, gây đầy trướng ở người bất dung nạp lactose.',
        cooking_tip:
          'Chuyển sang sữa hạt thảo mộc ấm không đường (hạnh nhân, hạt sen, gạo lứt rang) dùng sau bữa sáng.',
        caution_note: 'Hạn chế dùng ngay sau bữa ăn chính hoặc vào buổi tối muộn.',
        image_url: null,
        cta_slug: null,
      },
      {
        id: 'food-ca-com-nho',
        slug: 'ca-com-kho-va-ca-thit-trang-nho',
        name: 'Cá cơm nhỏ & Cá thịt trắng đánh bắt tự nhiên',
        name_unsigned: 'ca com kho va ca thit trang nho',
        classification: 'conditional',
        yin_yang_score: 'yang',
        food_group: 'Đạm động vật bổ sung',
        summary:
          'Lựa chọn đạm nhẹ giúp người đang chuyển đổi sang thực dưỡng hiện đại không bị hụt đạm hay sụt cân đột ngột.',
        cooking_tip:
          'Kho nhạt với tương Tamari, gừng thái chỉ và nghệ tươi; dùng lượng nhỏ kèm nhiều rau củ luộc và cơm lứt.',
        caution_note: 'Chỉ dùng 2–3 bữa/tuần tùy thể trạng, ưu tiên nguyên liệu tươi sạch.',
        image_url: null,
        cta_slug: 'mua-thuc-pham-cau-5',
      },
    ],
    herbs: [
      {
        id: 'herb-immune-reviver',
        slug: 'immune-reviver',
        name: 'Immune Reviver — Hỗ trợ miễn dịch thảo mộc Úc',
        name_unsigned: 'immune reviver ho tro mien dich thao moc uc',
        english_name: 'Immune Reviver Herbal Formula',
        organ_system: 'Hệ miễn dịch & Phục hồi thể trạng',
        risk_level: 'low',
        reference_price_vnd: 1250000,
        specification: 'Lọ 60 viên nang thực vật · Xuất xứ Úc (chuẩn TGA)',
        summary:
          'Công thức chiết xuất thảo mộc từ Úc được nhiều người theo đuổi lối sống thực dưỡng tham khảo nhằm bổ trợ sức đề kháng khi thay đổi thời tiết hoặc sau giai đoạn mệt mỏi kéo dài.',
        usage_guide:
          'Tham khảo dùng 1–2 viên mỗi ngày sau bữa ăn ấm với nước lọc. Kết hợp ngủ trước 22h để tối ưu nhịp phục hồi tự nhiên.',
        safety_warning:
          'Thực phẩm bổ sung tham khảo, không phải thuốc chữa bệnh. Phụ nữ mang thai hoặc người đang dùng thuốc ức chế miễn dịch cần hỏi ý kiến bác sĩ.',
        image_url: EDITORIAL_IMAGES.herbs,
        cta_slug: 'mua-immune-reviver',
      },
      {
        id: 'herb-cardio-zest',
        slug: 'cardio-zest',
        name: 'Cardio Zest — Thảo mộc hỗ trợ tuần hoàn & tim mạch',
        name_unsigned: 'cardio zest ho tro tuan hoan va tim mach',
        english_name: 'Cardio Zest Botanical Blend',
        organ_system: 'Hệ tim mạch & Tuần hoàn',
        risk_level: 'low',
        reference_price_vnd: 1350000,
        specification: 'Lọ 60 viên nang · Chiết xuất lá Ô-liu & Sơn tra Úc',
        summary:
          'Hỗn hợp chiết xuất lá ô-liu, sơn tra và thảo mộc chống oxy hóa từ Úc giúp hỗ trợ lưu thông tuần hoàn máu kết hợp cùng chế độ ăn nhạt và vận động nhẹ.',
        usage_guide:
          'Uống theo hướng dẫn trên nhãn sản phẩm, ưu tiên sau bữa sáng và bữa trưa. Theo dõi huyết áp định kỳ tại nhà.',
        safety_warning:
          'Không tự ý ngưng thuốc huyết áp hoặc thuốc chống đông máu khi đang sử dụng sản phẩm hỗ trợ.',
        image_url: EDITORIAL_IMAGES.herbs,
        cta_slug: 'mua-cardio-zest',
      },
      {
        id: 'herb-liver-detox',
        slug: 'milk-thistle-ho-tro-chuc-nang-gan',
        name: 'Kế sữa Úc (Milk Thistle) — Hỗ trợ chuyển hóa gan',
        name_unsigned: 'ke sua uc milk thistle ho tro chuyen hoa gan',
        english_name: 'Australian Milk Thistle Extract',
        organ_system: 'Hệ gan mật & Tiêu hóa',
        risk_level: 'moderate_caution',
        reference_price_vnd: 980000,
        specification: 'Lọ 60 viên · Chuẩn hóa hoạt chất Silymarin',
        summary:
          'Chiết xuất hạt kế sữa chuẩn hóa Silymarin giúp hỗ trợ bảo vệ tế bào gan trước áp lực từ thực phẩm chế biến và thói quen thức khuya.',
        usage_guide:
          'Dùng 1 viên sau bữa ăn chính, kết hợp uống đủ nước ấm và giảm tối đa đồ chiên rán nhiều dầu tinh luyện.',
        safety_warning:
          'Thận trọng nếu có tiền sử dị ứng thực vật họ Cúc (Asteraceae) hoặc đang dùng thuốc chuyển hóa mạnh qua gan.',
        image_url: EDITORIAL_IMAGES.herbs,
        cta_slug: 'mua-milk-thistle',
      },
      {
        id: 'herb-hat-mo-dang',
        slug: 'hat-mo-dang-uc-canh-bao-doc-tinh',
        name: 'Hạt mơ đắng Úc (Bitter Apricot Kernels)',
        name_unsigned: 'hat mo dang uc canh bao doc tinh',
        english_name: 'Bitter Apricot Kernels (Amygdalin)',
        organ_system: 'Hồ sơ cảnh báo an toàn',
        risk_level: 'high_toxicity_risk',
        reference_price_vnd: 0,
        specification: 'Nguyên liệu thô bị cấm lưu hành làm thực phẩm (FSANZ)',
        summary:
          'Hạt mơ đắng chứa hợp chất Amygdalin có thể chuyển hóa thành Cyanide trong hệ tiêu hóa. Cơ quan Tiêu chuẩn Thực phẩm Úc – New Zealand (FSANZ) đã cấm bán hạt mơ thô làm thực phẩm trực tiếp do nguy cơ ngộ độc cấp tính.',
        usage_guide:
          'KHÔNG có liều dùng tự ý tại nhà. Thông tin tại trang này chỉ phục vụ mục đích cảnh báo an toàn và tra cứu khoa học.',
        safety_warning:
          'CẢNH BÁO ĐỘC TÍNH CAO: Nguy cơ ngộ độc Cyanide nghiêm trọng (chóng mặt, buồn nôn, suy hô hấp, nguy hiểm tính mạng). chualanh.net tuyệt đối không gắn liên kết bán hàng và không khuyến nghị tự sử dụng.',
        image_url: null,
        cta_slug: null,
      },
    ],
    protocols: [
      {
        id: 'proto-7-buoc',
        slug: 'phac-do-7-buoc-quan-binh-tu-nhien',
        title: 'Phác đồ 7 bước quân bình thân – tâm thuận tự nhiên',
        title_unsigned: 'phac do 7 buoc quan binh than tam thuan tu nhien',
        category: 'Lối sống nền tảng',
        duration_days: 7,
        summary:
          'Lộ trình 7 thói quen cốt lõi giúp thiết lập lại nhịp sinh học, tiêu hóa êm ái và tâm trí vững vàng mà không cần ép xác cực đoan.',
        geo_direct_answer:
          'Phác đồ 7 bước quân bình gồm: uống nước ấm & thở cơ hoành, tắm nắng sáng sớm, ăn cơm gạo lứt nhai kỹ, cắt đường tinh luyện, ăn tối trước 18h30, đi bộ nhẹ sau ăn và ngủ trong khung giờ vàng trước 22h30.',
        image_url: EDITORIAL_IMAGES.protocol,
        steps: [
          {
            id: 'step-7-1',
            protocol_id: 'proto-7-buoc',
            step_number: 1,
            title: 'Uống 250ml nước ấm & thở cơ hoành',
            action_detail:
              'Thức dậy không cầm điện thoại ngay; uống chậm một ly nước ấm và hít sâu phình bụng 15 nhịp để đánh thức hệ thần kinh phó giao cảm.',
            time_window: '05:30 – 06:15',
            habit_key: 'morning_warm_water_breath',
          },
          {
            id: 'step-7-2',
            protocol_id: 'proto-7-buoc',
            step_number: 2,
            title: 'Tắm nắng sớm 15 phút',
            action_detail:
              'Tiếp xúc ánh sáng mặt trời dịu buổi sáng giúp tổng hợp vitamin D tự nhiên và định giờ tiết Melatonin cho giấc ngủ tối.',
            time_window: '06:30 – 07:30',
            habit_key: 'morning_sunlight',
          },
          {
            id: 'step-7-3',
            protocol_id: 'proto-7-buoc',
            step_number: 3,
            title: 'Ăn cơm gạo lứt & nhai kỹ 40 lần',
            action_detail:
              'Chuyển ít nhất 1 bữa/ngày sang gạo lứt đỏ nấu mềm kèm muối mè rang nhạt, đặt đũa xuống khi nhai để giảm tải cho dạ dày.',
            time_window: '11:30 – 12:30',
            habit_key: 'brown_rice_chew',
          },
          {
            id: 'step-7-4',
            protocol_id: 'proto-7-buoc',
            step_number: 4,
            title: 'Cắt nước ngọt & đồ uống đá lạnh',
            action_detail:
              'Thay thế trà sữa, nước ngọt công nghiệp bằng nước ấm hoặc trà gạo lứt rang (trà Bancha) trong suốt buổi chiều.',
            time_window: '14:00 – 17:00',
            habit_key: 'no_refined_sugar',
          },
          {
            id: 'step-7-5',
            protocol_id: 'proto-7-buoc',
            step_number: 5,
            title: 'Ăn chiều nhẹ trước 18h30',
            action_detail:
              'Kết thúc bữa tối sớm ít nhất 3,5 giờ trước khi ngủ với canh rau củ ấm, giúp dạ dày nghỉ ngơi trọn vẹn ban đêm.',
            time_window: '17:30 – 18:30',
            habit_key: 'early_light_dinner',
          },
          {
            id: 'step-7-6',
            protocol_id: 'proto-7-buoc',
            step_number: 6,
            title: 'Đi bộ thả lỏng 20 phút sau ăn',
            action_detail:
              'Vận động nhẹ nhàng hít thở đều giúp ổn định đường huyết sau ăn và xoa dịu căng thẳng cuối ngày.',
            time_window: '19:00 – 19:30',
            habit_key: 'evening_gentle_walk',
          },
          {
            id: 'step-7-7',
            protocol_id: 'proto-7-buoc',
            step_number: 7,
            title: 'Ngắt màn hình lúc 21h30 & ngủ trước 22h30',
            action_detail:
              'Chuyển đèn sang ánh sáng vàng ấm, ngâm chân nước gừng ấm 10 phút và lên giường kịp khung giờ phục hồi 22h–02h.',
            time_window: '21:30 – 22:30',
            habit_key: 'golden_hour_sleep',
          },
        ],
      },
      {
        id: 'proto-ngu-gio-vang',
        slug: 'nghi-thuc-ngu-khung-gio-vang-22h-02h',
        title: 'Nghi thức ngủ khung giờ vàng 22h–02h',
        title_unsigned: 'nghi thuc ngu khung gio vang 22h 02h',
        category: 'Giấc ngủ & Phục hồi',
        duration_days: 7,
        summary:
          'Đồng bộ đồng hồ sinh học với nhịp tiết Melatonin và tái tạo tế bào tự nhiên thông qua cắt ánh sáng xanh và hạ nhiệt cơ thể đúng giờ.',
        geo_direct_answer:
          'Khung giờ vàng từ 22h đến 02h sáng là thời điểm cơ thể tiết Melatonin sâu và tối ưu tái tạo tế bào; để ngủ đúng giờ cần kết thúc bữa tối trước 18h30, tắt màn hình xanh lúc 21h và ngâm chân nước ấm 10 phút.',
        image_url: EDITORIAL_IMAGES.protocol,
        steps: [
          {
            id: 'step-g-1',
            protocol_id: 'proto-ngu-gio-vang',
            step_number: 1,
            title: 'Cắt caffeine sau 14h00',
            action_detail: 'Ngưng cà phê và trà đặc đầu giờ chiều để adenosine tích tụ tự nhiên vào buổi tối.',
            time_window: '14:00',
            habit_key: 'no_late_caffeine',
          },
          {
            id: 'step-g-2',
            protocol_id: 'proto-ngu-gio-vang',
            step_number: 2,
            title: 'Ngâm chân nước ấm 40°C với muối hạt',
            action_detail:
              'Ngâm chân 10 phút lúc 21h15 giúp giãn mạch ngoại vi và dẫn máu hạ nhiệt lõi cơ thể, dễ đi vào giấc ngủ sâu.',
            time_window: '21:15',
            habit_key: 'warm_foot_soak',
          },
          {
            id: 'step-g-3',
            protocol_id: 'proto-ngu-gio-vang',
            step_number: 3,
            title: 'Thở nhịp 4-7-8 trên giường',
            action_detail:
              'Hít vào 4 giây, giữ nhẹ 7 giây, thở ra chậm 8 giây lặp lại 4 chu kỳ để làm dịu nhịp tim.',
            time_window: '22:00',
            habit_key: 'breath_478',
          },
        ],
      },
    ],
    conditions: [
      {
        id: 'cond-da-day',
        slug: 'trao-nguoc-da-day-va-tieu-hoa-kem',
        name: 'Trào ngược dạ dày & Tiêu hóa kém (Tham khảo lối sống)',
        name_unsigned: 'trao nguoc da day va tieu hoa kem',
        organ_system: 'Hệ tiêu hóa',
        summary:
          'Tình trạng đầy hơi, ợ chua thường trầm trọng hơn khi ăn tối muộn, ăn nhanh ít nhai và lạm dụng thực phẩm nhiều đường, dầu chiên lại.',
        geo_direct_answer:
          'Để hỗ trợ giảm áp lực tiêu hóa do trào ngược, người đọc nên kết thúc bữa tối trước 18h30, nhai kỹ cơm mềm hoặc cháo gạo lứt kem, tránh nằm ngay sau ăn 3 giờ và cắt giảm đường tinh luyện.',
        lifestyle_focus:
          'Ưu tiên cháo gạo lứt nấu nhừ, canh củ sen – bí đỏ ấm, nhai kỹ 40 lần/miếng và ngủ kê cao đầu giường 15cm.',
        medical_disclaimer:
          'Nếu có triệu chứng đau thượng vị dữ dội, sụt cân không rõ nguyên nhân hoặc nuốt nghẹn, cần thăm khám bác sĩ chuyên khoa Tiêu hóa ngay.',
        cta_slug: 'mua-thuc-pham-cau-5',
        protocol_slugs: ['phac-do-7-buoc-quan-binh-tu-nhien'],
      },
      {
        id: 'cond-mat-ngu',
        slug: 'roi-loan-giac-ngu-va-suy-nhuoc',
        name: 'Khó vào giấc ngủ & Mệt mỏi kéo dài (Tham khảo nhịp sinh học)',
        name_unsigned: 'kho vao giac ngu va met moi keo dai',
        organ_system: 'Hệ thần kinh & Nhịp sinh học',
        summary:
          'Thói quen tiếp xúc ánh sáng xanh muộn, ăn khuya và căng thẳng kéo dài làm lệch pha tiết Melatonin – Cortisol tự nhiên.',
        geo_direct_answer:
          'Cải thiện giấc ngủ thuận tự nhiên bắt đầu từ việc tắm nắng sáng 15 phút, ăn chiều nhẹ trước 18h30, ngắt màn hình lúc 21h và thực hành thở cơ hoành 10 phút trước khi ngủ.',
        lifestyle_focus:
          'Thiết lập giờ thức dậy cố định mỗi ngày, kết hợp trà gạo lứt rang ấm buổi chiều và ngâm chân nước gừng ấm buổi tối.',
        medical_disclaimer:
          'Mất ngủ kéo dài trên 4 tuần kèm lo âu nặng hoặc ngưng thở khi ngủ cần được bác sĩ chuyên khoa đánh giá y khoa.',
        cta_slug: 'mua-immune-reviver',
        protocol_slugs: ['nghi-thuc-ngu-khung-gio-vang-22h-02h'],
      },
    ],
    articles: [
      ...BATCH1_ARTICLES_01_03.map((a) => ({
        ...a,
        micro_habit_swap: { ...a.micro_habit_swap },
        source_ku_codes: a.source_ku_codes ? [...a.source_ku_codes] : [],
      })),
      {
        id: 'art-gao-lut-7-ngay',
        slug: 'bat-dau-thuc-duong-hien-dai-7-ngay-khong-cuc-doan',
        title: 'Bắt đầu thực dưỡng hiện đại trong 7 ngày mà không cực đoan',
        title_unsigned: 'bat dau thuc duong hien dai trong 7 ngay ma khong cuc doan',
        category_id: 'cat-thuc-duong',
        category_name: 'Thực dưỡng hiện đại',
        author_name: 'Ban Biên Tập chualanh.net',
        status: 'published',
        excerpt:
          'Hướng dẫn chuyển đổi bữa cơm gia đình sang gạo lứt đỏ, rau củ theo mùa và gia vị lên men tự nhiên một cách êm ái, đủ chất và dễ duy trì.',
        geo_direct_answer:
          'Thực dưỡng hiện đại không phải là ăn kiêng khắc nghiệt chỉ có gạo lứt muối mè. Trong 7 ngày đầu, bạn chỉ cần thay 1 bữa cơm trắng bằng gạo lứt nấu mềm, tăng rau củ hầm ấm nhóm Câu 5, giảm đường tinh luyện nhóm Câu 3 và nhai kỹ mỗi miếng 40 lần.',
        content_markdown: `:::story Tình huống đời thực
Chị Minh (41 tuổi, kế toán tại TP.HCM) từng thử ăn thuần gạo lứt muối mè suốt 12 ngày theo lời truyền miệng trên mạng. Kết quả là chị tụt gần 3kg, người lạnh run, chóng mặt buổi sáng và bỏ cuộc hoàn toàn. Khi chuyển sang nhịp Thực dưỡng hiện đại — chỉ thay 1 bữa trưa bằng gạo lứt nấu mềm kèm canh củ sen, đậu đỏ và giữ bữa sáng ấm — sau 7 ngày chị ngủ sâu hơn và không còn buồn ngủ lúc 14h.
:::

## 1. Hiểu đúng về quân bình Âm – Dương trong bữa ăn hiện đại

Nhiều người mới tìm hiểu Thực dưỡng hiện đại thường e ngại vì tưởng phải cắt bỏ mọi món quen thuộc ngay lập tức. Thực tế, cốt lõi của lối sống thuận tự nhiên theo Hệ quy chiếu 4 góc nhìn là **lắng nghe phản hồi thực tế của hệ tiêu hóa (Vấn lộ)** và điều chỉnh từng bước nhỏ.

[diagram slug="dia-4-goc-nhin" caption="Hệ quy chiếu 4 góc nhìn thống nhất tại chualanh.net: Tây y & Cờ đỏ — Đông y — Thực dưỡng hiện đại — Kinh nghiệm bếp Việt"]

## 2. Nguyên tắc 50 – 30 – 20 dễ áp dụng cho gia đình

- **50% Ngũ cốc nguyên hạt**: Gạo lứt đỏ, gạo lứt đen hoặc kê nếp nấu mềm, nhai kỹ để tuyến nước bọt tiết men amylase hỗ trợ tiêu hóa tinh bột.
- **30% Rau củ theo mùa**: Ưu tiên củ sen, bí đỏ, cà rốt, cải xanh luộc hoặc hấp ấm.
- **20% Đạm thực vật & Gia vị lên men**: Đậu đỏ, đậu gà, tương Miso, muối mè rang nhạt; có thể bổ sung cá cơm nhỏ 2–3 bữa/tuần nếu thể trạng cần thêm đạm và Vitamin B12.

[diagram slug="thap-thuc-pham-cau-5" caption="Cấu trúc bữa cơm thực dưỡng hiện đại nhóm Câu số 5 (50% ngũ cốc – 30% rau củ – 15% đậu đạm – 5% gia vị lên men)"]

:::counterpoint Góc nhìn phản biện công tâm
Nhiều bác sĩ dinh dưỡng cảnh báo rằng người đau dạ dày cấp, người lớn tuổi gầy yếu hoặc phụ nữ mang thai không nên chuyển sang ăn 100% gạo lứt khô cứng đột ngột vì lớp cám thô dễ gây đầy trướng và giảm hấp thu kẽm, sắt. Cảnh báo này hoàn toàn có cơ sở. Vì vậy, Thực dưỡng hiện đại khuyến nghị ngâm gạo 6–8 tiếng, bắt đầu từ tỷ lệ 25% hoặc nấu Cháo Nano mềm nhừ, luôn đảm bảo đủ đạm và theo dõi xét nghiệm định kỳ.
:::

| Bữa ăn trong ngày | Nhóm Câu số 5 nên ưu tiên | Nhóm Câu số 3 nên tạm giảm | Thói quen nhai & Nhịp sinh học |
| --- | --- | --- | --- |
| Bữa sáng (06h30–08h00) | Cháo Nano gạo lứt đỏ, muối mè nhạt, trà Bancha ấm | Bánh ngọt công nghiệp, cà phê sữa đá nhiều đường | Uống nước ấm và đón nắng sớm 15 phút |
| Bữa trưa (11h30–12h30) | Cơm gạo lứt, canh củ sen nêm tương Miso, rau luộc | Đồ chiên rán ngập dầu cũ, nước ngọt có gas lạnh | Nhai kỹ 40 lần, thở cơ hoành 4 thì 5 phút |
| Bữa chiều (17h30–18h30) | Súp bí đỏ đậu đỏ, rau củ hấp nêm nước tương Tamari | Ăn no sau 20h00, trái cây quá ngọt buổi tối | Ngắt màn hình lúc 21h để đón Giấc ngủ Giờ Vàng |

:::experiment Thử nghiệm nhỏ 7 ngày cho chính bạn
Trong 7 ngày tới, bạn không cần đổi cả mâm cơm gia đình. Hãy chỉ chọn **1 bữa trưa** để trộn 30% gạo lứt đỏ đã ngâm mềm cùng gạo trắng, đặt đũa xuống sau mỗi miếng để nhai 35–40 lần và ghi lại 3 dấu hiệu mỗi tối: độ êm bụng sau ăn, mức tỉnh táo lúc 15h và giờ đi vào giấc ngủ.
:::

## 3. Lắng nghe cơ thể sau 7 ngày đầu

Khi giảm đường tinh luyện và ăn tối sớm hơn, dấu hiệu tích cực dễ nhận thấy nhất là bụng nhẹ vào buổi sáng, giấc ngủ sâu hơn và giảm cảm giác buồn ngủ sau bữa trưa. Nếu gặp Dấu hiệu cờ đỏ như đau thượng vị dữ dội, sụt cân nhanh hoặc mệt lả kéo dài, hãy ngừng điều chỉnh và thăm khám bác sĩ chuyên khoa.`,
        micro_habit_swap: {
          before: 'Ăn nhanh cơm trắng trong 10 phút kèm đồ uống có đường',
          after: 'Thay 1 bữa bằng gạo lứt đỏ nấu mềm, đặt đũa xuống và nhai 40 lần mỗi miếng',
          impact: 'Giảm gánh nặng dạ dày và ổn định năng lượng suốt buổi chiều',
          timeNeeded: 'Thêm 8 phút mỗi bữa',
        },
        reading_time_min: 7,
        cover_image_url: EDITORIAL_IMAGES.hero,
        cta_slug: 'mua-thuc-pham-cau-5',
        ymyl_verified: true,
        health_sensitive: false,
        published_at: '2026-12-10T08:00:00Z',
      },
      {
        id: 'art-ngu-gio-vang',
        slug: 'khung-gio-vang-22h-02h-va-buoc-an-toi-truoc-18h30',
        title: 'Khung giờ vàng 22h–02h: Vì sao ăn tối trước 18h30 quyết định giấc ngủ?',
        title_unsigned: 'khung gio vang 22h 02h vi sao an toi truoc 18h30 quyet dinh giac ngu',
        category_id: 'cat-nhip-sinh-hoc',
        category_name: 'Nhịp sinh học & Thói quen',
        author_name: 'Ban Biên Tập chualanh.net',
        status: 'published',
        excerpt:
          'Mối liên hệ thực tế giữa thời điểm kết thúc bữa tối, nhiệt độ lõi cơ thể và chất lượng giấc ngủ sâu trong khung giờ tái tạo 22h–02h.',
        geo_direct_answer:
          'Ăn tối sau 20h buộc dạ dày tiêu hóa kéo dài vào ban đêm, làm tăng nhiệt độ lõi cơ thể và ức chế nhịp tiết Melatonin tự nhiên. Chuyển bữa tối lên trước 18h30 giúp nhịp tim hạ êm và tăng rõ rệt thời lượng giấc ngủ sâu trong khung 22h–02h.',
        content_markdown: `## 1. Điều gì xảy ra khi bạn ăn tối quá muộn?

Hệ tiêu hóa cần trung bình 3 đến 4 giờ để làm rỗng dạ dày sau bữa ăn chính. Nếu bạn ăn no lúc 20h30 rồi lên giường lúc 22h30, cơ thể phải chia sẻ nguồn lực cho quá trình co bóp tiêu hóa thay vì bước vào chu kỳ phục hồi sâu.

## 2. Công thức bữa chiều nhẹ ấm bụng

- Một chén nhỏ cơm gạo lứt mềm hoặc súp bí đỏ – củ sen.
- Canh rau củ nêm một thìa cà phê tương Miso sau khi tắt bếp.
- Tránh hoàn toàn đồ lạnh, trái cây quá ngọt và đồ chiên rán sau 18h.

## 3. Tạo vùng đệm 60 phút trước khi ngủ

[diagram slug="nhip-sinh-hoc-24h" caption="4 khung giờ vàng nhịp sinh học thuận tự nhiên trong ngày"]

Lúc 21h15, tắt đèn trắng cường độ cao, ngâm chân nước ấm pha chút muối hạt và gừng tươi trong 10 phút kết hợp Hít thở cơ hoành 4 thì để cơ thể nhận tín hiệu bước vào Giấc ngủ Giờ Vàng tự nhiên.`,
        micro_habit_swap: {
          before: 'Ăn tối lúc 20h30 và lướt điện thoại trên giường đến 23h30',
          after: 'Kết thúc bữa chiều nhẹ trước 18h30 và ngâm chân nước ấm lúc 21h15',
          impact: 'Dễ vào giấc ngủ sâu trong khung giờ vàng 22h–02h và thức dậy tỉnh táo',
          timeNeeded: '10 phút chuẩn bị buổi tối',
        },
        reading_time_min: 5,
        cover_image_url: EDITORIAL_IMAGES.protocol,
        cta_slug: 'mua-immune-reviver',
        ymyl_verified: true,
        published_at: '2026-12-14T08:00:00Z',
      },
      {
        id: 'art-duoc-thao-an-toan',
        slug: 'nguyen-tac-tra-cuu-duoc-thao-uc-an-toan-chuan-ymyl',
        title: 'Nguyên tắc tra cứu dược thảo Úc an toàn và nhận diện nhóm độc tính cao',
        title_unsigned: 'nguyen tac tra cuu duoc thao uc an toan va nhan dien nhom doc tinh cao',
        category_id: 'cat-duoc-thao',
        category_name: 'Dược thảo Úc tham khảo',
        author_name: 'Ban Biên Tập chualanh.net',
        status: 'published',
        excerpt:
          'Cách phân biệt thực phẩm bổ sung thảo mộc Úc chuẩn TGA với nhóm nguyên liệu thô tiềm ẩn độc tính như hạt mơ đắng chứa Amygdalin.',
        geo_direct_answer:
          'Thảo mộc tự nhiên không đồng nghĩa với vô hại. Khi tra cứu dược thảo Úc, cần kiểm tra 3 yếu tố: mức độ rủi ro độc tính, tương tác với thuốc đang dùng và tuyệt đối tránh tự dùng nguyên liệu thô chứa Cyanogenic glycosides như hạt mơ đắng.',
        content_markdown: `## 1. Tự nhiên không đồng nghĩa với an toàn tuyệt đối

Mỗi thảo mộc đều chứa hoạt chất sinh học mạnh. Tại Úc, các chế phẩm thảo mộc thương mại lưu hành hợp pháp đều phải tuân thủ quy định kiểm soát chất lượng nghiêm ngặt, trong khi một số hạt thô bị kiểm soát chặt do độc tính tự nhiên.

## 2. Trường hợp cần cảnh báo đặc biệt: Hạt mơ đắng

Hạt mơ đắng chứa Amygdalin — khi vào đường tiêu hóa sẽ giải phóng Cyanide. Cơ quan Tiêu chuẩn Thực phẩm Úc – New Zealand (FSANZ) khuyến cáo không sử dụng hạt mơ đắng thô làm thực phẩm. Trên chualanh.net, mọi hồ sơ thuộc nhóm độc tính cao đều được gắn cảnh báo đỏ và **tuyệt đối không gắn nút mua hàng**.

[diagram slug="dia-canh-bao-tuong-tac-doc-tinh" caption="4 nhóm thuốc nhạy cảm tương tác dược thảo và cảnh báo độc tính cao với Amygdalin trong hạt mơ đắng"]

## 3. Quy tắc 3 bước trước khi dùng thảo mộc bổ trợ

1. Xây dựng nền tảng ăn uống Câu 5 và giấc ngủ trước.
2. Đọc kỹ thành phần theo Chuẩn TGA, chống chỉ định và liều lượng khuyến nghị.
3. Trao đổi với bác sĩ nếu đang mang thai hoặc đang dùng thuốc kê đơn dài ngày.`,
        micro_habit_swap: {
          before: 'Tin theo lời truyền miệng mua thảo mộc thô không rõ liều lượng',
          after: 'Tra cứu mức độ an toàn, cảnh báo tương tác thuốc và hỏi bác sĩ trước khi dùng',
          impact: 'Bảo vệ gan thận và phòng tránh ngộ độc thực vật đáng tiếc',
          timeNeeded: '3 phút kiểm tra hồ sơ',
        },
        reading_time_min: 5,
        cover_image_url: EDITORIAL_IMAGES.herbs,
        cta_slug: 'mua-cardio-zest',
        ymyl_verified: true,
        health_sensitive: true,
        published_at: '2026-12-18T08:00:00Z',
      },
    ],
    knowledgeUnits: [
      {
        id: 'ku-01',
        code: 'KU-TD-001',
        topic: 'Nhai kỹ gạo lứt nguyên cám',
        pillar_slug: 'thuc-duong-hien-dai',
        statement:
          'Nhai kỹ cơm gạo lứt 35–50 lần mỗi miếng giúp enzyme amylase trong nước bọt phân giải tinh bột ngay tại khoang miệng, giảm áp lực lên dạ dày và giúp đường huyết tăng êm.',
        practical_habit: 'Đặt đũa xuống bàn sau mỗi miếng cơm cho tới khi nhai nhuyễn hẳn.',
        safety_boundary:
          'Không tuyên bố gạo lứt chữa khỏi bệnh mạn tính; người đau dạ dày cấp nên ăn dạng cháo mềm.',
      },
      {
        id: 'ku-02',
        code: 'KU-TD-002',
        topic: 'Phân nhóm thực phẩm Câu 3 và Câu 5',
        pillar_slug: 'thuc-duong-hien-dai',
        statement:
          'Nhóm Câu 3 gồm các thực phẩm quá âm hoặc tinh chế mạnh (đường trắng, nước ngọt, đồ lạnh) nên tạm giảm; nhóm Câu 5 gồm ngũ cốc nguyên hạt, rau củ ấm và gia vị lên men tự nhiên giúp lập lại quân bình.',
        practical_habit: 'Ưu tiên thay 1 món thuộc nhóm Câu 3 bằng 1 món nhóm Câu 5 mỗi tuần.',
        safety_boundary: 'Tránh ép ăn kiêng quá mức gây suy kiệt hay thiếu đạm ở người cao tuổi và trẻ nhỏ.',
      },
      {
        id: 'ku-03',
        code: 'KU-NS-001',
        topic: 'Ngủ khung giờ vàng 22h–02h',
        pillar_slug: 'nhip-sinh-hoc',
        statement:
          'Đi ngủ trước 22h30 sau khi đã kết thúc bữa tối tối thiểu 3,5 giờ giúp cơ thể tận dụng đỉnh tiết Melatonin tự nhiên và hạ viêm toàn thân.',
        practical_habit: 'Cài nhắc nhở tắt màn hình lúc 21h15 và ngâm chân nước ấm 10 phút.',
        safety_boundary:
          'Không khuyến khích người bị rối loạn giấc ngủ bệnh lý tự ý ngưng thuốc an thần kê đơn.',
      },
      {
        id: 'ku-04',
        code: 'KU-DT-001',
        topic: 'Ranh giới an toàn dược thảo Úc',
        pillar_slug: 'duoc-thao-an-toan',
        statement:
          'Dược thảo bổ trợ chỉ phát huy tác dụng hỗ trợ trên nền tảng lối sống lành mạnh; tuyệt đối không khuyến nghị tự dùng nguyên liệu có độc tính cao như hạt mơ đắng chứa Amygdalin.',
        practical_habit: 'Luôn kiểm tra nhãn chuẩn hóa và hỏi bác sĩ nếu đang dùng thuốc kê đơn.',
        safety_boundary:
          'Bắt buộc chặn mọi lời hứa chữa khỏi 100% và chặn nút mua hàng với nhóm high_toxicity_risk.',
      },
    ],
    funnelDestinations: [
      {
        id: 'dest-thuc-duong',
        code: 'THUC_DUONG_STORE',
        label: 'Trang bán hàng Thực dưỡng chung',
        base_url: 'https://[DOMAIN_BAN_HANG_THUC_DUONG]',
        default_utm_source: 'chualanh.net',
        default_utm_medium: 'editorial_funnel',
        description: 'Cửa hàng thực phẩm Câu 5: gạo lứt đỏ, tương Miso, Tamari, muối mè, trà củ sen.',
        is_active: true,
        updated_at: '2026-12-20T08:00:00Z',
      },
      {
        id: 'dest-duoc-thao',
        code: 'DUOC_THAO_UC_STORE',
        label: 'Trang bán hàng Dược thảo Úc chung',
        base_url: 'https://[DOMAIN_BAN_HANG_DUOC_THAO_UC]',
        default_utm_source: 'chualanh.net',
        default_utm_medium: 'herbal_reference',
        description: 'Hệ thống phân phối thảo mộc Úc chuẩn nguồn gốc (chặn tuyệt đối nhóm độc tính cao).',
        is_active: true,
        updated_at: '2026-12-20T08:00:00Z',
      },
      {
        id: 'dest-tu-van',
        code: 'TU_VAN_LO_TRINH',
        label: 'Kênh tư vấn lộ trình lối sống',
        base_url: 'https://[LINK_ZALO_HOAC_FORM_TU_VAN]',
        default_utm_source: 'chualanh.net',
        default_utm_medium: 'habit_consult',
        description: 'Kênh đồng hành lập thực đơn thực dưỡng và thói quen nhịp sinh học 7 ngày.',
        is_active: true,
        updated_at: '2026-12-20T08:00:00Z',
      },
    ],
    funnelCtas: [
      {
        id: 'cta-thuc-pham-cau-5',
        cta_slug: 'mua-thuc-pham-cau-5',
        destination_id: 'dest-thuc-duong',
        path_suffix: '/bo-thuc-pham-cau-5',
        utm_campaign: 'thuc_pham_cau_5',
        utm_content: 'editorial_box',
        headline: 'Chuẩn bị gian bếp Thực dưỡng Câu số 5',
        subcopy:
          'Tham khảo bộ gạo lứt đỏ nguyên cám, tương Miso ủ lâu năm và muối mè rang mộc được tuyển chọn đúng chuẩn.',
        button_label: 'Xem thực phẩm Câu 5',
        entity_type: 'food',
        is_enabled: true,
      },
      {
        id: 'cta-immune-reviver',
        cta_slug: 'mua-immune-reviver',
        destination_id: 'dest-duoc-thao',
        path_suffix: '/immune-reviver',
        utm_campaign: 'duoc_thao_uc',
        utm_content: 'immune_reviver_card',
        headline: 'Tham khảo Immune Reviver chính hãng Úc',
        subcopy:
          'Tìm hiểu chi tiết bảng thành phần, chứng nhận nguồn gốc và quy cách đóng gói tại trang phân phối đối tác.',
        button_label: 'Xem thông tin sản phẩm',
        entity_type: 'herb',
        is_enabled: true,
      },
      {
        id: 'cta-cardio-zest',
        cta_slug: 'mua-cardio-zest',
        destination_id: 'dest-duoc-thao',
        path_suffix: '/cardio-zest',
        utm_campaign: 'duoc_thao_uc',
        utm_content: 'cardio_zest_card',
        headline: 'Tham khảo Cardio Zest hỗ trợ tuần hoàn',
        subcopy:
          'Xem đầy đủ hướng dẫn sử dụng tham khảo và nguồn gốc thảo mộc Úc tại hệ thống phân phối chung.',
        button_label: 'Xem thông tin sản phẩm',
        entity_type: 'herb',
        is_enabled: true,
      },
      {
        id: 'cta-milk-thistle',
        cta_slug: 'mua-milk-thistle',
        destination_id: 'dest-duoc-thao',
        path_suffix: '/milk-thistle',
        utm_campaign: 'duoc_thao_uc',
        utm_content: 'milk_thistle_card',
        headline: 'Tham khảo Kế sữa Úc chuẩn hóa Silymarin',
        subcopy: 'Đối chiếu thông tin xuất xứ và khuyến cáo sử dụng an toàn tại trang phân phối chung.',
        button_label: 'Xem thông tin sản phẩm',
        entity_type: 'herb',
        is_enabled: true,
      },
      {
        id: 'cta-tu-van-lo-trinh',
        cta_slug: 'tu-van-lo-trinh-7-ngay',
        destination_id: 'dest-tu-van',
        path_suffix: '',
        utm_campaign: 'lo_trinh_7_ngay',
        utm_content: 'quiz_result',
        headline: 'Nhận gợi ý thực đơn 7 ngày theo kết quả trắc nghiệm',
        subcopy:
          'Kết nối để nhận tài liệu gợi ý bữa cơm Câu 5 và lịch sinh hoạt giờ vàng phù hợp thể trạng hiện tại.',
        button_label: 'Nhận lộ trình tham khảo',
        entity_type: 'protocol',
        is_enabled: true,
      },
    ],
    funnelClicks: [
      {
        id: 'clk-001',
        cta_slug: 'mua-thuc-pham-cau-5',
        destination_id: 'dest-thuc-duong',
        referrer_path: '/thuc-pham',
        user_agent_group: 'mobile',
        clicked_at: '2026-12-19T03:15:00Z',
      },
      {
        id: 'clk-002',
        cta_slug: 'mua-immune-reviver',
        destination_id: 'dest-duoc-thao',
        referrer_path: '/duoc-thao-uc',
        user_agent_group: 'mobile',
        clicked_at: '2026-12-20T09:42:00Z',
      },
      {
        id: 'clk-003',
        cta_slug: 'mua-thuc-pham-cau-5',
        destination_id: 'dest-thuc-duong',
        referrer_path: '/bai-viet/bat-dau-thuc-duong-hien-dai-7-ngay-khong-cuc-doan',
        user_agent_group: 'desktop',
        clicked_at: '2026-12-21T06:20:00Z',
      },
      {
        id: 'clk-004',
        cta_slug: 'tu-van-lo-trinh-7-ngay',
        destination_id: 'dest-tu-van',
        referrer_path: '/trac-nghiem',
        user_agent_group: 'mobile',
        clicked_at: '2026-12-21T14:10:00Z',
      },
      {
        id: 'clk-005',
        cta_slug: 'mua-cardio-zest',
        destination_id: 'dest-duoc-thao',
        referrer_path: '/duoc-thao-uc',
        user_agent_group: 'mobile',
        clicked_at: '2026-12-22T02:05:00Z',
      },
    ],
    seoMeta: [
      {
        id: 'seo-home',
        entity_type: 'page',
        entity_slug: 'home',
        route_path: '/',
        meta_title: 'chualanh.net — Tri Thức Lối Sống Thuận Tự Nhiên & Thực Dưỡng Hiện Đại',
        meta_description:
          'Thư viện tri thức độc lập của Ban Biên Tập chualanh.net về thực dưỡng Câu 3/5, dược thảo Úc tham khảo và rèn thói quen lành mạnh.',
        geo_direct_answer:
          'chualanh.net là thư viện tri thức độc lập bằng tiếng Việt tập trung vào giáo dục thực dưỡng hiện đại, nhịp sinh học thuận tự nhiên và hồ sơ an toàn dược thảo Úc chuẩn YMYL.',
        schema_type: 'WebSite',
        faq: [
          {
            q: 'chualanh.net có phải là phòng khám y tế không?',
            a: 'Không. chualanh.net là nền tảng giáo dục lối sống và dinh dưỡng tham khảo độc lập, không thay thế bác sĩ chuyên khoa.',
          },
        ],
        llms_txt_priority: 100,
        is_indexable: true,
        updated_at: '2026-12-20T08:00:00Z',
      },
      {
        id: 'seo-foods',
        entity_type: 'page',
        entity_slug: 'thuc-pham',
        route_path: '/thuc-pham',
        meta_title: 'Tra cứu Thực phẩm Thực dưỡng Câu 3 & Câu 5 | chualanh.net',
        meta_description:
          'Phân loại rõ ràng nhóm thực phẩm Câu 5 nên ưu tiên, nhóm Câu 3 nên tạm tránh kèm tính Âm – Dương và mẹo nấu dễ tiêu.',
        geo_direct_answer:
          'Danh mục thực phẩm thực dưỡng trên chualanh.net chia thành 3 nhóm: Câu 5 nên ưu tiên (gạo lứt, tương Miso, củ sen), Câu 3 nên tạm tránh (đường tinh luyện, đồ lạnh) và nhóm dùng có điều kiện.',
        schema_type: 'MedicalWebPage',
        faq: [
          {
            q: 'Nhóm thực phẩm Câu số 5 gồm những gì?',
            a: 'Gồm ngũ cốc nguyên hạt như gạo lứt đỏ, rau củ theo mùa, củ sen, muối mè rang nhạt và gia vị lên men tự nhiên như Miso, Tamari.',
          },
        ],
        llms_txt_priority: 95,
        is_indexable: true,
        updated_at: '2026-12-20T08:00:00Z',
      },
      {
        id: 'seo-herbs',
        entity_type: 'page',
        entity_slug: 'duoc-thao-uc',
        route_path: '/duoc-thao-uc',
        meta_title: 'Hồ sơ Dược thảo Úc tham khảo & Cảnh báo an toàn | chualanh.net',
        meta_description:
          'Tra cứu thảo mộc Úc theo hệ cơ quan, mức giá tham khảo và cảnh báo nghiêm ngặt với nhóm độc tính cao như Hạt mơ đắng.',
        geo_direct_answer:
          'Hồ sơ dược thảo Úc trên chualanh.net cung cấp thông tin giáo dục theo từng hệ cơ quan, phân loại mức độ rủi ro và chặn tuyệt đối nút mua hàng đối với nhóm độc tính cao như Hạt mơ đắng Úc.',
        schema_type: 'MedicalWebPage',
        faq: [
          {
            q: 'Vì sao Hạt mơ đắng Úc không có nút mua hàng?',
            a: 'Do chứa Amygdalin có nguy cơ chuyển hóa thành Cyanide gây ngộ độc cấp tính, nên chỉ hiển thị hồ sơ cảnh báo an toàn.',
          },
        ],
        llms_txt_priority: 92,
        is_indexable: true,
        updated_at: '2026-12-20T08:00:00Z',
      },
      {
        id: 'seo-art-1',
        entity_type: 'article',
        entity_slug: 'bat-dau-thuc-duong-hien-dai-7-ngay-khong-cuc-doan',
        route_path: '/bai-viet/bat-dau-thuc-duong-hien-dai-7-ngay-khong-cuc-doan',
        meta_title: 'Bắt đầu thực dưỡng hiện đại trong 7 ngày không cực đoan | chualanh.net',
        meta_description:
          'Lộ trình 7 ngày chuyển đổi sang gạo lứt đỏ, thực phẩm Câu 5 và thói quen nhai kỹ dễ áp dụng cho gia đình Việt.',
        geo_direct_answer:
          'Trong 7 ngày đầu thực dưỡng hiện đại, chỉ cần thay 1 bữa bằng gạo lứt đỏ nấu mềm, tăng rau củ nhóm Câu 5, giảm đường tinh luyện và nhai kỹ 40 lần mỗi miếng.',
        schema_type: 'Article',
        faq: [
          {
            q: 'Người mới có cần ăn số 7 ngay không?',
            a: 'Không nên. Thực dưỡng hiện đại khuyến nghị chuyển đổi êm ái theo tỉ lệ 50% ngũ cốc nguyên hạt, 30% rau củ ấm và 20% đạm – gia vị lên men.',
          },
        ],
        llms_txt_priority: 90,
        is_indexable: true,
        updated_at: '2026-12-20T08:00:00Z',
      },
      ...BATCH1_SEO_META_01_03.map((s) => ({
        ...s,
        faq: s.faq.map((qa) => ({ ...qa })),
      })),
    ],
    aiPillars: EDITORIAL_PILLARS_5.map((p) => ({ ...p, forbidden_claims: [...p.forbidden_claims] })),
    aiTemplates: EDITORIAL_TEMPLATES_V2.map((t) => ({ ...t })),
    aiJobs: EDITORIAL_TOPICS_36_JOBS.map((j) => ({
      ...j,
      ymyl_report: { ...j.ymyl_report, flaggedTerms: [...j.ymyl_report.flaggedTerms] },
      step_logs: [],
    })),
    mediaAssets: [
      {
        id: 'media-001',
        object_key: 'editorial/hero-macrobiotic-table.webp',
        public_url: EDITORIAL_IMAGES.hero,
        entity_type: 'article',
        mime_type: 'image/webp',
        size_bytes: 128884,
        alt_text: 'Mâm cơm thực dưỡng gạo lứt đỏ muối mè và canh củ sen',
        content_hash: '7d58cb7021dc996f78af373df73567a56c12646f0a596f363e686f9aac443b43',
        width: 1200,
        height: 670,
        uploaded_at: '2026-12-18T08:00:00Z',
      },
      {
        id: 'media-002',
        object_key: 'editorial/foods-whole-grains.webp',
        public_url: EDITORIAL_IMAGES.foods,
        entity_type: 'food',
        mime_type: 'image/webp',
        size_bytes: 120960,
        alt_text: 'Gạo lứt đỏ nguyên cám, tương Miso và củ sen tươi',
        content_hash: '2e66ec6f7e158077cef06d0520f4446ef168dce69892cafd2b340c9092ff32b8',
        width: 1200,
        height: 896,
        uploaded_at: '2026-12-18T08:05:00Z',
      },
      {
        id: 'media-003',
        object_key: 'editorial/herbs-australian-botanical.webp',
        public_url: EDITORIAL_IMAGES.herbs,
        entity_type: 'herb',
        mime_type: 'image/webp',
        size_bytes: 89946,
        alt_text: 'Dược thảo Úc tham khảo trên nền đá tự nhiên',
        content_hash: 'bbcfdde655128f63a308fbc64eb1a6d88392342ccc7a3985428599e6a8a1f8e3',
        width: 1200,
        height: 896,
        uploaded_at: '2026-12-18T08:10:00Z',
      },
      {
        id: 'media-004',
        object_key: 'editorial/protocol-morning-breath.webp',
        public_url: EDITORIAL_IMAGES.protocol,
        entity_type: 'protocol',
        mime_type: 'image/webp',
        size_bytes: 50060,
        alt_text: 'Trà ấm và nhật ký thực hành thói quen buổi sáng',
        content_hash: '582883a22adc1b541888f3d214709c8a7a5b3e6082da6a26f82a3317f888d307',
        width: 1200,
        height: 896,
        uploaded_at: '2026-12-18T08:15:00Z',
      },
      ...BATCH1_MEDIA_ASSETS_01_03.map((m) => ({ ...m })),
    ],
    mediaUsageLogs: [
      ...BATCH1_MEDIA_USAGE_01_03.map((u) => ({ ...u })),
      {
        id: 'usage-001',
        asset_id: 'media-001',
        r2_key: 'editorial/hero-macrobiotic-table.webp',
        entity_type: 'article',
        entity_id: 'art-gao-lut-7-ngay',
        role: 'cover',
        created_at: '2026-12-18T08:00:00Z',
      },
      {
        id: 'usage-002',
        asset_id: 'media-004',
        r2_key: 'editorial/protocol-morning-breath.webp',
        entity_type: 'article',
        entity_id: 'art-ngu-gio-vang',
        role: 'cover',
        created_at: '2026-12-18T08:15:00Z',
      },
      {
        id: 'usage-003',
        asset_id: 'media-003',
        r2_key: 'editorial/herbs-australian-botanical.webp',
        entity_type: 'article',
        entity_id: 'art-duoc-thao-an-toan',
        role: 'cover',
        created_at: '2026-12-18T08:20:00Z',
      },
    ],
    auditLogs: [
      {
        id: 'audit-001',
        action: 'SEED_INIT',
        entity_type: 'system',
        entity_id: 'chualanh-db',
        summary: 'Khởi tạo dữ liệu tri thức nền tảng độc lập v2.0 (36 chủ đề, 18 sơ đồ chuẩn, 23 thuật ngữ)',
        actor: 'system',
        created_at: '2026-12-22T08:00:00Z',
      },
    ],
    glossaryTerms: [
      {
        id: 'gl-01',
        slug: 'am-duong',
        term: 'Âm – Dương',
        short_definition:
          'Khái niệm cân bằng nhiệt tính và trạng thái thực phẩm: nhóm quá Âm gây lạnh bụng, mệt mỏi; nhóm quá Dương dễ gây khô nóng; mục tiêu thực dưỡng hiện đại là điểm quân bình ấm áp.',
        pillar_slug: 'thuc-duong-hien-dai',
        related_route: '/trac-nghiem',
        updated_at: '2026-12-20T08:00:00Z',
      },
      {
        id: 'gl-02',
        slug: 'cau-so-3',
        term: 'Câu số 3',
        short_definition:
          'Nhóm thực phẩm mang tính cực Âm hoặc tinh luyện công nghiệp (đường trắng, nước ngọt lạnh, đồ chiên rán nhiều dầu cũ) nên tạm giảm khi cơ thể đang phục hồi.',
        pillar_slug: 'thuc-duong-hien-dai',
        related_route: '/thuc-pham',
        updated_at: '2026-12-20T08:00:00Z',
      },
      {
        id: 'gl-03',
        slug: 'cau-so-5',
        term: 'Câu số 5',
        short_definition:
          'Nhóm thực phẩm quân bình nên ưu tiên hằng ngày: ngũ cốc nguyên cám (gạo lứt đỏ), rau củ rễ theo mùa, củ sen, muối mè rang nhạt và gia vị lên men tự nhiên.',
        pillar_slug: 'thuc-duong-hien-dai',
        related_route: '/thuc-pham',
        updated_at: '2026-12-20T08:00:00Z',
      },
      {
        id: 'gl-04',
        slug: 'chao-nano',
        term: 'Cháo Nano',
        short_definition:
          'Cháo gạo lứt nấu thật nhừ với tỷ lệ nước cao và hạt mềm mịn giúp hệ tiêu hóa nhạy cảm hấp thu dễ dàng mà không phải làm việc quá tải.',
        pillar_slug: 'thuc-duong-hien-dai',
        related_route: '/thuc-pham',
        updated_at: '2026-12-20T08:00:00Z',
      },
      {
        id: 'gl-05',
        slug: 'giac-ngu-gio-vang',
        term: 'Giấc ngủ Giờ Vàng',
        short_definition:
          'Khung giờ 22:00 – 02:00 là giai đoạn cơ thể tiết melatonin tự nhiên mạnh nhất, hỗ trợ tái tạo mô tế bào và phục hồi hệ thần kinh.',
        pillar_slug: 'nhip-sinh-hoc',
        related_route: '/phac-do',
        updated_at: '2026-12-20T08:00:00Z',
      },
      {
        id: 'gl-06',
        slug: 'hit-tho-co-hoanh-4-thi',
        term: 'Hít thở cơ hoành 4 thì',
        short_definition:
          'Kỹ thuật thở chậm bụng phình đều (Hít 4s – Giữ nhẹ 2s – Thở ra 6s – Nghỉ 2s) giúp kích hoạt thần kinh phó giao cảm và làm dịu nhịp tim.',
        pillar_slug: 'nhip-sinh-hoc',
        related_route: '/phac-do',
        updated_at: '2026-12-20T08:00:00Z',
      },
      {
        id: 'gl-07',
        slug: 'tuong-miso',
        term: 'tương Miso',
        short_definition:
          'Gia vị đậu nành lên men tự nhiên lâu năm giàu lợi khuẩn sống và enzyme hỗ trợ tiêu hóa; chỉ hòa vào canh khi đã tắt bếp để giữ trọn men sống.',
        pillar_slug: 'thuc-duong-hien-dai',
        related_route: '/thuc-pham',
        updated_at: '2026-12-20T08:00:00Z',
      },
      {
        id: 'gl-08',
        slug: 'nuoc-tuong-tamari',
        term: 'nước tương Tamari',
        short_definition:
          'Nước tương ủ chượp tự nhiên lâu năm không phụ gia công nghiệp, vị mặn ấm quân bình, dùng lượng nhỏ để nêm canh hoặc chấm rau củ.',
        pillar_slug: 'thuc-duong-hien-dai',
        related_route: '/thuc-pham',
        updated_at: '2026-12-20T08:00:00Z',
      },
      {
        id: 'gl-09',
        slug: 'muoi-me',
        term: 'muối mè',
        short_definition:
          'Hỗn hợp mè rang chín thơm giã vừa nát trộn muối biển hầm theo tỷ lệ nhạt (12–15 phần mè : 1 phần muối), giàu canxi và chất béo tốt.',
        pillar_slug: 'thuc-duong-hien-dai',
        related_route: '/thuc-pham',
        updated_at: '2026-12-20T08:00:00Z',
      },
      {
        id: 'gl-10',
        slug: 'gao-lut-do',
        term: 'gạo lứt đỏ',
        short_definition:
          'Hạt gạo giữ nguyên lớp cám giàu vitamin nhóm B và chất xơ hòa tan; cần ngâm 4–6 tiếng trước khi nấu và nhai kỹ 30–50 lần mỗi miếng.',
        pillar_slug: 'thuc-duong-hien-dai',
        related_route: '/thuc-pham/gao-lut-do-nguyen-cam',
        updated_at: '2026-12-20T08:00:00Z',
      },
      {
        id: 'gl-11',
        slug: 'nhip-sinh-hoc',
        term: 'nhịp sinh học',
        short_definition:
          'Đồng hồ sinh học 24 giờ điều phối giấc ngủ, hormone, tiêu hóa và nhiệt độ cơ thể theo chu kỳ ánh sáng mặt trời.',
        pillar_slug: 'nhip-sinh-hoc',
        related_route: '/phac-do',
        updated_at: '2026-12-20T08:00:00Z',
      },
      {
        id: 'gl-12',
        slug: 'amygdalin',
        term: 'Amygdalin',
        short_definition:
          'Hợp chất tự nhiên trong hạt mơ đắng có thể chuyển hóa thành Cyanide trong đường tiêu hóa — nhóm nguy cơ độc tính cao tuyệt đối không tự ý sử dụng.',
        pillar_slug: 'duoc-thao-an-toan',
        related_route: '/duoc-thao-uc/hat-mo-dang-uc-canh-bao-doc-tinh',
        updated_at: '2026-12-20T08:00:00Z',
      },
      {
        id: 'gl-13',
        slug: 'cu-sen',
        term: 'củ sen',
        short_definition:
          'Rau củ rễ giàu chất xơ và khoáng chất có tính ấm nhẹ, thường nấu canh hoặc hầm cùng gạo lứt để hỗ trợ làm ấm phế và êm dịu hệ hô hấp.',
        pillar_slug: 'thuc-duong-hien-dai',
        related_route: '/thuc-pham',
        updated_at: '2026-12-20T08:00:00Z',
      },
      {
        id: 'gl-14',
        slug: 'tra-bancha',
        term: 'trà Bancha',
        short_definition:
          'Trà lá già lâu năm ít caffein, tính dương nhẹ và kiềm tính, phù hợp uống ấm vào buổi sáng hoặc đầu giờ chiều để hỗ trợ tiêu hóa.',
        pillar_slug: 'thuc-duong-hien-dai',
        related_route: '/thuc-pham',
        updated_at: '2026-12-20T08:00:00Z',
      },
      {
        id: 'gl-15',
        slug: 'canh-duong-sinh',
        term: 'canh dưỡng sinh',
        short_definition:
          'Nước canh nấu chậm từ 5 loại rau củ tự nhiên (củ cải trắng, lá củ cải, cà rốt, ngưu bàng, nấm đông cô) hỗ trợ bổ sung khoáng chất dịu nhẹ.',
        pillar_slug: 'thuc-duong-hien-dai',
        related_route: '/thuc-pham',
        updated_at: '2026-12-20T08:00:00Z',
      },
    ],
    diagrams: [
      {
        id: 'diag-01',
        slug: 'lo-trinh-3-cot',
        title: 'Sơ đồ Lộ trình 3 Cột Quân Bình chualanh.net',
        caption: '3 trụ cột phối hợp: Ăn uống Câu 5 – Nhịp sinh học & Thở 4 thì – Trợ phương thảo mộc an toàn.',
        svg_content:
          '<svg viewBox="0 0 720 260" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Sơ đồ 3 cột quân bình"><rect width="720" height="260" rx="16" fill="var(--cl-cream,#FAF8F5)" stroke="var(--cl-border,#E2DDD2)"/><text x="360" y="38" text-anchor="middle" font-family="Georgia,serif" font-size="18" font-weight="700" fill="var(--cl-leaf,#1A4731)">Lộ Trình 3 Cột Quân Bình — chualanh.net</text><rect x="28" y="64" width="204" height="164" rx="12" fill="var(--cl-surface,#FFFFFF)" stroke="var(--cl-border,#C8D8CE)"/><text x="130" y="96" text-anchor="middle" font-family="sans-serif" font-size="13" font-weight="700" fill="var(--cl-leaf,#1A4731)">1. Ăn uống Câu 5</text><text x="130" y="124" text-anchor="middle" font-family="sans-serif" font-size="12" fill="var(--cl-ink-muted,#57534A)">Gạo lứt đỏ, củ sen,</text><text x="130" y="144" text-anchor="middle" font-family="sans-serif" font-size="12" fill="var(--cl-ink-muted,#57534A)">Miso sống, muối mè</text><text x="130" y="176" text-anchor="middle" font-family="sans-serif" font-size="11" fill="var(--cl-danger,#9F2B2B)">Giảm Câu 3 &amp; đường lạnh</text><rect x="258" y="64" width="204" height="164" rx="12" fill="var(--cl-surface,#FFFFFF)" stroke="var(--cl-border,#C8D8CE)"/><text x="360" y="96" text-anchor="middle" font-family="sans-serif" font-size="13" font-weight="700" fill="var(--cl-leaf,#1A4731)">2. Nhịp sinh học</text><text x="360" y="124" text-anchor="middle" font-family="sans-serif" font-size="12" fill="var(--cl-ink-muted,#57534A)">Ăn tối trước 18h30</text><text x="360" y="144" text-anchor="middle" font-family="sans-serif" font-size="12" fill="var(--cl-ink-muted,#57534A)">Ngủ giờ vàng 22h–02h</text><text x="360" y="176" text-anchor="middle" font-family="sans-serif" font-size="11" fill="var(--cl-leaf,#4A6B58)">Thở cơ hoành 4 thì</text><rect x="488" y="64" width="204" height="164" rx="12" fill="var(--cl-surface,#FFFFFF)" stroke="var(--cl-border,#C8D8CE)"/><text x="590" y="96" text-anchor="middle" font-family="sans-serif" font-size="13" font-weight="700" fill="var(--cl-leaf,#1A4731)">3. Trợ phương an toàn</text><text x="590" y="124" text-anchor="middle" font-family="sans-serif" font-size="12" fill="var(--cl-ink-muted,#57534A)">Dược thảo Úc minh bạch</text><text x="590" y="144" text-anchor="middle" font-family="sans-serif" font-size="12" fill="var(--cl-ink-muted,#57534A)">Tham khảo theo cơ quan</text><text x="590" y="176" text-anchor="middle" font-family="sans-serif" font-size="11" fill="var(--cl-danger,#9F2B2B)">Chặn nhóm độc tính cao</text></svg>',
        pillar_slug: 'thuc-duong-hien-dai',
        updated_at: '2026-12-20T08:00:00Z',
      },
      {
        id: 'diag-02',
        slug: 'nhip-sinh-hoc-24h',
        title: 'Biểu đồ 4 Khung Giờ Vàng Nhịp Sinh Học',
        caption: 'Chu kỳ 24 giờ thuận tự nhiên từ đón nắng sáng đến giấc ngủ tái tạo 22h00–02h00.',
        svg_content:
          '<svg viewBox="0 0 720 240" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="4 khung giờ vàng nhịp sinh học"><rect width="720" height="240" rx="16" fill="var(--cl-cream,#FAF8F5)" stroke="var(--cl-border,#E2DDD2)"/><text x="360" y="36" text-anchor="middle" font-family="Georgia,serif" font-size="18" font-weight="700" fill="var(--cl-leaf,#1A4731)">4 Khung Giờ Vàng Trong Ngày</text><line x1="60" y1="120" x2="660" y2="120" stroke="var(--cl-border,#C8D8CE)" stroke-width="3"/><circle cx="110" cy="120" r="14" fill="var(--cl-badge-bg,#1A4731)"/><text x="110" y="88" text-anchor="middle" font-family="sans-serif" font-size="12" font-weight="700" fill="var(--cl-ink,#1C1B18)">05:30 – 08:30</text><text x="110" y="160" text-anchor="middle" font-family="sans-serif" font-size="12" fill="var(--cl-ink-muted,#57534A)">Nước ấm &amp; Nắng sớm</text><circle cx="275" cy="120" r="14" fill="var(--cl-leaf-soft,#4A6B58)"/><text x="275" y="88" text-anchor="middle" font-family="sans-serif" font-size="12" font-weight="700" fill="var(--cl-ink,#1C1B18)">11:00 – 13:30</text><text x="275" y="160" text-anchor="middle" font-family="sans-serif" font-size="12" fill="var(--cl-ink-muted,#57534A)">Nhai kỹ &amp; Thở 5 phút</text><circle cx="445" cy="120" r="14" fill="var(--cl-warn,#8C5A2B)"/><text x="445" y="88" text-anchor="middle" font-family="sans-serif" font-size="12" font-weight="700" fill="var(--cl-ink,#1C1B18)">16:30 – 18:30</text><text x="445" y="160" text-anchor="middle" font-family="sans-serif" font-size="12" fill="var(--cl-ink-muted,#57534A)">Ăn tối nhẹ sớm</text><circle cx="610" cy="120" r="14" fill="var(--cl-badge-bg,#133524)"/><text x="610" y="88" text-anchor="middle" font-family="sans-serif" font-size="12" font-weight="700" fill="var(--cl-ink,#1C1B18)">21:00 – 22:30</text><text x="610" y="160" text-anchor="middle" font-family="sans-serif" font-size="12" fill="var(--cl-ink-muted,#57534A)">Tắt màn hình &amp; Ngủ sâu</text></svg>',
        pillar_slug: 'nhip-sinh-hoc',
        updated_at: '2026-12-20T08:00:00Z',
      },
      {
        id: 'diag-03',
        slug: 'thap-thuc-pham-cau-5',
        title: 'Tỷ Lệ Bữa Cơm Thực Dưỡng Hiện Đại',
        caption: 'Phân bổ tham khảo: 50% ngũ cốc nguyên hạt, 30% rau củ theo mùa, 15% đậu đạm lành & 5% gia vị lên men.',
        svg_content:
          '<svg viewBox="0 0 720 250" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Tỷ lệ bữa cơm thực dưỡng"><rect width="720" height="250" rx="16" fill="var(--cl-cream,#FAF8F5)" stroke="var(--cl-border,#E2DDD2)"/><text x="360" y="36" text-anchor="middle" font-family="Georgia,serif" font-size="18" font-weight="700" fill="var(--cl-leaf,#1A4731)">Cấu Trúc Bữa Cơm Quân Bình Câu Số 5</text><rect x="60" y="68" width="600" height="36" rx="8" fill="var(--cl-badge-bg,#1A4731)"/><text x="360" y="91" text-anchor="middle" font-family="sans-serif" font-size="13" font-weight="700" fill="#FFFFFF">50% Ngũ cốc nguyên hạt (Gạo lứt đỏ, kê, yến mạch nguyên cám)</text><rect x="110" y="114" width="500" height="34" rx="8" fill="var(--cl-leaf-soft,#4A6B58)"/><text x="360" y="136" text-anchor="middle" font-family="sans-serif" font-size="13" font-weight="600" fill="#FFFFFF">30% Rau củ rễ theo mùa (Củ sen, bí đỏ, cải xanh, cà rốt)</text><rect x="170" y="158" width="380" height="32" rx="8" fill="var(--cl-sage-mid,#6A8B76)"/><text x="360" y="179" text-anchor="middle" font-family="sans-serif" font-size="12" font-weight="600" fill="#FFFFFF">15% Đậu hạt &amp; Đạm dễ tiêu (Đậu đỏ, rong biển, cá nhỏ)</text><rect x="230" y="200" width="260" height="30" rx="8" fill="var(--cl-surface,#EFECE4)" stroke="var(--cl-border,#C8D8CE)"/><text x="360" y="220" text-anchor="middle" font-family="sans-serif" font-size="12" font-weight="600" fill="var(--cl-ink,#1C1B18)">5% Gia vị lên men (Miso, Tamari, muối mè)</text></svg>',
        pillar_slug: 'thuc-duong-hien-dai',
        updated_at: '2026-12-20T08:00:00Z',
      },
    ],
  };

  state.foods = dedupeBySlug(state.foods, extraFoods);
  state.herbs = dedupeBySlug(state.herbs, extraHerbs);
  state.conditions = dedupeBySlug(state.conditions, extraConditions);
  state.glossaryTerms = dedupeBySlug(state.glossaryTerms, EXPANDED_GLOSSARY_V2);
  state.diagrams = dedupeBySlug(state.diagrams, CANONICAL_DIAGRAMS_18);

  return state;
}
