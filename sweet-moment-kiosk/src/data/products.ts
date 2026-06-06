export type Product = {
  id: number;
  slotNumber?: number;
  name: string;
  price: number;
  imageUrl: string;
  description: string;
  ingredients: string;
  storage: string;
  available: boolean;
  freshness: string;
  tag?: string;
  stockQuantity?: number;
};

const img = (q: string) =>
  `https://images.unsplash.com/${q}?auto=format&fit=crop&w=800&q=80`;

export const products: Product[] = [
  { id: 1,  name: "Strawberry Shortcake",   price: 129, imageUrl: img("photo-1565958011703-44f9829ba187"), description: "Fluffy vanilla sponge layered with fresh strawberries and whipped cream.", ingredients: "Sponge, fresh strawberries, whipped cream, sugar, eggs", storage: "Keep refrigerated 2–8°C", available: true,  freshness: "Made today", tag: "Bestseller" },
  { id: 2,  name: "Chocolate Lava Cake",    price: 149, imageUrl: img("photo-1606313564200-e75d5e30476c"), description: "Warm chocolate cake with a molten Belgian chocolate center.", ingredients: "Dark chocolate, butter, eggs, flour, sugar", storage: "Best within 24 hours", available: true,  freshness: "Made today", tag: "Hot" },
  { id: 3,  name: "Blueberry Cheesecake",   price: 159, imageUrl: img("photo-1533134242443-d4fd215305ad"), description: "Creamy New York cheesecake topped with wild blueberry compote.", ingredients: "Cream cheese, blueberries, biscuit base, sugar, eggs", storage: "Keep refrigerated 2–8°C", available: true,  freshness: "Made today" },
  { id: 4,  name: "Red Velvet Cake",        price: 139, imageUrl: img("photo-1586788680434-30d324b2d46f"), description: "Silky red velvet sponge with cream cheese frosting.", ingredients: "Cocoa, buttermilk, cream cheese, butter, sugar", storage: "Keep refrigerated 2–8°C", available: true,  freshness: "Made today" },
  { id: 5,  name: "Coconut Cake",           price: 119, imageUrl: img("photo-1571115177098-24ec42ed204d"), description: "Light coconut chiffon with toasted coconut flakes.", ingredients: "Coconut milk, eggs, flour, sugar, coconut flakes", storage: "Keep refrigerated 2–8°C", available: true,  freshness: "Made today" },
  { id: 6,  name: "Thai Tea Cake",          price: 135, imageUrl: img("photo-1488477181946-6428a0291777"), description: "Aromatic Thai tea sponge with silky milk tea cream.", ingredients: "Thai tea, cream, eggs, flour, condensed milk", storage: "Keep refrigerated 2–8°C", available: true,  freshness: "Made today", tag: "Local" },
  { id: 7,  name: "Tiramisu",               price: 165, imageUrl: img("photo-1571877227200-a0d98ea607e9"), description: "Classic Italian tiramisu with espresso-soaked ladyfingers.", ingredients: "Mascarpone, espresso, ladyfingers, cocoa, eggs", storage: "Keep refrigerated 2–8°C", available: false, freshness: "Made today" },
  { id: 8,  name: "Oreo Cheesecake",        price: 155, imageUrl: img("photo-1543339308-43e59d6b73a6"), description: "Creamy cheesecake loaded with crushed Oreo cookies.", ingredients: "Cream cheese, Oreo cookies, butter, cream, sugar", storage: "Keep refrigerated 2–8°C", available: true,  freshness: "Made today" },
  { id: 9,  name: "Lemon Tart",             price: 109, imageUrl: img("photo-1519915028121-7d3463d20b13"), description: "Buttery shortcrust filled with zesty lemon curd.", ingredients: "Lemon, butter, eggs, sugar, flour", storage: "Keep refrigerated 2–8°C", available: true,  freshness: "Made today" },
  { id: 10, name: "Matcha Cake",            price: 145, imageUrl: img("photo-1515037893149-de7f840978e2"), description: "Ceremonial-grade matcha sponge with white chocolate ganache.", ingredients: "Matcha, white chocolate, eggs, flour, cream", storage: "Keep refrigerated 2–8°C", available: true,  freshness: "Made today", tag: "New" },
  { id: 11, name: "Mango Mousse Cake",      price: 139, imageUrl: img("photo-1464195244916-405fa0a82545"), description: "Silky mango mousse over almond sponge.", ingredients: "Mango, cream, gelatin, almond, sugar", storage: "Keep refrigerated 2–8°C", available: true,  freshness: "Made today" },
  { id: 12, name: "Banoffee Pie",           price: 129, imageUrl: img("photo-1488477304112-4944851de03d"), description: "Caramel, banana and whipped cream over a biscuit crust.", ingredients: "Banana, caramel, cream, biscuit, butter", storage: "Keep refrigerated 2–8°C", available: true,  freshness: "Made today" },
  { id: 13, name: "Raspberry Mille-Feuille", price: 169, imageUrl: img("photo-1612203985729-70726954388c"), description: "Crisp puff pastry layered with raspberry cream.", ingredients: "Puff pastry, raspberry, cream, sugar, vanilla", storage: "Best within 24 hours", available: true,  freshness: "Made today" },
  { id: 14, name: "Carrot Walnut Cake",     price: 125, imageUrl: img("photo-1621303837174-89787a7d4729"), description: "Spiced carrot cake with walnuts and cream cheese frosting.", ingredients: "Carrot, walnut, cream cheese, cinnamon, sugar", storage: "Keep refrigerated 2–8°C", available: true,  freshness: "Made today" },
  { id: 15, name: "Pistachio Rose Cake",    price: 179, imageUrl: img("photo-1557925923-cd4648e211a0"), description: "Pistachio sponge with rose-scented buttercream.", ingredients: "Pistachio, rose water, butter, eggs, flour", storage: "Keep refrigerated 2–8°C", available: true,  freshness: "Made today", tag: "Premium" },
  { id: 16, name: "Caramel Pudding",        price: 89,  imageUrl: img("photo-1551024506-0bccd828d307"), description: "Silky custard pudding with burnt caramel sauce.", ingredients: "Milk, eggs, sugar, vanilla", storage: "Keep refrigerated 2–8°C", available: true,  freshness: "Made today" },
  { id: 17, name: "Black Forest Cake",      price: 159, imageUrl: img("photo-1578985545062-69928b1d9587"), description: "Chocolate sponge, cherries, and Chantilly cream.", ingredients: "Chocolate, cherry, cream, kirsch, eggs", storage: "Keep refrigerated 2–8°C", available: true,  freshness: "Made today" },
  { id: 18, name: "Peach Yogurt Cake",      price: 135, imageUrl: img("photo-1562777717-dc6984f65a63"), description: "Light yogurt mousse with sweet peach slices.", ingredients: "Peach, yogurt, cream, gelatin, sugar", storage: "Keep refrigerated 2–8°C", available: true,  freshness: "Made today" },
  { id: 19, name: "Honey Castella",         price: 99,  imageUrl: img("photo-1599785209707-a456fc1337bb"), description: "Soft Japanese honey sponge cake.", ingredients: "Honey, eggs, flour, sugar", storage: "Room temp, sealed", available: true,  freshness: "Made today" },
  { id: 20, name: "Bear Paw Brownie",       price: 79,  imageUrl: img("photo-1606890737304-57a1ca8a5b62"), description: "Fudgy chocolate brownie shaped like a tiny bear paw.", ingredients: "Chocolate, butter, eggs, flour, sugar", storage: "Room temp, sealed", available: true,  freshness: "Made today", tag: "Cute" },
];
