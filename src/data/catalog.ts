/**
 * Katalog Dapur Sanggar: usaha fiktif untuk demo, kafe dan dapur rumahan di Yogyakarta.
 * Harga bahan dan menu dibuat mirip harga pasar Yogyakarta akhir 2026.
 */
export const BUSINESS = {
  name: "Dapur Sanggar",
  city: "Yogyakarta",
  owner: "Mas Hendra",
  kitchen: "Mbak Wulan",
  closeMinute: 21 * 60,
  orderMinute: 21 * 60,
};

export type SupplierId = "darto" | "sri" | "ning" | "merapi" | "kaliurang" | "makmur";

export type Supplier = {
  id: SupplierId;
  name: string;
  what: { id: string; en: string };
  /** Hari pengiriman (0 = Minggu). Kosong berarti setiap hari. */
  deliveryDays: number[];
};

export const SUPPLIERS: Supplier[] = [
  { id: "darto", name: "Pak Darto", what: { id: "Ayam & telur", en: "Chicken & eggs" }, deliveryDays: [] },
  { id: "sri", name: "Bu Sri", what: { id: "Sayur & buah, Pasar Beringharjo", en: "Vegetables & fruit, Beringharjo market" }, deliveryDays: [] },
  { id: "ning", name: "Bu Ning", what: { id: "Tahu & tempe", en: "Tofu & tempeh" }, deliveryDays: [] },
  { id: "merapi", name: "Roti Merapi", what: { id: "Roti tawar", en: "Sliced bread" }, deliveryDays: [] },
  { id: "kaliurang", name: "Susu Kaliurang", what: { id: "Susu segar", en: "Fresh milk" }, deliveryDays: [] },
  { id: "makmur", name: "Toko Makmur", what: { id: "Bahan kering, kirim tiap Senin & Kamis", en: "Dry goods, delivered Mon & Thu" }, deliveryDays: [1, 4] },
];

export type IngredientId =
  | "ayam" | "telur" | "susu" | "roti" | "mie" | "kangkung" | "kol" | "tauge" | "tahu" | "tempe"
  | "pisang" | "alpukat" | "cabai" | "tomat" | "beras" | "kopi" | "gulaAren" | "minyak" | "kacang" | "tepung";

export type Ingredient = {
  id: IngredientId;
  name: { id: string; en: string };
  unit: { id: string; en: string };
  /** Harga per satuan, Rupiah. */
  price: number;
  /** Kelipatan pembelian ke supplier. */
  pack: number;
  /** Umur simpan dalam hari sejak barang datang (sudah termasuk kulkas). */
  shelfLife: number;
  supplier: SupplierId;
  emoji: string;
};

export const INGREDIENTS: Ingredient[] = [
  { id: "ayam", name: { id: "Ayam fillet paha", en: "Chicken thigh fillet" }, unit: { id: "kg", en: "kg" }, price: 52_000, pack: 0.5, shelfLife: 2, supplier: "darto", emoji: "🍗" },
  { id: "telur", name: { id: "Telur ayam", en: "Eggs" }, unit: { id: "butir", en: "pcs" }, price: 2_300, pack: 10, shelfLife: 14, supplier: "darto", emoji: "🥚" },
  { id: "susu", name: { id: "Susu segar", en: "Fresh milk" }, unit: { id: "liter", en: "litre" }, price: 22_000, pack: 1, shelfLife: 4, supplier: "kaliurang", emoji: "🥛" },
  { id: "roti", name: { id: "Roti tawar", en: "Sliced bread" }, unit: { id: "bungkus", en: "loaf" }, price: 18_000, pack: 1, shelfLife: 3, supplier: "merapi", emoji: "🍞" },
  { id: "mie", name: { id: "Mie basah", en: "Fresh noodles" }, unit: { id: "kg", en: "kg" }, price: 18_000, pack: 0.5, shelfLife: 2, supplier: "sri", emoji: "🍜" },
  { id: "kangkung", name: { id: "Kangkung", en: "Water spinach" }, unit: { id: "ikat", en: "bunch" }, price: 4_000, pack: 1, shelfLife: 2, supplier: "sri", emoji: "🥬" },
  { id: "kol", name: { id: "Kol", en: "Cabbage" }, unit: { id: "kg", en: "kg" }, price: 10_000, pack: 0.5, shelfLife: 5, supplier: "sri", emoji: "🥗" },
  { id: "tauge", name: { id: "Tauge", en: "Bean sprouts" }, unit: { id: "kg", en: "kg" }, price: 12_000, pack: 0.25, shelfLife: 2, supplier: "sri", emoji: "🌱" },
  { id: "tahu", name: { id: "Tahu", en: "Tofu" }, unit: { id: "potong", en: "pcs" }, price: 1_500, pack: 10, shelfLife: 2, supplier: "ning", emoji: "🧈" },
  { id: "tempe", name: { id: "Tempe", en: "Tempeh" }, unit: { id: "papan", en: "slab" }, price: 6_000, pack: 1, shelfLife: 3, supplier: "ning", emoji: "🟫" },
  { id: "pisang", name: { id: "Pisang kepok", en: "Plantain" }, unit: { id: "kg", en: "kg" }, price: 16_000, pack: 1, shelfLife: 4, supplier: "sri", emoji: "🍌" },
  { id: "alpukat", name: { id: "Alpukat mentega", en: "Avocado" }, unit: { id: "kg", en: "kg" }, price: 30_000, pack: 0.5, shelfLife: 3, supplier: "sri", emoji: "🥑" },
  { id: "cabai", name: { id: "Cabai rawit", en: "Bird's eye chilli" }, unit: { id: "kg", en: "kg" }, price: 60_000, pack: 0.25, shelfLife: 6, supplier: "sri", emoji: "🌶️" },
  { id: "tomat", name: { id: "Tomat", en: "Tomatoes" }, unit: { id: "kg", en: "kg" }, price: 14_000, pack: 0.5, shelfLife: 5, supplier: "sri", emoji: "🍅" },
  { id: "beras", name: { id: "Beras", en: "Rice" }, unit: { id: "kg", en: "kg" }, price: 14_500, pack: 5, shelfLife: 120, supplier: "makmur", emoji: "🍚" },
  { id: "kopi", name: { id: "Biji kopi", en: "Coffee beans" }, unit: { id: "kg", en: "kg" }, price: 180_000, pack: 0.5, shelfLife: 45, supplier: "makmur", emoji: "☕" },
  { id: "gulaAren", name: { id: "Gula aren cair", en: "Palm sugar syrup" }, unit: { id: "liter", en: "litre" }, price: 38_000, pack: 1, shelfLife: 60, supplier: "makmur", emoji: "🍯" },
  { id: "minyak", name: { id: "Minyak goreng", en: "Cooking oil" }, unit: { id: "liter", en: "litre" }, price: 18_000, pack: 2, shelfLife: 180, supplier: "makmur", emoji: "🫗" },
  { id: "kacang", name: { id: "Bumbu kacang", en: "Peanut sauce" }, unit: { id: "kg", en: "kg" }, price: 42_000, pack: 0.5, shelfLife: 14, supplier: "makmur", emoji: "🥜" },
  { id: "tepung", name: { id: "Tepung terigu", en: "Wheat flour" }, unit: { id: "kg", en: "kg" }, price: 12_000, pack: 1, shelfLife: 120, supplier: "makmur", emoji: "🌾" },
];

export const INGREDIENT = Object.fromEntries(INGREDIENTS.map((item) => [item.id, item])) as Record<IngredientId, Ingredient>;

export type MenuCategory = "makanan" | "camilan" | "minuman";

export type MenuItem = {
  id: string;
  name: string;
  en: string;
  category: MenuCategory;
  price: number;
  /** Rata-rata porsi per hari pada hari biasa. */
  base: number;
  /** Pengaruh hujan sore: +0,3 berarti 30% lebih laris saat hujan. */
  rain: number;
  /** Pengaruh libur sekolah dan tanggal merah (kota wisata). */
  holiday: number;
  recipe: Partial<Record<IngredientId, number>>;
  emoji: string;
};

export const MENU: MenuItem[] = [
  { id: "nasgor", name: "Nasi Goreng Kampung", en: "Village fried rice", category: "makanan", price: 28_000, base: 30, rain: 0.05, holiday: 0.32, emoji: "🍳",
    recipe: { beras: 0.12, telur: 1, ayam: 0.04, kol: 0.03, cabai: 0.008, minyak: 0.02, tomat: 0.02 } },
  { id: "geprek", name: "Ayam Geprek Sambal Bawang", en: "Smashed fried chicken", category: "makanan", price: 30_000, base: 34, rain: 0, holiday: 0.36, emoji: "🍗",
    recipe: { ayam: 0.15, beras: 0.12, cabai: 0.015, tepung: 0.04, minyak: 0.05, kol: 0.02 } },
  { id: "godhog", name: "Mie Godhog Jawa", en: "Javanese noodle soup", category: "makanan", price: 27_000, base: 18, rain: 0.38, holiday: 0.3, emoji: "🍜",
    recipe: { mie: 0.15, telur: 1, ayam: 0.04, kol: 0.04, tomat: 0.02 } },
  { id: "soto", name: "Soto Ayam Kampung", en: "Chicken soto", category: "makanan", price: 25_000, base: 22, rain: 0.32, holiday: 0.28, emoji: "🥣",
    recipe: { ayam: 0.08, beras: 0.12, tauge: 0.04, kol: 0.02, tomat: 0.01 } },
  { id: "gado", name: "Gado-gado", en: "Gado-gado salad", category: "makanan", price: 24_000, base: 14, rain: -0.12, holiday: 0.22, emoji: "🥗",
    recipe: { kangkung: 0.3, kol: 0.05, tauge: 0.05, tahu: 1, tempe: 0.25, telur: 0.5, kacang: 0.06 } },
  { id: "penyet", name: "Tahu Tempe Penyet", en: "Smashed tofu & tempeh", category: "makanan", price: 22_000, base: 16, rain: 0.04, holiday: 0.25, emoji: "🌶️",
    recipe: { tahu: 2, tempe: 0.25, beras: 0.12, cabai: 0.012, minyak: 0.04, kangkung: 0.25 } },
  { id: "kangkung", name: "Cah Kangkung", en: "Stir-fried water spinach", category: "makanan", price: 18_000, base: 12, rain: 0, holiday: 0.2, emoji: "🥬",
    recipe: { kangkung: 1, cabai: 0.005, minyak: 0.01, tomat: 0.02 } },
  { id: "pisgor", name: "Pisang Goreng Keju", en: "Banana fritters with cheese", category: "camilan", price: 18_000, base: 26, rain: 0.3, holiday: 0.34, emoji: "🍌",
    recipe: { pisang: 0.18, tepung: 0.05, minyak: 0.05 } },
  { id: "robak", name: "Roti Bakar Cokelat Keju", en: "Grilled chocolate toast", category: "camilan", price: 20_000, base: 20, rain: 0.16, holiday: 0.3, emoji: "🍞",
    recipe: { roti: 0.25, susu: 0.02 } },
  { id: "banana", name: "Banana Bread Gula Aren", en: "Palm sugar banana bread", category: "camilan", price: 22_000, base: 10, rain: 0.08, holiday: 0.4, emoji: "🧁",
    recipe: { pisang: 0.12, telur: 0.5, tepung: 0.05, gulaAren: 0.02 } },
  { id: "eskopi", name: "Es Kopi Susu Gula Aren", en: "Iced palm sugar latte", category: "minuman", price: 22_000, base: 70, rain: -0.24, holiday: 0.38, emoji: "🧋",
    recipe: { kopi: 0.018, susu: 0.15, gulaAren: 0.025 } },
  { id: "latte", name: "Kopi Susu Panas", en: "Hot latte", category: "minuman", price: 20_000, base: 22, rain: 0.34, holiday: 0.26, emoji: "☕",
    recipe: { kopi: 0.018, susu: 0.18 } },
  { id: "alpukat", name: "Jus Alpukat", en: "Avocado juice", category: "minuman", price: 22_000, base: 16, rain: -0.3, holiday: 0.34, emoji: "🥑",
    recipe: { alpukat: 0.2, susu: 0.05, gulaAren: 0.02 } },
];

/** Pola mingguan kafe di kota wisata: Minggu sampai Sabtu. */
export const WEEK_SHAPE = [1.24, 0.84, 0.82, 0.88, 0.94, 1.12, 1.36];

export function supplierOf(id: SupplierId): Supplier {
  return SUPPLIERS.find((supplier) => supplier.id === id)!;
}

/** Biaya bahan per porsi (HPP bahan baku). */
export function costPerServing(item: MenuItem): number {
  let cost = 0;
  for (const [id, qty] of Object.entries(item.recipe)) cost += INGREDIENT[id as IngredientId].price * (qty ?? 0);
  return cost;
}
