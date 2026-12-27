import { CategoryMeta, DairyHubState, DairyProduct } from '../types/dairy';
import { DAIRY_SVGS } from './dairySvgArt';

const getBaseUrl = () =>
  (import.meta as { env?: { BASE_URL?: string } }).env?.BASE_URL ?? '/';

const publicAsset = (path: string) =>
  `${getBaseUrl()}${path.startsWith('/') ? path.slice(1) : path}`;

export function normalizeAssetUrl(url?: string): string | undefined {
  if (!url) return url;
  const trimmed = url.trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('/Onlinemilkstore/src/assets/')) {
    return publicAsset(trimmed.slice('/Onlinemilkstore'.length));
  }
  if (trimmed.startsWith('/src/assets/')) {
    return publicAsset(trimmed);
  }
  return trimmed;
}

export const CATALOG_PDF_URL = publicAsset(
  'assets/aistudio/Apna-Kirana-Dairy-Catalog-2026-12-26_b0f35fd5.pdf'
);

export const BRAND_INFO = {
  brandName: 'Kamal Doodh Bhandar',
  hubTitleEn: 'Kamal Doodh Bhandar — Dairy Products Hub',
  hubTitleHi: 'कमल दूध भण्डार — डेयरी प्रोडक्ट्स हब',
  poweredBy: 'Powered by Vishwa Tech Group',
  website: 'www.vishwatechgroup.in',
  websiteUrl: 'https://www.vishwatechgroup.in',
  guideEn: 'Guided by Vishwendra Sir',
  guideHi: 'मार्गदर्शन: विश्वेन्द्र सर',
  phone: '8273591522',
  phoneSecondary: '7217228823',
  whatsapp: '917217228823',
  whatsappDisplay: '+91 72172 28823',
  email: 'realclassesguruji@gmail.com',
  regionEn: 'UP / Agra Fresh Market Rates',
  regionHi: 'यूपी / आगरा ताज़ा बाज़ार भाव',
  heroImage: publicAsset('src/assets/images/hero_dairy_counter_1798199679161.jpg'),
};

export const DAIRY_CATEGORIES: CategoryMeta[] = [
  {
    id: 'milk',
    labelHi: 'दूध (Milk)',
    labelEn: 'Milk',
    shortHi: 'दूध',
    shortEn: 'Milk',
  },
  {
    id: 'curd',
    labelHi: 'दही, छाछ व लस्सी',
    labelEn: 'Curd, Buttermilk & Lassi',
    shortHi: 'दही व लस्सी',
    shortEn: 'Curd & Lassi',
  },
  {
    id: 'paneer',
    labelHi: 'पनीर, चीज़ व क्रीम',
    labelEn: 'Paneer, Cheese & Cream',
    shortHi: 'पनीर व चीज़',
    shortEn: 'Paneer & Cheese',
  },
  {
    id: 'ghee',
    labelHi: 'घी व मक्खन',
    labelEn: 'Ghee & Butter',
    shortHi: 'घी व मक्खन',
    shortEn: 'Ghee & Butter',
  },
  {
    id: 'sweets',
    labelHi: 'खोया, मिल्क पाउडर व मिठाइयाँ',
    labelEn: 'Khoya, Milk Powder & Sweets',
    shortHi: 'खोया व मिठाई',
    shortEn: 'Khoya & Sweets',
  },
];

export const INITIAL_DAIRY_PRODUCTS: DairyProduct[] = [
  // ===================== 1. MILK (6) =====================
  {
    id: 'akd-001',
    sku: 'AKD-001',
    category: 'milk',
    nameHi: 'फुल क्रीम दूध',
    nameEn: 'Full Cream Milk',
    descHi: 'गाढ़ा 6% फैट ताज़ा दूध, दही, खीर व चाय के लिए उत्तम।',
    descEn: 'Rich 6% fat homogenized milk, ideal for thick tea, curd, and desserts.',
    containerLabel: 'Foil Pouch / Glass Bottle',
    featured: true,
    inStock: true,
    variants: [
      { id: '500ml', labelHi: '500 ml', labelEn: '500 ml', price: 34, mrp: 36 },
      { id: '1l', labelHi: '1 L', labelEn: '1 L', price: 68, mrp: 72 },
      { id: '2l', labelHi: '2 L', labelEn: '2 L', price: 134, mrp: 144 },
    ],
    imagePrompt:
      'Studio product photography of a chilled full cream milk foil pouch beside a clear glass bottle brimming with rich white milk on clean white marble, royal blue and subtle gold studio lighting, shallow depth of field, 8k commercial dairy photo, no text.',
    photoUrl: publicAsset('src/assets/images/product_fresh_milk_1798199680208.jpg'),
    fallbackSvg: DAIRY_SVGS.fullCreamMilk,
  },
  {
    id: 'akd-002',
    sku: 'AKD-002',
    category: 'milk',
    nameHi: 'टोन्ड दूध',
    nameEn: 'Toned Milk',
    descHi: 'संतुलित 3% फैट वाला हल्का और पौष्टिक दैनिक दूध।',
    descEn: 'Balanced 3% fat light pasteurized milk for everyday family nutrition.',
    containerLabel: 'Blue Dairy Pouch',
    featured: false,
    inStock: true,
    variants: [
      { id: '500ml', labelHi: '500 ml', labelEn: '500 ml', price: 28, mrp: 30 },
      { id: '1l', labelHi: '1 L', labelEn: '1 L', price: 56, mrp: 60 },
    ],
    imagePrompt:
      'Studio product photography of a condensation-beaded royal blue dairy toned milk pouch and half-filled clear drinking glass on bright off-white stone surface, crisp clean daylight, commercial quality, no logos or text.',
    photoUrl: publicAsset('src/assets/images/product_toned_milk_1798275494406.jpg'),
    fallbackSvg: DAIRY_SVGS.tonedMilk,
  },
  {
    id: 'akd-003',
    sku: 'AKD-003',
    category: 'milk',
    nameHi: 'डबल टोन्ड दूध',
    nameEn: 'Double Toned Milk',
    descHi: 'कम वसा (1.5% फैट), फिटनेस व स्वास्थ्य के प्रति जागरूक परिवारों के लिए।',
    descEn: 'Low-fat 1.5% double toned milk ideal for fitness diets and light coffee.',
    containerLabel: 'Slim Dairy Pouch',
    featured: false,
    inStock: true,
    variants: [
      { id: '500ml', labelHi: '500 ml', labelEn: '500 ml', price: 25, mrp: 27 },
      { id: '1l', labelHi: '1 L', labelEn: '1 L', price: 50, mrp: 54 },
    ],
    imagePrompt:
      'Studio product photography of a slim chilled double toned milk pouch next to a minimalist tall glass of pure milk on crisp white quartz countertop, soft cool studio side light, airy healthy aesthetic, no text.',
    photoUrl: publicAsset('src/assets/images/product_double_toned_1798275491579.jpg'),
    fallbackSvg: DAIRY_SVGS.doubleTonedMilk,
  },
  {
    id: 'akd-004',
    sku: 'AKD-004',
    category: 'milk',
    nameHi: 'शुद्ध देसी गाय का दूध (A2)',
    nameEn: 'Pure Desi Cow Milk (A2)',
    descHi: 'हल्का, सुपाच्य और बच्चों के लिए सर्वोत्तम A2 देसी गाय का ताज़ा दूध।',
    descEn: 'Naturally sweet, easily digestible A2 desi cow milk packed fresh daily.',
    containerLabel: 'Gold-Cap Glass Bottle',
    featured: true,
    inStock: true,
    variants: [
      { id: '500ml', labelHi: '500 ml', labelEn: '500 ml', price: 36, mrp: 39 },
      { id: '1l', labelHi: '1 L', labelEn: '1 L', price: 70, mrp: 75 },
    ],
    imagePrompt:
      'Studio product photography of a vintage clear glass milk bottle with a brushed gold cap holding creamy pale-yellow A2 cow milk beside a small marigold flower on light stone surface, warm golden morning rim light, 8k editorial shot, no text.',
    photoUrl: publicAsset('src/assets/images/product_cow_milk_1798246006551.jpg'),
    fallbackSvg: DAIRY_SVGS.cowMilk,
  },
  {
    id: 'akd-005',
    sku: 'AKD-005',
    category: 'milk',
    nameHi: 'ताज़ा भैंस का दूध',
    nameEn: 'Fresh Buffalo Milk',
    descHi: 'गाढ़ा मलाईदार प्राकृतिक भैंस का दूध — सुबह-शाम सीधा डेयरी से।',
    descEn: 'Thick, high-cream farm-fresh buffalo milk delivered straight from Agra dairies.',
    containerLabel: 'Stainless Steel Jug',
    featured: true,
    inStock: true,
    variants: [
      { id: '500ml', labelHi: '500 ml', labelEn: '500 ml', price: 37, mrp: 40 },
      { id: '1l', labelHi: '1 L', labelEn: '1 L', price: 72, mrp: 76 },
      { id: '2l', labelHi: '2 L', labelEn: '2 L', price: 142, mrp: 152 },
    ],
    imagePrompt:
      'Studio product photography of a traditional polished stainless steel Indian milk jug (dudhiya dolchi) filled with thick creamy buffalo milk next to a brass tumbler on pale travertine marble, diffused daylight, commercial quality, no text.',
    photoUrl: publicAsset('src/assets/images/product_buffalo_milk_1798246005693.jpg'),
    fallbackSvg: DAIRY_SVGS.buffaloMilk,
  },
  {
    id: 'akd-006',
    sku: 'AKD-006',
    category: 'milk',
    nameHi: 'फ्लेवर्ड मिल्क (केसर-बादाम)',
    nameEn: 'Flavoured Milk (Kesar-Badam)',
    descHi: 'असली केसर, पिस्ता और बादाम से तैयार ठंडा शाही दूध।',
    descEn: 'Chilled saffron-almond flavoured milk enriched with real crushed nuts.',
    containerLabel: 'Chilled Glass Bottle',
    featured: false,
    inStock: true,
    variants: [
      { id: '200ml', labelHi: '200 ml', labelEn: '200 ml', price: 30, mrp: 35 },
      { id: '500ml', labelHi: '500 ml', labelEn: '500 ml', price: 70, mrp: 80 },
    ],
    imagePrompt:
      'Studio product photography of a chilled glass bottle filled with golden saffron almond kesar badam milk topped with crushed pistachios and saffron strands, condensation droplets, neutral bright backdrop, crisp commercial photography, no text.',
    photoUrl: publicAsset('src/assets/images/product_kesar_badam_milk_1798275495623.jpg'),
    fallbackSvg: DAIRY_SVGS.flavouredMilk,
  },

  // ===================== 2. CURD, BUTTERMILK & LASSI (6) =====================
  {
    id: 'akd-007',
    sku: 'AKD-007',
    category: 'curd',
    nameHi: 'ताज़ा दही पाउच',
    nameEn: 'Fresh Curd Pouch',
    descHi: 'रोज़मर्रा की रसोई, रायता व कढ़ी के लिए गाढ़ा स्वच्छ दही।',
    descEn: 'Thick, smooth probiotic set curd pouch ideal for daily meals and raita.',
    containerLabel: 'Foil Pouch & Bowl',
    featured: false,
    inStock: true,
    variants: [
      { id: '400g', labelHi: '400 g', labelEn: '400 g', price: 34, mrp: 38 },
      { id: '1kg', labelHi: '1 kg', labelEn: '1 kg', price: 78, mrp: 85 },
    ],
    imagePrompt:
      'Studio product photography of a clean white-and-blue curd pouch beside a glossy ceramic bowl filled with thick spoonable white Indian dahi on marble, soft morning daylight, ultra sharp food photography, no text.',
    photoUrl: publicAsset('src/assets/images/product_curd_pouch_1798275495855.jpg'),
    fallbackSvg: DAIRY_SVGS.curdPouch,
  },
  {
    id: 'akd-008',
    sku: 'AKD-008',
    category: 'curd',
    nameHi: 'मटका / कप मलाई दही',
    nameEn: 'Matka / Cup Curd',
    descHi: 'मिट्टी के मटके में जमा स्वादिष्ट, सोंधी खुशबू वाला मोटी मलाई दही।',
    descEn: 'Traditional clay-pot set curd with thick malai layer and earthy aroma.',
    containerLabel: 'Terracotta Clay Matka',
    featured: true,
    inStock: true,
    variants: [
      { id: '250g', labelHi: '250 g कप', labelEn: '250 g Cup', price: 35, mrp: 40 },
      { id: '500g', labelHi: '500 g मटका', labelEn: '500 g Matka', price: 65, mrp: 72 },
      { id: '1kg', labelHi: '1 kg मटका', labelEn: '1 kg Matka', price: 118, mrp: 130 },
    ],
    imagePrompt:
      'Studio product photography of a rustic terracotta clay matka pot overflowing with thick creamy white dahi and a delicate top malai skin, wooden spoon resting beside on neutral light linen stone surface, soft diffused lighting, no text.',
    photoUrl: publicAsset('src/assets/images/product_matka_dahi_1798199680671.jpg'),
    fallbackSvg: DAIRY_SVGS.matkaCurd,
  },
  {
    id: 'akd-009',
    sku: 'AKD-009',
    category: 'curd',
    nameHi: 'सादा छाछ (प्लेन मट्ठा)',
    nameEn: 'Plain Chaach (Buttermilk)',
    descHi: 'ताज़ा मथा हुआ हल्का ठंडा मट्ठा — गर्मी व पाचन के लिए अमृत।',
    descEn: 'Freshly churned chilled plain buttermilk — naturally cooling and probiotic.',
    containerLabel: 'Dairy Tumbler / Pouch',
    featured: false,
    inStock: true,
    variants: [
      { id: '500ml', labelHi: '500 ml', labelEn: '500 ml', price: 20, mrp: 22 },
      { id: '1l', labelHi: '1 L', labelEn: '1 L', price: 38, mrp: 42 },
    ],
    imagePrompt:
      'Studio product photography of a tall frosted glass tumbler of fresh frothy white plain buttermilk chaach with tiny water condensation droplets on cool off-white stone surface, crisp natural side lighting, minimalist style, no text.',
    photoUrl: publicAsset('src/assets/images/product_plain_chaach_1798275495014.jpg'),
    fallbackSvg: DAIRY_SVGS.plainChaach,
  },
  {
    id: 'akd-010',
    sku: 'AKD-010',
    category: 'curd',
    nameHi: 'मसाला छाछ',
    nameEn: 'Masala Chaas',
    descHi: 'भुना जीरा, पुदीना और काला नमक मिलाकर तैयार चटपटी मसाला छाछ।',
    descEn: 'Spiced chilled buttermilk infused with roasted cumin, fresh mint, and black salt.',
    containerLabel: 'Garnished Tall Glass',
    featured: false,
    inStock: true,
    variants: [
      { id: '300ml', labelHi: '300 ml', labelEn: '300 ml', price: 18, mrp: 20 },
      { id: '500ml', labelHi: '500 ml', labelEn: '500 ml', price: 28, mrp: 32 },
      { id: '1l', labelHi: '1 L', labelEn: '1 L', price: 52, mrp: 58 },
    ],
    imagePrompt:
      'Studio product photography of a chilled tall glass of frothy Indian masala chaas sprinkled with roasted cumin powder, green mint sprig, and finely chopped coriander on clean travertine stone, bright soft studio light, no text.',
    photoUrl: publicAsset('src/assets/images/product_masala_chaas_1798275495469.jpg'),
    fallbackSvg: DAIRY_SVGS.masalaChaas,
  },
  {
    id: 'akd-011',
    sku: 'AKD-011',
    category: 'curd',
    nameHi: 'मीठी मलाई लस्सी',
    nameEn: 'Sweet Malai Lassi',
    descHi: 'आगरा शैली की गाढ़ी मलाईदार कुल्हड़ लस्सी, पिस्ता व इलायची के साथ।',
    descEn: 'Classic thick Agra-style sweet kulhad lassi crowned with malai foam and pistachio.',
    containerLabel: 'Clay Kulhad',
    featured: true,
    inStock: true,
    variants: [
      { id: '250ml', labelHi: '250 ml कुल्हड़', labelEn: '250 ml Kulhad', price: 40, mrp: 45 },
      { id: '500ml', labelHi: '500 ml पैक', labelEn: '500 ml Pack', price: 75, mrp: 85 },
    ],
    imagePrompt:
      'Studio product photography of a traditional terracotta kulhad cup filled with rich thick creamy sweet lassi, topped with a generous dollop of white malai and crushed green pistachios on neutral stone backdrop, soft daylight, no text.',
    photoUrl: publicAsset('src/assets/images/product_kulhad_lassi_1798246006211.jpg'),
    fallbackSvg: DAIRY_SVGS.sweetLassi,
  },
  {
    id: 'akd-012',
    sku: 'AKD-012',
    category: 'curd',
    nameHi: 'मैंगो / रोज़ लस्सी',
    nameEn: 'Mango / Rose Lassi',
    descHi: 'अल्फांसो आम व गुलाब की पंखुड़ियों से बनी रिफ्रेशिंग गाढ़ी लस्सी।',
    descEn: 'Indulgent chilled mango and rose-petal yogurt lassi blended with real pulp.',
    containerLabel: 'Fluted Glass Tumbler',
    featured: false,
    inStock: true,
    variants: [
      { id: '250ml', labelHi: '250 ml', labelEn: '250 ml', price: 50, mrp: 55 },
      { id: '500ml', labelHi: '500 ml', labelEn: '500 ml', price: 95, mrp: 105 },
    ],
    imagePrompt:
      'Studio product photography of two chilled tall fluted glasses containing golden mango lassi and pink rose lassi garnished with saffron threads and rose petals on bright neutral marble, editorial food photography, no text.',
    photoUrl: publicAsset('src/assets/images/product_mango_lassi_1798233712834.jpg'),
    fallbackSvg: DAIRY_SVGS.mangoRoseLassi,
  },

  // ===================== 3. PANEER, CHEESE & CREAM (7) =====================
  {
    id: 'akd-013',
    sku: 'AKD-013',
    category: 'paneer',
    nameHi: 'ताज़ा मलाई पनीर',
    nameEn: 'Fresh Malai Paneer',
    descHi: 'रुई जैसा नरम और शुद्ध दूध से रोज़ सुबह बनाया गया मलाई पनीर।',
    descEn: 'Ultra-soft, melt-in-mouth malai paneer crafted fresh daily from whole milk.',
    containerLabel: 'White Cubes on Board',
    featured: true,
    inStock: true,
    variants: [
      { id: '200g', labelHi: '200 g', labelEn: '200 g', price: 88, mrp: 95 },
      { id: '500g', labelHi: '500 g', labelEn: '500 g', price: 215, mrp: 230 },
      { id: '1kg', labelHi: '1 kg', labelEn: '1 kg', price: 420, mrp: 450 },
    ],
    imagePrompt:
      'Studio product photography of neat velvety white fresh Indian malai paneer cubes stacked cleanly on a pale marble slab with a single fresh coriander leaf, soft cool side light, 8k minimalist luxury dairy photography, no text.',
    photoUrl: publicAsset('src/assets/images/product_malai_paneer_1798199681574.jpg'),
    fallbackSvg: DAIRY_SVGS.malaiPaneer,
  },
  {
    id: 'akd-014',
    sku: 'AKD-014',
    category: 'paneer',
    nameHi: 'चीज़ क्यूब्स',
    nameEn: 'Processed Cheese Cubes',
    descHi: 'बच्चों के टिफिन, सैंडविच और स्नैक्स के लिए मलाईदार चीज़ क्यूब्स।',
    descEn: 'Creamy individually wrapped cheddar cheese cubes perfect for snacks and tiffins.',
    containerLabel: 'Golden Cube Stack',
    featured: false,
    inStock: true,
    variants: [
      { id: '200g', labelHi: '200 g (8 क्यूब्स)', labelEn: '200 g (8 Cubes)', price: 135, mrp: 145 },
      { id: '500g', labelHi: '500 g पैक', labelEn: '500 g Pack', price: 325, mrp: 350 },
    ],
    imagePrompt:
      'Studio product photography of uniform golden processed cheddar cheese cubes neatly stacked on a bright white marble board with a royal blue ceramic plate accent, clean soft studio light, commercial quality, no text.',
    photoUrl: publicAsset('src/assets/images/product_cheese_selection_1798233713694.jpg'),
    fallbackSvg: DAIRY_SVGS.cheeseCubes,
  },
  {
    id: 'akd-015',
    sku: 'AKD-015',
    category: 'paneer',
    nameHi: 'चीज़ स्लाइस',
    nameEn: 'Cheese Slices',
    descHi: 'बर्गर, सैंडविच व टोस्ट के लिए तुरंत पिघलने वाली रिच चीज़ स्लाइस।',
    descEn: 'Smooth, quick-melting square cheese slices crafted for burgers and sandwiches.',
    containerLabel: 'Stacked Slices Pack',
    featured: false,
    inStock: true,
    variants: [
      { id: '100g', labelHi: '100 g (5 स्लाइस)', labelEn: '100 g (5 Slices)', price: 82, mrp: 90 },
      { id: '200g', labelHi: '200 g (10 स्लाइस)', labelEn: '200 g (10 Slices)', price: 148, mrp: 160 },
      { id: '400g', labelHi: '400 g (20 स्लाइस)', labelEn: '400 g (20 Slices)', price: 285, mrp: 310 },
    ],
    imagePrompt:
      'Studio product photography of golden square cheese slices fanned cleanly on a white ceramic platter with soft edges and crisp lighting on a bright neutral kitchen surface, commercial grocery aesthetic, no text.',
    photoUrl: publicAsset('src/assets/images/product_cheese_slices_1798275661592.jpg'),
    fallbackSvg: DAIRY_SVGS.cheeseSlices,
  },
  {
    id: 'akd-016',
    sku: 'AKD-016',
    category: 'paneer',
    nameHi: 'मोज़रेला चीज़',
    nameEn: 'Mozzarella Pizza Cheese',
    descHi: 'पिज़्ज़ा, पास्ता व गार्लिक ब्रेड के लिए बेहतरीन स्ट्रेच वाला चीज़।',
    descEn: 'Pure diced/shredded mozzarella with rich golden melt and elastic pizza stretch.',
    containerLabel: 'Block & Shredded Mound',
    featured: true,
    inStock: true,
    variants: [
      { id: '200g', labelHi: '200 g', labelEn: '200 g', price: 128, mrp: 140 },
      { id: '500g', labelHi: '500 g', labelEn: '500 g', price: 295, mrp: 325 },
      { id: '1kg', labelHi: '1 kg', labelEn: '1 kg', price: 560, mrp: 610 },
    ],
    imagePrompt:
      'Studio product photography of a fresh white mozzarella cheese block beside finely shredded mozzarella strands on cool white marble slab, crisp soft natural window light, clean commercial food styling, no text.',
    photoUrl: publicAsset('src/assets/images/product_mozzarella_cheese_1798246006499.jpg'),
    fallbackSvg: DAIRY_SVGS.mozzarella,
  },
  {
    id: 'akd-017',
    sku: 'AKD-017',
    category: 'paneer',
    nameHi: 'चीज़ स्प्रेड',
    nameEn: 'Creamy Cheese Spread',
    descHi: 'ब्रेड, पराठा और डिप के लिए मुलायम स्वादिष्ट चीज़ स्प्रेड टब।',
    descEn: 'Velvety spreadable dairy cheese tub ideal for toast, rolls, and party dips.',
    containerLabel: 'Purple-Lid Spread Tub',
    featured: false,
    inStock: true,
    variants: [
      { id: '180g', labelHi: '180 g टब', labelEn: '180 g Tub', price: 112, mrp: 120 },
      { id: '360g', labelHi: '360 g फैमिली टब', labelEn: '360 g Tub', price: 215, mrp: 235 },
    ],
    imagePrompt:
      'Studio product photography of an open white dairy cheese spread tub with creamy pale-gold swirls and a brushed steel butter knife beside toasted sourdough on clean stone, bright modern grocery photography, no text.',
    photoUrl: publicAsset('src/assets/images/product_cheese_spread_1798275661407.jpg'),
    fallbackSvg: DAIRY_SVGS.cheeseSpread,
  },
  {
    id: 'akd-018',
    sku: 'AKD-018',
    category: 'paneer',
    nameHi: 'ताज़ा क्रीम (फ्रेश क्रीम)',
    nameEn: 'Fresh Dairy Cream',
    descHi: 'सब्ज़ी, मखनी ग्रेवी, केक व डेज़र्ट के लिए 25% फैट रिच क्रीम।',
    descEn: 'Rich 25% fat smooth cooking and whipping cream for gravies and desserts.',
    containerLabel: 'Tetra Carton & Bowl',
    featured: false,
    inStock: true,
    variants: [
      { id: '250ml', labelHi: '250 ml', labelEn: '250 ml', price: 72, mrp: 78 },
      { id: '1l', labelHi: '1 L शेफ पैक', labelEn: '1 L Pack', price: 248, mrp: 270 },
    ],
    imagePrompt:
      'Studio product photography of a sleek white-and-royal-blue dairy cream carton pouring silky smooth white fresh cream into a matte ceramic bowl on bright white stone surface, crisp soft studio lighting, no text.',
    photoUrl: publicAsset('src/assets/images/product_fresh_cream_1798275661932.jpg'),
    fallbackSvg: DAIRY_SVGS.freshCream,
  },
  {
    id: 'akd-019',
    sku: 'AKD-019',
    category: 'paneer',
    nameHi: 'ताज़ी मलाई',
    nameEn: 'Fresh Home-Style Malai',
    descHi: 'सुबह उबले दूध की मोटी शुद्ध मलाई — पराठा, चाय और घी के लिए।',
    descEn: 'Thick, velvety traditional milk cream layer freshly skimmed every morning.',
    containerLabel: 'Steel Bowl',
    featured: false,
    inStock: true,
    variants: [
      { id: '250g', labelHi: '250 g', labelEn: '250 g', price: 95, mrp: 105 },
      { id: '500g', labelHi: '500 g', labelEn: '500 g', price: 185, mrp: 205 },
    ],
    imagePrompt:
      'Studio product photography of a gleaming stainless steel katori bowl piled high with thick layered ivory-white fresh Indian malai cream on bright pale stone background, soft morning window light, authentic dairy styling, no text.',
    photoUrl: publicAsset('src/assets/images/product_fresh_malai_1798275662466.jpg'),
    fallbackSvg: DAIRY_SVGS.freshMalai,
  },

  // ===================== 4. GHEE & BUTTER (4) =====================
  {
    id: 'akd-020',
    sku: 'AKD-020',
    category: 'ghee',
    nameHi: 'शुद्ध देसी घी',
    nameEn: 'Pure Desi Ghee',
    descHi: 'दानेदार, खुशबूदार और पारंपरिक तरीके से बना 100% शुद्ध देसी घी।',
    descEn: 'Aromatic granular golden desi ghee slow-clarified in the classic Agra tradition.',
    containerLabel: 'Golden Glass Jar',
    featured: true,
    inStock: true,
    variants: [
      { id: '250ml', labelHi: '250 ml', labelEn: '250 ml', price: 195, mrp: 215 },
      { id: '500ml', labelHi: '500 ml', labelEn: '500 ml', price: 380, mrp: 410 },
      { id: '1l', labelHi: '1 L जार', labelEn: '1 L Jar', price: 740, mrp: 790 },
    ],
    imagePrompt:
      'Studio product photography of a crystal-clear glass jar filled with luminous golden granular Indian desi ghee with a brass lid and small brass ladle dipping in on clean white marble, warm golden side light, luxury 8k quality, no text.',
    photoUrl: publicAsset('src/assets/images/product_desi_ghee_1798199683673.jpg'),
    fallbackSvg: DAIRY_SVGS.desiGhee,
  },
  {
    id: 'akd-021',
    sku: 'AKD-021',
    category: 'ghee',
    nameHi: 'शुद्ध गाय का घी (बिलोना)',
    nameEn: 'Pure Cow Ghee (Bilona)',
    descHi: 'पूजा, बच्चों और आयुर्वेदिक उपयोग हेतु सर्वोत्तम बिलोना गाय का घी।',
    descEn: 'Hand-churned bilona cow ghee with rich golden hue, aroma, and purity.',
    containerLabel: 'Amber Glass Jar',
    featured: true,
    inStock: true,
    variants: [
      { id: '250ml', labelHi: '250 ml', labelEn: '250 ml', price: 215, mrp: 235 },
      { id: '500ml', labelHi: '500 ml', labelEn: '500 ml', price: 420, mrp: 455 },
      { id: '1l', labelHi: '1 L जार', labelEn: '1 L Jar', price: 820, mrp: 880 },
    ],
    imagePrompt:
      'Studio product photography of a luxury tall amber-gold glass jar of pure cow bilona ghee with wooden honey-style dipper and saffron threads on pale travertine marble, radiant soft daylight, editorial food photography, no text.',
    photoUrl: publicAsset('src/assets/images/product_cow_ghee_1798246006777.jpg'),
    fallbackSvg: DAIRY_SVGS.cowGhee,
  },
  {
    id: 'akd-022',
    sku: 'AKD-022',
    category: 'ghee',
    nameHi: 'सॉल्टेड बटर',
    nameEn: 'Salted Table Butter',
    descHi: 'टोस्ट, पाव भाजी व पराठे के लिए क्लासिक सुनहरा नमकीन मक्खन।',
    descEn: 'Smooth, rich golden salted butter block ideal for toast, paratha, and pav bhaji.',
    containerLabel: 'Foil Butter Block',
    featured: false,
    inStock: true,
    variants: [
      { id: '100g', labelHi: '100 g', labelEn: '100 g', price: 58, mrp: 62 },
      { id: '500g', labelHi: '500 g ब्लॉक', labelEn: '500 g Block', price: 278, mrp: 295 },
    ],
    imagePrompt:
      'Studio product photography of a smooth golden rectangular salted butter block with parchment foil partially peeled on a white porcelain dish beside a steel knife and delicate butter curl, clean marble surface, bright studio light, no text.',
    photoUrl: publicAsset('src/assets/images/product_butter_block_1798233713804.jpg'),
    fallbackSvg: DAIRY_SVGS.saltedButter,
  },
  {
    id: 'akd-023',
    sku: 'AKD-023',
    category: 'ghee',
    nameHi: 'सफेद बिना नमक मक्खन',
    nameEn: 'White Unsalted Butter',
    descHi: 'ताज़ी मलाई से बिलोकर निकाला गया हल्का-फुल्का शुद्ध सफेद मक्खन।',
    descEn: 'Hand-churned pure white unsalted makkhan — zero preservatives, zero salt.',
    containerLabel: 'Ceramic Butter Bowl',
    featured: false,
    inStock: true,
    variants: [
      { id: '250g', labelHi: '250 g', labelEn: '250 g', price: 145, mrp: 160 },
      { id: '500g', labelHi: '500 g', labelEn: '500 g', price: 280, mrp: 310 },
      { id: '1kg', labelHi: '1 kg', labelEn: '1 kg', price: 545, mrp: 590 },
    ],
    imagePrompt:
      'Studio product photography of fluffy freshly churned white unsalted Indian makkhan butter mounded neatly inside a deep royal-blue ceramic bowl rimmed in thin gold on clean bright marble, crisp soft natural daylight, no text.',
    photoUrl: publicAsset('src/assets/images/product_white_butter_1798275659714.jpg'),
    fallbackSvg: DAIRY_SVGS.whiteButter,
  },

  // ===================== 5. KHOYA, MILK POWDER & SWEETS (7) =====================
  {
    id: 'akd-024',
    sku: 'AKD-024',
    category: 'sweets',
    nameHi: 'ताज़ा खोया / मावा',
    nameEn: 'Fresh Khoya (Mawa)',
    descHi: 'बर्फी, गुजिया, हलवा व पेड़े के लिए धीमी आँच पर भुना शुद्ध मावा।',
    descEn: 'Slow-reduced granular whole-milk khoya ideal for barfi, halwa, and festive sweets.',
    containerLabel: 'Brass Thaal Mound',
    featured: true,
    inStock: true,
    variants: [
      { id: '250g', labelHi: '250 g', labelEn: '250 g', price: 115, mrp: 125 },
      { id: '500g', labelHi: '500 g', labelEn: '500 g', price: 225, mrp: 245 },
      { id: '1kg', labelHi: '1 kg', labelEn: '1 kg', price: 440, mrp: 480 },
    ],
    imagePrompt:
      'Studio product photography of fresh grainy pale-cream Indian khoya mawa mounded on a gleaming round brass thaal platter garnished with green cardamom pods, clean soft off-white stone surface, gentle daylight, 8k commercial photo, no text.',
    photoUrl: publicAsset('src/assets/images/product_khoya_thaal_1798233715278.jpg'),
    fallbackSvg: DAIRY_SVGS.khoyaMawa,
  },
  {
    id: 'akd-025',
    sku: 'AKD-025',
    category: 'sweets',
    nameHi: 'मिल्क पाउडर',
    nameEn: 'Dairy Milk Powder',
    descHi: 'चाय, कॉफी और मिठाई के लिए तुरंत घुलने वाला पौष्टिक मिल्क पाउडर।',
    descEn: 'Instant-dissolving spray-dried whole milk powder for travel, tea, and baking.',
    containerLabel: 'Sealed Foil Pouch',
    featured: false,
    inStock: true,
    variants: [
      { id: '200g', labelHi: '200 g', labelEn: '200 g', price: 110, mrp: 120 },
      { id: '500g', labelHi: '500 g', labelEn: '500 g', price: 255, mrp: 275 },
      { id: '1kg', labelHi: '1 kg', labelEn: '1 kg', price: 485, mrp: 525 },
    ],
    imagePrompt:
      'Studio product photography of a sleek matte white-and-purple dairy milk powder foil pouch beside a polished steel scoop filled with fine ivory milk powder on clean neutral stone, bright diffused lighting, sharp detail, no text.',
    photoUrl: publicAsset('src/assets/images/product_milk_powder_1798275663873.jpg'),
    fallbackSvg: DAIRY_SVGS.milkPowder,
  },
  {
    id: 'akd-026',
    sku: 'AKD-026',
    category: 'sweets',
    nameHi: 'कंडेंस्ड मिल्क',
    nameEn: 'Sweetened Condensed Milk',
    descHi: 'खीर, केक, आइसक्रीम व शेक बनाने के लिए गाढ़ा मीठा दूध।',
    descEn: 'Rich, silky sweetened condensed milk tin perfect for kheer, cakes, and mithai.',
    containerLabel: 'Tin Can & Drizzle',
    featured: false,
    inStock: true,
    variants: [
      { id: '200g', labelHi: '200 g टिन', labelEn: '200 g Tin', price: 78, mrp: 85 },
      { id: '400g', labelHi: '400 g टिन', labelEn: '400 g Tin', price: 142, mrp: 152 },
    ],
    imagePrompt:
      'Studio product photography of an open brushed tin can of rich golden-ivory sweetened condensed milk with a thick glossy ribbon dripping from a metal spoon onto a white ceramic saucer, neutral bright studio backdrop, no text.',
    photoUrl: publicAsset('src/assets/images/product_condensed_milk_1798275985306.jpg'),
    fallbackSvg: DAIRY_SVGS.condensedMilk,
  },
  {
    id: 'akd-027',
    sku: 'AKD-027',
    category: 'sweets',
    nameHi: 'केसर-इलायची श्रीखंड',
    nameEn: 'Kesar-Elaichi Shrikhand',
    descHi: 'ताज़े हंग कर्ड, असली केसर और इलायची से बना मखमली श्रीखंड।',
    descEn: 'Velvety strained-yogurt dessert infused with saffron, cardamom, and nuts.',
    containerLabel: 'Ceramic Serving Bowl',
    featured: true,
    inStock: true,
    variants: [
      { id: '250g', labelHi: '250 g', labelEn: '250 g', price: 95, mrp: 105 },
      { id: '500g', labelHi: '500 g', labelEn: '500 g', price: 180, mrp: 200 },
    ],
    imagePrompt:
      'Studio product photography of creamy saffron-yellow kesar elaichi shrikhand in an artisanal matte white ceramic bowl topped with saffron strands, slivered almonds, and crushed pistachios, brass spoon beside, soft daylight, no text.',
    photoUrl: publicAsset('src/assets/images/product_shrikhand_bowl_1798233714776.jpg'),
    fallbackSvg: DAIRY_SVGS.shrikhand,
  },
  {
    id: 'akd-028',
    sku: 'AKD-028',
    category: 'sweets',
    nameHi: 'रसगुल्ला / गुलाब जामुन टिन',
    nameEn: 'Canned Rasgulla / Gulab Jamun',
    descHi: 'शादी-पार्टी और त्योहारों के लिए शुद्ध चाशनी में डूबे नरम रसगुल्ला/जामुन।',
    descEn: 'Festive sealed tins of spongy chhena rasgulla and rich khoya gulab jamun.',
    containerLabel: 'Sealed Syrup Tin',
    featured: false,
    inStock: true,
    variants: [
      { id: '500g', labelHi: '500 g टिन', labelEn: '500 g Tin', price: 145, mrp: 165 },
      { id: '1kg', labelHi: '1 kg टिन', labelEn: '1 kg Tin', price: 270, mrp: 300 },
    ],
    imagePrompt:
      'Studio product photography of a classic sealed metal syrup sweet tin beside a glossy white serving bowl holding soft white spongy rasgulla and dark golden gulab jamun glistening in light syrup, neutral marble backdrop, soft daylight, no text.',
    photoUrl: publicAsset('src/assets/images/product_rasgulla_jamun_1798246006898.jpg'),
    fallbackSvg: DAIRY_SVGS.rasgullaTin,
  },
  {
    id: 'akd-029',
    sku: 'AKD-029',
    category: 'sweets',
    nameHi: 'पेड़ा / मिल्क केक / कलाकंद',
    nameEn: 'Peda / Milk Cake / Kalakand',
    descHi: 'आगरा-ब्रज की प्रसिद्ध शुद्ध खोये की पारंपरिक मिठाइयाँ।',
    descEn: 'Heritage Braj sweets crafted daily from pure reduced milk, saffron, and nuts.',
    containerLabel: 'Golden Festive Platter',
    featured: true,
    inStock: true,
    variants: [
      { id: '250g', labelHi: '250 g डिब्बा', labelEn: '250 g Box', price: 140, mrp: 155 },
      { id: '500g', labelHi: '500 g डिब्बा', labelEn: '500 g Box', price: 270, mrp: 295 },
      { id: '1kg', labelHi: '1 kg डिब्बा', labelEn: '1 kg Box', price: 520, mrp: 560 },
    ],
    imagePrompt:
      'Studio product photography of golden saffron kesar peda and caramelized milk cake slices neatly arranged on a polished antique brass platter garnished with pistachio flakes and saffron strands, soft editorial light, 8k quality, no text.',
    photoUrl: publicAsset('src/assets/images/product_kesar_peda_1798199681021.jpg'),
    fallbackSvg: DAIRY_SVGS.pedaPlatter,
  },
  {
    id: 'akd-030',
    sku: 'AKD-030',
    category: 'sweets',
    nameHi: 'आइसक्रीम टब (मलाई कुल्फी)',
    nameEn: 'Ice Cream Tub (Malai Kulfi)',
    descHi: 'केसर-पिस्ता और गाढ़ी मलाई से बना क्रीमी फैमिली पैक आइसक्रीम टब।',
    descEn: 'Ultra-creamy real-milk malai kulfi family tub studded with pistachio and saffron.',
    containerLabel: 'Family Swirl Tub',
    featured: true,
    inStock: true,
    variants: [
      { id: '500ml', labelHi: '500 ml टब', labelEn: '500 ml Tub', price: 165, mrp: 185 },
      { id: '1l', labelHi: '1 L फैमिली टब', labelEn: '1 L Tub', price: 295, mrp: 330 },
    ],
    imagePrompt:
      'Studio product photography of an open matte stoneware family tub of creamy malai kulfi ice cream with rich swirls, saffron specks, and green pistachio slivers beside a polished steel scoop on cool white marble, soft studio light, no text.',
    photoUrl: publicAsset('src/assets/images/product_ice_cream_tub_1798233712972.jpg'),
    fallbackSvg: DAIRY_SVGS.iceCreamTub,
  },
];

export function createInitialDairyState(): DairyHubState {
  return {
    version: '6.0.0',
    products: INITIAL_DAIRY_PRODUCTS.map((p) => ({
      ...p,
      variants: p.variants.map((v) => ({ ...v })),
    })),
    lastUpdated: new Date().toISOString(),
  };
}
