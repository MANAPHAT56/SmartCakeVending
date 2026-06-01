import strawberry from "@/assets/cake-strawberry.jpg";
import chocolate from "@/assets/cake-chocolate.jpg";
import matcha from "@/assets/cake-matcha.jpg";
import mango from "@/assets/cake-mango.jpg";
import blueberry from "@/assets/cake-blueberry.jpg";
import tiramisu from "@/assets/cake-tiramisu.jpg";
import cupcake from "@/assets/cake-cupcake.jpg";
import macaron from "@/assets/cake-macaron.jpg";

export type Cake = {
  id: string;
  name: string;
  tagline: string;
  price: number;
  image: string;
  category: "Signature" | "Classic" | "Seasonal" | "Mini";
  available: number;
  bestseller?: boolean;
  promo?: string;
  ingredients: string[];
  nutrition: { calories: number; protein: number; sugar: number; fat: number };
  storage: string;
  description: string;
};

export const cakes: Cake[] = [
  {
    id: "strawberry-shortcake",
    name: "Strawberry Cloud",
    tagline: "Fluffy sponge, fresh berries",
    price: 129,
    image: strawberry,
    category: "Signature",
    available: 12,
    bestseller: true,
    promo: "Bestseller",
    ingredients: ["Hokkaido cream", "Fresh strawberries", "Vanilla sponge", "Cane sugar"],
    nutrition: { calories: 320, protein: 5, sugar: 28, fat: 14 },
    storage: "Keep refrigerated at 2–4°C. Best within 24 hours.",
    description: "Our pillow-soft chiffon sponge stacked with Hokkaido cream and ruby-ripe strawberries. The original Cake Bin classic.",
  },
  {
    id: "chocolate-drip",
    name: "Choco Drip",
    tagline: "Triple chocolate indulgence",
    price: 149,
    image: chocolate,
    category: "Signature",
    available: 8,
    bestseller: true,
    ingredients: ["Belgian dark chocolate", "Cocoa sponge", "Salted ganache", "Gold flakes"],
    nutrition: { calories: 410, protein: 6, sugar: 34, fat: 22 },
    storage: "Keep cool, away from direct sunlight. Best within 48 hours.",
    description: "A glossy ganache drip over four layers of devil's-food sponge — for grown-up dessert moments.",
  },
  {
    id: "matcha-azuki",
    name: "Matcha Azuki",
    tagline: "Uji matcha + sweet red bean",
    price: 139,
    image: matcha,
    category: "Classic",
    available: 6,
    ingredients: ["Uji matcha", "Whipped cream", "Azuki bean", "Wheat sponge"],
    nutrition: { calories: 290, protein: 4, sugar: 22, fat: 12 },
    storage: "Keep refrigerated at 2–4°C. Best within 24 hours.",
    description: "Earthy Uji matcha sponge layered with house whipped cream and gently sweetened azuki beans.",
  },
  {
    id: "mango-mousse",
    name: "Mango Sunrise",
    tagline: "Tropical mousse + fresh mango",
    price: 159,
    image: mango,
    category: "Seasonal",
    available: 4,
    promo: "Seasonal",
    ingredients: ["Alphonso mango", "White chocolate mousse", "Almond crust", "Passion glaze"],
    nutrition: { calories: 340, protein: 4, sugar: 30, fat: 16 },
    storage: "Keep refrigerated. Enjoy within 24 hours of opening.",
    description: "A silky mango mousse poured over almond crust, finished with cubes of ripe Alphonso mango.",
  },
  {
    id: "blueberry-cheese",
    name: "Blueberry Hill",
    tagline: "Creamy cheesecake, jammy berries",
    price: 145,
    image: blueberry,
    category: "Classic",
    available: 10,
    ingredients: ["Cream cheese", "Wild blueberries", "Graham crust", "Lemon zest"],
    nutrition: { calories: 380, protein: 7, sugar: 26, fat: 20 },
    storage: "Keep refrigerated at 2–4°C. Best within 3 days.",
    description: "Velvety cream cheese set on a buttery graham base, crowned with bursting wild blueberries.",
  },
  {
    id: "tiramisu",
    name: "Tira-Misu",
    tagline: "Espresso-soaked, mascarpone clouds",
    price: 155,
    image: tiramisu,
    category: "Classic",
    available: 5,
    ingredients: ["Mascarpone", "Espresso", "Savoiardi", "Cocoa powder"],
    nutrition: { calories: 360, protein: 6, sugar: 24, fat: 19 },
    storage: "Keep refrigerated. Enjoy within 48 hours.",
    description: "Italian comfort in a slice — espresso-dipped ladyfingers under pillowy mascarpone and bitter cocoa.",
  },
  {
    id: "cupcake-sprinkle",
    name: "Sprinkle Pop",
    tagline: "Birthday vibes, every day",
    price: 65,
    image: cupcake,
    category: "Mini",
    available: 24,
    bestseller: true,
    ingredients: ["Vanilla bean", "Pink buttercream", "Rainbow sprinkles"],
    nutrition: { calories: 210, protein: 2, sugar: 18, fat: 9 },
    storage: "Best enjoyed fresh. Keep at room temperature up to 24 hours.",
    description: "A pillowy vanilla bean cupcake swirled with our signature pink buttercream and a confetti of sprinkles.",
  },
  {
    id: "rose-macaron",
    name: "Rose Macaron Box",
    tagline: "Six pieces of pink heaven",
    price: 189,
    image: macaron,
    category: "Mini",
    available: 7,
    promo: "Gift Box",
    ingredients: ["Almond meal", "Rose buttercream", "Raspberry jam"],
    nutrition: { calories: 95, protein: 2, sugar: 11, fat: 4 },
    storage: "Best within 5 days. Keep in cool, dry place.",
    description: "Crisp-shelled, chewy-centered macarons hugging a rose buttercream and a kiss of raspberry jam.",
  },
];

export const getCake = (id: string) => cakes.find((c) => c.id === id);
