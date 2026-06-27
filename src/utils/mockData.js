export const INITIAL_RESTAURANTS = [
  {
    id: "rest-1",
    name: "Pizza Planet",
    cuisine: "Italian, Pizzas, Pasta",
    rating: 4.8,
    deliveryTime: "20-30 min",
    costForTwo: 30,
    banner: "https://images.unsplash.com/photo-1513104890138-7c749659a591?w=800&auto=format&fit=crop&q=80",
    isOpen: true,
    menu: [
      {
        id: "menu-1-1",
        name: "Margherita Supreme",
        price: 14.99,
        description: "Fresh mozzarella, san marzano tomatoes, fresh basil, and extra virgin olive oil on our signature crust.",
        isVeg: true,
        rating: 4.9,
        image: "https://images.unsplash.com/photo-1604382354936-07c5d9983bd3?w=500&auto=format&fit=crop&q=80",
        available: true,
        category: "Pizzas"
      },
      {
        id: "menu-1-2",
        name: "Double Pepperoni",
        price: 17.99,
        description: "Loaded with double pepperoni, spicy salami, and a blend of mozzarella and parmesan cheeses.",
        isVeg: false,
        rating: 4.8,
        image: "https://images.unsplash.com/photo-1628840042765-356cda07504e?w=500&auto=format&fit=crop&q=80",
        available: true,
        category: "Pizzas"
      },
      {
        id: "menu-1-3",
        name: "Truffle Mushroom Pasta",
        price: 15.99,
        description: "Penne pasta tossed in a rich truffle cream sauce with wild mushrooms and fresh parsley.",
        isVeg: true,
        rating: 4.7,
        image: "https://images.unsplash.com/photo-1645112411341-6c4fd023714a?w=500&auto=format&fit=crop&q=80",
        available: true,
        category: "Pasta"
      }
    ]
  },
  {
    id: "rest-2",
    name: "Burger Empire",
    cuisine: "American, Gourmet Burgers, Sides",
    rating: 4.7,
    deliveryTime: "15-25 min",
    costForTwo: 25,
    banner: "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=800&auto=format&fit=crop&q=80",
    isOpen: true,
    menu: [
      {
        id: "menu-2-1",
        name: "Empire Truffle Burger",
        price: 12.99,
        description: "Aged angus beef patty, black truffle aioli, caramelized onions, and melted swiss cheese on a brioche bun.",
        isVeg: false,
        rating: 4.9,
        image: "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=500&auto=format&fit=crop&q=80",
        available: true,
        category: "Burgers"
      },
      {
        id: "menu-2-2",
        name: "Crispy Avocado Veggie Burger",
        price: 11.49,
        description: "Crispy house-made quinoa patty, sliced fresh avocado, butter lettuce, and spicy chipotle mayo.",
        isVeg: true,
        rating: 4.6,
        image: "https://images.unsplash.com/photo-1525059696034-4967a8e1dca2?w=500&auto=format&fit=crop&q=80",
        available: true,
        category: "Burgers"
      },
      {
        id: "menu-2-3",
        name: "Loaded Cheesy Fries",
        price: 6.99,
        description: "Golden fries topped with warm cheese sauce, crispy onion bits, and jalapeños.",
        isVeg: true,
        rating: 4.5,
        image: "https://images.unsplash.com/photo-1585109649139-366815a0d713?w=500&auto=format&fit=crop&q=80",
        available: true,
        category: "Sides"
      }
    ]
  },
  {
    id: "rest-3",
    name: "Sushi Zen",
    cuisine: "Japanese, Sushi, Ramen",
    rating: 4.9,
    deliveryTime: "25-35 min",
    costForTwo: 45,
    banner: "https://images.unsplash.com/photo-1579871494447-9811cf80d66c?w=800&auto=format&fit=crop&q=80",
    isOpen: true,
    menu: [
      {
        id: "menu-3-1",
        name: "Zen Signature Platter",
        price: 24.99,
        description: "A chef's curation of 4 pieces of Nigiri, 4 pieces of Sashimi, and 1 California Roll.",
        isVeg: false,
        rating: 4.9,
        image: "https://images.unsplash.com/photo-1579871494447-9811cf80d66c?w=500&auto=format&fit=crop&q=80",
        available: true,
        category: "Sushi"
      },
      {
        id: "menu-3-2",
        name: "Spicy Tuna Crunch Roll",
        price: 13.99,
        description: "Spicy tuna, cucumber, topped with tempura crunch, spicy mayo, and sweet unagi sauce.",
        isVeg: false,
        rating: 4.8,
        image: "https://images.unsplash.com/photo-1611143669185-af224c5e3252?w=500&auto=format&fit=crop&q=80",
        available: true,
        category: "Sushi"
      },
      {
        id: "menu-3-3",
        name: "Vegetarian Maki Combo",
        price: 11.99,
        description: "A combination of Avocado Roll, Cucumber Roll, and Sweet Potato Tempura Roll.",
        isVeg: true,
        rating: 4.6,
        image: "https://images.unsplash.com/photo-1583623025817-d180a2221d0a?w=500&auto=format&fit=crop&q=80",
        available: true,
        category: "Sushi"
      }
    ]
  },
  {
    id: "rest-4",
    name: "Curry House",
    cuisine: "Indian, Curry, Tandoor",
    rating: 4.7,
    deliveryTime: "25-30 min",
    costForTwo: 35,
    banner: "https://images.unsplash.com/photo-1585938338392-50a599307d78?w=800&auto=format&fit=crop&q=80",
    isOpen: true,
    menu: [
      {
        id: "menu-4-1",
        name: "Butter Chicken with Butter Naan",
        price: 15.99,
        description: "Tender chicken cooked in a rich, creamy tomato butter sauce, served with freshly baked butter naan.",
        isVeg: false,
        rating: 4.9,
        image: "https://images.unsplash.com/photo-1603894584373-5ac82b2ae398?w=500&auto=format&fit=crop&q=80",
        available: true,
        category: "Curries"
      },
      {
        id: "menu-4-2",
        name: "Paneer Tikka Masala",
        price: 14.49,
        description: "Grilled cottage cheese cubes in a thick, spiced onion tomato gravy.",
        isVeg: true,
        rating: 4.7,
        image: "https://images.unsplash.com/photo-1565557623262-b51c2513a641?w=500&auto=format&fit=crop&q=80",
        available: true,
        category: "Curries"
      },
      {
        id: "menu-4-3",
        name: "Dal Makhani",
        price: 12.99,
        description: "Black lentils slow-cooked overnight with cream, butter, and spices.",
        isVeg: true,
        rating: 4.8,
        image: "https://images.unsplash.com/photo-1546833999-b9f581a1996d?w=500&auto=format&fit=crop&q=80",
        available: true,
        category: "Curries"
      }
    ]
  }
];

export const INITIAL_DRIVERS = [
  { id: "driver-1", name: "Alex Mercer", phone: "+1 (555) 019-2834", status: "Online" },
  { id: "driver-2", name: "Sarah Connor", phone: "+1 (555) 014-9988", status: "Online" },
  { id: "driver-3", name: "Miles Morales", phone: "+1 (555) 012-3456", status: "Online" }
];
