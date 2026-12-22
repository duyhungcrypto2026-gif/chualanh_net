import type {
  AustralianHerb,
  FoodClassification,
  FoodItem,
  HealthCondition,
  HerbRiskLevel,
  YinYangScore,
} from '../shared/types';
import { removeVietnameseAccents } from '../shared/http';

const FOOD_GROUP_LABELS: Record<string, string> = {
  grains_starches: 'Ngũ cốc & Tinh bột',
  vegetables_seaweed: 'Rau củ & Rong biển',
  animal_protein: 'Đạm động vật tham khảo',
  legumes_nuts_dairy: 'Đậu hạt & Sữa hạt/Sữa dê',
  seasonings_beverages: 'Gia vị lên men & Trà dưỡng sinh',
  processed_oils_stimulants: 'Trái cây & Thực phẩm chế biến',
};

const ORGAN_LABELS: Record<string, string> = {
  'mien-dich': 'Hệ miễn dịch & Phục hồi',
  'phuc-hoi-tong-quat': 'Phục hồi sinh lực tổng quát',
  'tim-mach': 'Tim mạch & Huyết áp',
  'mo-mau': 'Gan & Chuyển hóa mỡ máu',
  'noi-tiet': 'Nội tiết & Đường huyết',
  'than-kinh': 'Thần kinh & Giấc ngủ',
  'ho-hap': 'Hô hấp & Dị ứng mũi xoang',
  'da-lieu': 'Da liễu & Thanh nhiệt',
  'xuong-khop': 'Cơ xương khớp & Sụn khớp',
  'sinh-ly-nam': 'Sinh lý nam & Tuyến tiền liệt',
  'tieu-hoa': 'Tiêu hóa & Hệ vi sinh ruột',
  'u-buou': 'Hồ sơ cảnh báo độc tính cao',
};

function mapYinYang(nature: string): YinYangScore {
  const lower = removeVietnameseAccents(nature);
  if (lower.includes('qua duong')) return 'strongly_yang';
  if (lower.includes('duong')) return 'yang';
  if (lower.includes('quan binh')) return 'balanced';
  if (lower.includes('am')) return 'yin';
  return 'balanced';
}

function mapRiskLevel(raw: string): HerbRiskLevel {
  if (raw === 'high_toxicity_risk') return 'high_toxicity_risk';
  if (raw === 'caution_medication_interaction') return 'moderate_caution';
  return 'low';
}

/**
 * Full real-world Vietnamese Macrobiotic & Australian Herbs catalog from chualanh_net_seed_data.json
 * merged seamlessly with our interactive UI slugs so all 13 foods, 14 herbs, and 4 conditions are live!
 */
export function getMasterCatalogAdditions(images: {
  foods: string;
  herbs: string;
}): {
  extraFoods: FoodItem[];
  extraHerbs: AustralianHerb[];
  extraConditions: HealthCondition[];
} {
  const rawFoods: Array<{
    slug: string;
    name: string;
    food_group: string;
    recommendation_status: FoodClassification;
    yin_yang_nature: string;
    macrobiotic_rationale: string;
    condition_exceptions: string;
    preparation_tip: string;
  }> = [
    {
      slug: 'chao-nano-gao-lut',
      name: 'Cháo Nano gạo lứt (nấu áp suất nhừ)',
      food_group: 'Ngũ cốc chế biến dễ tiêu',
      recommendation_status: 'prefer_q5',
      yin_yang_nature: 'Quân bình, rất dễ hấp thu',
      macrobiotic_rationale:
        'Cách chế biến ứng dụng phổ biến trong thực dưỡng hiện đại cho người lớn tuổi, người đau dạ dày hoặc tiêu hóa yếu khó nhai cơm lứt khô; nấu nhừ giúp ruột non hấp thu nhẹ nhàng.',
      condition_exceptions:
        'Người tiểu đường cần theo dõi đường huyết sau ăn vì cháo nấu quá nhừ có chỉ số đường huyết (GI) cao hơn cơm lứt nguyên hạt.',
      preparation_tip:
        '1 chén cơm gạo lứt hữu cơ + 4 chén nước sạch + vài hạt muối hột, nấu chế độ cháo nồi áp suất đến khi sánh mịn.',
    },
    {
      slug: 'xich-tieu-dau-hat-bi-hat-huong-duong',
      name: 'Xích tiểu đậu, hạt bí & hạt hướng dương',
      food_group: 'legumes_nuts_dairy',
      recommendation_status: 'prefer_q5',
      yin_yang_nature: 'Quân bình',
      macrobiotic_rationale:
        'Xích tiểu đậu (hạt dẹt hình quả thận, mầm trắng lớn) hỗ trợ tốt cho thận; hạt bí và hướng dương ít gây viêm hơn nhóm hạt nhiều Omega-6.',
      condition_exceptions:
        'Khi đang có u bướu, ngứa hoặc viêm sưng, nên hạn chế mè, đậu phộng, hạt điều, óc chó, hạnh nhân.',
      preparation_tip: 'Ngâm kỹ xích tiểu đậu 6–8 giờ trước khi nấu chung với cơm lứt hoặc hầm mềm.',
    },
    {
      slug: 'rong-bien-kombu-wakame-hijiki',
      name: 'Rong biển (Kombu, Wakame, Hijiki)',
      food_group: 'vegetables_seaweed',
      recommendation_status: 'conditional',
      yin_yang_nature: 'Kombu/Wakame: Âm; Hijiki: Dương hơn',
      macrobiotic_rationale:
        'Giàu khoáng chất biển và chất xơ hòa tan hỗ trợ tiêu hóa và tuần hoàn mạch máu.',
      condition_exceptions:
        'Người bệnh tuyến giáp nên tránh Kombu và Wakame; chỉ dùng lượng nhỏ Hijiki 1–2 lần/tuần và tham khảo bác sĩ nội tiết vì hàm lượng i-ốt.',
      preparation_tip: 'Ngâm rửa sạch trước khi hầm canh rau củ hoặc kho cùng tương Tamari.',
    },
    {
      slug: 'tao-xoan-spirulina',
      name: 'Tảo xoắn Spirulina (viên nén / bột)',
      food_group: 'Bổ sung đạm thực vật & vi chất',
      recommendation_status: 'conditional',
      yin_yang_nature: 'Hơi Âm (giàu diệp lục & khoáng chất)',
      macrobiotic_rationale:
        'Nguồn bổ sung 9 axit amin thiết yếu, vitamin và khoáng chất hỗ trợ dinh dưỡng cho người ăn chay trường hoặc suy nhược.',
      condition_exceptions:
        'Chọn nguồn nuôi trồng sạch kiểm nghiệm kim loại nặng; người bệnh tự miễn, gout hoặc đang dùng thuốc chống đông máu cần hỏi bác sĩ.',
      preparation_tip: 'Dùng lượng vừa phải với nước ấm theo hướng dẫn nhãn sản phẩm và thể trạng.',
    },
    {
      slug: 'ca-nho-tep-riu-trung-ga-ta',
      name: 'Cá nhỏ thịt trắng (cá cơm, cá bống), tép riu & trứng gà ta',
      food_group: 'animal_protein',
      recommendation_status: 'prefer_q5',
      yin_yang_nature: 'Dương nhẹ',
      macrobiotic_rationale:
        'Bổ sung đạm chất lượng và vitamin B12 với lượng vừa phải cho người không ăn thuần chay.',
      condition_exceptions:
        'Dùng lượng nhỏ 2–3 bữa/tuần; người ăn chay trường cần xét nghiệm chỉ số B12 định kỳ.',
      preparation_tip: 'Kho nhạt với tương Tamari hoặc nấu súp ấm, hạn chế chiên ngập dầu.',
    },
    {
      slug: 'nhom-rau-cu-ho-ca-va-tinh-am',
      name: 'Rau củ họ cà & tính Âm (cà chua, cà tím, cà pháo, khoai tây, măng)',
      food_group: 'vegetables_seaweed',
      recommendation_status: 'avoid_q3',
      yin_yang_nature: 'Âm',
      macrobiotic_rationale:
        'Nhóm thực phẩm mang tính âm cao, dễ gây lạnh bụng hoặc làm chậm quá trình lập lại quân bình khi đang mệt mỏi, đau nhức khớp.',
      condition_exceptions:
        'Riêng nấm đông cô được dùng với tỷ lệ cân bằng trong Canh dưỡng sinh.',
      preparation_tip: 'Tạm giảm trong giai đoạn đầu lập lại quân bình; ưu tiên rau củ rễ nấu chín.',
    },
    {
      slug: 'thit-do-noi-tang-hai-san-lon',
      name: 'Thịt đỏ, nội tạng động vật & hải sản lớn công nghiệp',
      food_group: 'animal_protein',
      recommendation_status: 'avoid_q3',
      yin_yang_nature: 'Quá Dương / tạo axit',
      macrobiotic_rationale:
        'Tạo gánh nặng chuyển hóa cho gan thận và tăng tính axit khi tiêu thụ thường xuyên.',
      condition_exceptions: 'Tránh hoàn toàn nội tạng động vật khi đang mỡ máu hoặc gout.',
      preparation_tip: 'Giảm dần tần suất trong thực đơn tuần, thay bằng đậu hạt và cá nhỏ thịt trắng.',
    },
    {
      slug: 'sua-de-thay-sua-bo',
      name: 'Sữa dê (thay thế sữa bò công nghiệp)',
      food_group: 'legumes_nuts_dairy',
      recommendation_status: 'conditional',
      yin_yang_nature: 'Quân bình hơn sữa bò',
      macrobiotic_rationale:
        'Cấu trúc dinh dưỡng dịu nhẹ hơn sữa bò công nghiệp, phù hợp hỗ trợ bổ sung đạm cho người gầy yếu khó hấp thu.',
      condition_exceptions: 'Tránh sữa bò và sữa đậu nành công nghiệp nhiều đường trong giai đoạn đầu.',
      preparation_tip: 'Uống ấm lượng nhỏ (1 ly nhỏ/ngày) tách rời bữa cơm chính.',
    },
  ];

  const rawHerbs: Array<{
    slug: string;
    product_name: string;
    vietnamese_name: string;
    packaging: string;
    reference_price_vnd: number;
    herb_count_note: string;
    claimed_benefits: string;
    primary_system: string;
    usage_guidance: string;
    safety_warning: string;
    risk_level: string;
    cta_slug: string | null;
  }> = [
    {
      slug: 'age-reviver-phuc-hoi-sinh-luc',
      product_name: 'Age Reviver',
      vietnamese_name: 'Phục hồi sinh lực (G&W Aust)',
      packaging: 'Hộp 60 viên',
      reference_price_vnd: 1450000,
      herb_count_note: '15–16 loại dược thảo Úc',
      claimed_benefits:
        'Hỗ trợ phục hồi sinh lực, chống lão hóa, tăng sức đề kháng và cân bằng âm dương cho người suy nhược.',
      primary_system: 'phuc-hoi-tong-quat',
      usage_guidance: 'Uống sau bữa ăn, 2 lần/ngày (sáng và chiều), 1–2 viên/lần theo đợt 2–3 tháng.',
      safety_warning:
        'Không thay thế thuốc chữa bệnh; thận trọng với phụ nữ mang thai và người đang dùng thuốc điều trị mãn tính.',
      risk_level: 'standard',
      cta_slug: 'mua-immune-reviver',
    },
    {
      slug: 'age-essential-mai-tre-trung',
      product_name: 'Age Essential',
      vietnamese_name: 'Mãi trẻ trung — Duy trì nền tảng (G&W Aust)',
      packaging: 'Hộp 60 viên',
      reference_price_vnd: 840000,
      herb_count_note: 'Công thức thảo dược duy trì nhẹ nhàng',
      claimed_benefits:
        'Hỗ trợ duy trì sức khỏe tổng quát hằng ngày và thường được dùng làm chất dẫn phối hợp trong chế độ chăm sóc lối sống.',
      primary_system: 'phuc-hoi-tong-quat',
      usage_guidance: 'Uống sau ăn theo hướng dẫn nhãn sản phẩm, phù hợp giai đoạn duy trì.',
      safety_warning: 'Sản phẩm hỗ trợ sức khỏe, không phải thuốc và không thay thế thuốc chữa bệnh.',
      risk_level: 'standard',
      cta_slug: 'mua-immune-reviver',
    },
    {
      slug: 'cholesol-ha-mo-mau',
      product_name: 'Cholesol',
      vietnamese_name: 'Hỗ trợ hạ mỡ máu & Gan (G&W Aust)',
      packaging: 'Hộp 60 viên',
      reference_price_vnd: 1170000,
      herb_count_note: 'Tổ hợp thảo dược hỗ trợ gan và chuyển hóa lipid',
      claimed_benefits:
        'Hỗ trợ kiểm soát cholesterol máu và giảm tích tụ mỡ thừa kết hợp chế độ ăn không dầu công nghiệp, không nội tạng.',
      primary_system: 'mo-mau',
      usage_guidance: 'Uống 2 lần/ngày sau ăn và xét nghiệm lại chỉ số lipid máu định kỳ.',
      safety_warning: 'Cần theo dõi men gan và mỡ máu cùng bác sĩ trước khi điều chỉnh thuốc statin.',
      risk_level: 'caution_medication_interaction',
      cta_slug: 'mua-cardio-zest',
    },
    {
      slug: 'glucopia-ho-tro-tieu-duong',
      product_name: 'Glucopia',
      vietnamese_name: 'Hỗ trợ ổn định đường huyết (G&W Aust)',
      packaging: 'Hộp 60 viên',
      reference_price_vnd: 990000,
      herb_count_note: 'Thảo dược hỗ trợ chuyển hóa đường và tuyến tụy',
      claimed_benefits:
        'Hỗ trợ ổn định đường huyết và cải thiện đáp ứng chuyển hóa đường khi phối hợp ăn cơm gạo lứt và đi bộ hằng ngày.',
      primary_system: 'noi-tiet',
      usage_guidance: 'Dùng kèm máy đo đường huyết cá nhân theo dõi lúc đói và sau ăn 2 giờ.',
      safety_warning:
        'Nguy cơ hạ đường huyết nếu phối hợp không kiểm soát với insulin hoặc thuốc tiểu đường; tuyệt đối không tự ý bỏ thuốc Tây.',
      risk_level: 'caution_medication_interaction',
      cta_slug: 'mua-cardio-zest',
    },
    {
      slug: 'neurozeal-phuc-hoi-than-kinh',
      product_name: 'Neurozeal',
      vietnamese_name: 'Hỗ trợ phục hồi hệ thần kinh & Giấc ngủ (G&W Aust)',
      packaging: 'Hộp 60 viên',
      reference_price_vnd: 1130000,
      herb_count_note: 'Thảo dược chuyên biệt cho tế bào thần kinh',
      claimed_benefits:
        'Hỗ trợ người mất ngủ kinh niên, rối loạn tiền đình, đau nửa đầu và suy giảm trí nhớ trên nền tảng ngủ giờ vàng và ăn gạo lứt.',
      primary_system: 'than-kinh',
      usage_guidance: 'Uống 2–3 lần/ngày sau ăn theo hướng dẫn nhãn, kiên trì kết hợp thở cơ hoành.',
      safety_warning:
        'Người đang điều trị rối loạn tâm thần, động kinh hoặc Parkinson tuyệt đối không tự ý ngưng thuốc chuyên khoa.',
      risk_level: 'caution_medication_interaction',
      cta_slug: 'mua-immune-reviver',
    },
    {
      slug: 'biminne-1-viem-xoang-di-ung-ho-hap',
      product_name: 'Biminne I',
      vietnamese_name: 'Hỗ trợ viêm xoang & Dị ứng hô hấp (G&W Aust)',
      packaging: 'Hộp 60 viên',
      reference_price_vnd: 790000,
      herb_count_note: 'Thảo dược điều hòa miễn dịch đường hô hấp',
      claimed_benefits:
        'Hỗ trợ giảm dị ứng mũi xoang, nhạy cảm thời tiết bằng cách điều hòa phản ứng dị ứng đường hô hấp.',
      primary_system: 'ho-hap',
      usage_guidance: 'Uống theo đợt 2–3 tháng kết hợp tránh khói bụi và thực phẩm gây lạnh.',
      safety_warning: 'Không dùng thay thế thuốc xịt cắt cơn hen cấp tính.',
      risk_level: 'standard',
      cta_slug: 'mua-immune-reviver',
    },
    {
      slug: 'biminne-2-thanh-nhiet-di-ung-da',
      product_name: 'Biminne II',
      vietnamese_name: 'Hỗ trợ thanh nhiệt & Dị ứng ngoài da (G&W Aust)',
      packaging: 'Hộp 60 viên',
      reference_price_vnd: 840000,
      herb_count_note: 'Thảo dược thanh nhiệt, làm dịu da',
      claimed_benefits:
        'Hỗ trợ làm dịu da, giảm mẩn đỏ và dị ứng ngoài da khi kết hợp kiêng đồ ngọt, đậu phộng và hải sản.',
      primary_system: 'da-lieu',
      usage_guidance: 'Uống sau ăn theo hướng dẫn nhãn sản phẩm.',
      safety_warning: 'Nếu da nhiễm trùng nặng hoặc sưng phù toàn thân, cần đi khám bác sĩ da liễu ngay.',
      risk_level: 'standard',
      cta_slug: 'mua-immune-reviver',
    },
    {
      slug: 'paingo-giam-dau-nhuc',
      product_name: 'PainGo',
      vietnamese_name: 'Hỗ trợ giảm đau nhức cơ xương khớp (G&W Aust)',
      packaging: 'Hộp 60 viên',
      reference_price_vnd: 790000,
      herb_count_note: 'Thảo dược hỗ trợ giảm đau cơ xương khớp',
      claimed_benefits: 'Hỗ trợ giảm đau nhức cơ khớp nhẹ đến vừa kết hợp vận động trị liệu.',
      primary_system: 'xuong-khop',
      usage_guidance: 'Uống sau ăn theo hướng dẫn nhãn, có thể phối hợp Joint Essential.',
      safety_warning:
        'Không thay thế chẩn đoán nguyên nhân cơn đau cấp tính (đau ngực, đau bụng dữ dội, chấn thương).',
      risk_level: 'standard',
      cta_slug: 'mua-cardio-zest',
    },
    {
      slug: 'joint-essential-tai-tao-sun-khop',
      product_name: 'Joint Essential',
      vietnamese_name: 'Hỗ trợ xương khớp & Mô sụn (G&W Aust)',
      packaging: 'Hộp 60 viên',
      reference_price_vnd: 700000,
      herb_count_note: 'Công thức nuôi dưỡng sụn và dịch khớp',
      claimed_benefits:
        'Hỗ trợ nuôi dưỡng mô sụn và dịch khớp gối, khớp háng kết hợp tắm nắng sáng và bơi lội nhẹ nhàng.',
      primary_system: 'xuong-khop',
      usage_guidance: 'Tối đa 2 viên/ngày trong 3–4 tháng đầu, sau đó giảm 1 viên/ngày duy trì.',
      safety_warning: 'Sản phẩm hỗ trợ, không thay thế can thiệp chấn thương chỉnh hình khi khớp hư hại nặng.',
      risk_level: 'standard',
      cta_slug: 'mua-cardio-zest',
    },
    {
      slug: 'maxiboost-va-prostacopia-nam-gioi',
      product_name: 'Maxiboost & Prostacopia',
      vietnamese_name: 'Hỗ trợ sinh lý nam & Tuyến tiền liệt (G&W Aust)',
      packaging: 'Hộp 60 viên',
      reference_price_vnd: 1200000,
      herb_count_note: '26 thành phần thảo dược chuyên biệt cho nam giới',
      claimed_benefits:
        'Hỗ trợ sức khỏe sinh lý nam giới và chăm sóc tuyến tiền liệt ở nam giới trên 40 tuổi.',
      primary_system: 'sinh-ly-nam',
      usage_guidance: 'Uống sau ăn theo nhãn sản phẩm, đánh giá định kỳ cùng xét nghiệm PSA.',
      safety_warning: 'Nam giới có chỉ số PSA tăng cao cần thăm khám bác sĩ tiết niệu để tầm soát chuyên sâu.',
      risk_level: 'standard',
      cta_slug: 'mua-immune-reviver',
    },
    {
      slug: 'probiotic-31-ty-loi-khuan-uc',
      product_name: 'Probiotic 31 Billion',
      vietnamese_name: 'Men vi sinh 31 tỷ lợi khuẩn Úc',
      packaging: 'Lọ 60 viên',
      reference_price_vnd: 1020000,
      herb_count_note: '31 tỷ lợi khuẩn đường ruột',
      claimed_benefits:
        'Hỗ trợ cân bằng hệ vi sinh đường ruột, cải thiện tiêu hóa và hấp thu dưỡng chất sau đợt dùng kháng sinh.',
      primary_system: 'tieu-hoa',
      usage_guidance: 'Dùng theo hướng dẫn nhà sản xuất, kết hợp thực phẩm lên men tự nhiên (Miso, Tamari).',
      safety_warning: 'Người suy giảm miễn dịch nặng nên hỏi ý kiến bác sĩ trước khi dùng men vi sinh liều cao.',
      risk_level: 'standard',
      cta_slug: 'mua-immune-reviver',
    },
  ];

  const extraConditions: HealthCondition[] = [
    {
      id: 'cond-tieu-duong',
      slug: 'tieu-duong-type-2',
      name: 'Tiểu đường & Kháng insulin',
      name_unsigned: 'tieu duong khang insulin',
      organ_system: 'Nội tiết & Chuyển hóa',
      summary:
        'Ưu tiên ngũ cốc nguyên cám (gạo lứt), rau củ nhóm Câu 5, cắt đường tinh luyện và duy trì đi bộ nhẹ 15 phút sau bữa ăn.',
      geo_direct_answer:
        'Trong thực dưỡng hiện đại, hỗ trợ lối sống cho người tiểu đường tập trung thay cơm trắng bằng gạo lứt nguyên cám giàu chất xơ, loại bỏ đường tinh luyện, vận động đều đặn và luôn theo dõi đường huyết cùng bác sĩ nội tiết.',
      lifestyle_focus:
        'Chuyển dần từ cơm trắng sang gạo lứt nấu mềm, nhai kỹ, ăn rau trước tinh bột và đo đường huyết định kỳ.',
      medical_disclaimer:
        'Bắt buộc theo dõi đường huyết bằng máy đo và giữ liên lạc với bác sĩ nội tiết; tuyệt đối không tự ý bỏ ngang thuốc hoặc insulin.',
      cta_slug: 'mua-thuc-pham-cau-5',
      protocol_slugs: ['phac-do-7-buoc-quan-binh-than-tam'],
      updated_at: '2026-12-20T08:00:00Z',
    },
    {
      id: 'cond-huyet-ap-mo-mau',
      slug: 'cao-huyet-ap-va-mo-mau',
      name: 'Cao huyết áp & Mỡ máu cao',
      name_unsigned: 'cao huyet ap va mo mau cao',
      organ_system: 'Tim mạch & Tuần hoàn',
      summary:
        'Giảm dầu chiên rán công nghiệp, nội tạng động vật; tăng chất xơ hòa tan từ gạo lứt, rau củ luộc và hít thở cơ hoành 4 thì mỗi ngày.',
      geo_direct_answer:
        'Hỗ trợ lối sống cho người cao huyết áp và mỡ máu cao gồm loại bỏ dầu chiên đi chiên lại, nội tạng động vật, kiểm soát lượng muối hằng ngày, đi bộ đều đặn và theo dõi chỉ số huyết áp – lipid máu cùng bác sĩ.',
      lifestyle_focus:
        'Ăn nhạt, ưu tiên hấp/luộc, tập thở chậm 4 thì buổi sáng tối và kiểm soát căng thẳng.',
      medical_disclaimer:
        'Theo dõi huyết áp hằng ngày và xét nghiệm lipid máu định kỳ; mọi điều chỉnh thuốc huyết áp hoặc statin phải do bác sĩ quyết định.',
      cta_slug: 'mua-cardio-zest',
      protocol_slugs: ['phac-do-7-buoc-quan-binh-than-tam'],
      updated_at: '2026-12-20T08:00:00Z',
    },
    {
      id: 'cond-thoai-hoa-khop',
      slug: 'thoai-hoa-khop-dau-nhuc',
      name: 'Thoái hóa khớp & Đau nhức xương khớp',
      name_unsigned: 'thoai hoa khop dau nhuc xuong khop',
      organ_system: 'Cơ xương khớp',
      summary:
        'Tắm nắng sáng 15 phút tổng hợp vitamin D3 tự nhiên, giảm thực phẩm quá âm (đồ lạnh, họ cà, đường ngọt) và vận động thủy trị liệu nhẹ nhàng.',
      geo_direct_answer:
        'Chăm sóc lối sống cho người thoái hóa khớp kết hợp tắm nắng dịu buổi sáng 15 phút, hạn chế đường tinh luyện và thực phẩm lạnh, duy trì bơi lội hoặc đi bộ nhẹ và thăm khám bác sĩ cơ xương khớp khi đau kéo dài.',
      lifestyle_focus:
        'Tắm nắng sáng sớm, giữ ấm khớp buổi tối, ăn thực phẩm Câu 5 ấm bụng và tập kéo giãn nhẹ.',
      medical_disclaimer:
        'Kết hợp vật lý trị liệu và khám chuyên khoa cơ xương khớp khi đau kéo dài, sưng nóng đỏ hoặc hạn chế vận động.',
      cta_slug: 'mua-cardio-zest',
      protocol_slugs: ['phac-do-7-buoc-quan-binh-than-tam'],
      updated_at: '2026-12-20T08:00:00Z',
    },
  ];

  return {
    extraFoods: rawFoods.map((f, idx) => ({
      id: `food-master-${idx + 1}`,
      slug: f.slug,
      name: f.name,
      name_unsigned: removeVietnameseAccents(f.name),
      classification: f.recommendation_status,
      yin_yang_score: mapYinYang(f.yin_yang_nature),
      food_group: FOOD_GROUP_LABELS[f.food_group] || f.food_group,
      summary: f.macrobiotic_rationale,
      cooking_tip: f.preparation_tip,
      caution_note: f.condition_exceptions,
      image_url: images.foods,
      cta_slug: f.recommendation_status === 'prefer_q5' ? 'mua-thuc-pham-cau-5' : null,
      updated_at: '2026-12-20T08:00:00Z',
    })),
    extraHerbs: rawHerbs.map((h, idx) => ({
      id: `herb-master-${idx + 1}`,
      slug: h.slug,
      name: `${h.product_name} (${h.vietnamese_name})`,
      name_unsigned: removeVietnameseAccents(`${h.product_name} ${h.vietnamese_name}`),
      english_name: `${h.product_name} · ${h.herb_count_note}`,
      organ_system: ORGAN_LABELS[h.primary_system] || h.primary_system,
      risk_level: mapRiskLevel(h.risk_level),
      reference_price_vnd: h.reference_price_vnd,
      specification: h.packaging,
      summary: h.claimed_benefits,
      usage_guide: h.usage_guidance,
      safety_warning: h.safety_warning,
      image_url: images.herbs,
      cta_slug: h.risk_level === 'high_toxicity_risk' ? null : h.cta_slug,
      updated_at: '2026-12-20T08:00:00Z',
    })),
    extraConditions,
  };
}
