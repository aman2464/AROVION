// Curated Multi-Country Recipe Database (Indian, Korean, Western, Japanese, Mediterranean, Mexican)
// Diet Types: "veg" | "nonveg" | "vegan"

export const DIET_FILTERS = [
  { id: "both", label: "Both (Veg & Non-Veg)", badge: "🍽️" },
  { id: "veg", label: "Veg", badge: "🥗" },
  { id: "nonveg", label: "Non-Veg", badge: "🍗" },
  { id: "vegan", label: "Vegan", badge: "🌱" },
];

export const CUISINE_COUNTRIES = [
  { id: "All", label: "All Cuisines", flag: "🌍" },
  { id: "Indian", label: "Indian", flag: "🇮🇳" },
  { id: "Korean", label: "Korean", flag: "🇰🇷" },
  { id: "Western", label: "Western", flag: "🇺🇸" },
  { id: "Japanese", label: "Japanese", flag: "🇯🇵" },
  { id: "Mediterranean", label: "Mediterranean", flag: "🇬🇷" },
  { id: "Mexican", label: "Mexican", flag: "🇲🇽" },
];

function r(
  id,
  name,
  country,
  dietType,
  slot,
  prepTime,
  calories,
  protein,
  carbs,
  fat,
  ingredients,
  steps,
  youtubeQuery
) {
  return {
    id,
    name,
    country,
    dietType, // "veg" | "nonveg" | "vegan"
    slot,
    prepTime,
    calories,
    protein,
    carbs,
    fat,
    ingredients,
    steps,
    youtubeUrl: `https://www.youtube.com/results?search_query=${encodeURIComponent(
      youtubeQuery || `${name} healthy recipe`
    )}`,
  };
}

export const GLOBAL_RECIPES = [
  // ================= INDIAN =================
  r(
    "ind_paneer_tikka",
    "High-Protein Paneer Tikka Bowl",
    "Indian",
    "veg",
    "Dinner",
    "20 mins",
    410,
    26,
    18,
    24,
    ["150g Paneer", "Curd", "Capsicum & Onion", "Turmeric, Chilli & Garam Masala", "1 tsp Oil"],
    [
      "Whisk thick curd with ginger-garlic paste, haldi, red chilli, chaat masala, and salt.",
      "Coat paneer cubes, onion petals, and bell peppers; marinate for 10 minutes.",
      "Pan-sear or air-fry on medium-high heat until lightly charred on all edges.",
      "Serve hot with mint chutney and a squeeze of lemon.",
    ],
    "Paneer Tikka healthy tawa recipe"
  ),
  r(
    "ind_soya_pulao",
    "Soya Chunks & Veggie Pulao",
    "Indian",
    "vegan",
    "Lunch",
    "25 mins",
    430,
    28,
    62,
    7,
    ["50g Soya Chunks", "1 cup Basmati Rice", "Carrot & Green Peas", "Whole Spices", "1 tsp Oil"],
    [
      "Boil soya chunks for 5 minutes, drain, and squeeze out excess water.",
      "Sauté jeera, bay leaf, sliced onion, carrot, and peas in 1 tsp oil.",
      "Add soaked rice, squeezed soya chunks, turmeric, garam masala, and 2 cups water.",
      "Pressure cook for 2 whistles, fluff gently, and serve warm.",
    ],
    "Soya chunks pulao high protein recipe"
  ),
  r(
    "ind_chicken_curry",
    "Homestyle Punjabi Chicken Curry & Rice",
    "Indian",
    "nonveg",
    "Lunch",
    "30 mins",
    540,
    42,
    54,
    14,
    ["200g Chicken Breast/Thigh", "1 bowl Steamed Rice", "Onion & Tomato", "Ginger-Garlic", "Spices"],
    [
      "Sauté finely chopped onions until golden, then add ginger-garlic paste and tomatoes.",
      "Cook down with turmeric, coriander powder, and garam masala until aromatic.",
      "Add chicken pieces, sear for 4 minutes, add 1 cup warm water, and simmer 15 minutes.",
      "Serve hot over steamed rice with sliced cucumber.",
    ],
    "Homestyle healthy Indian chicken curry recipe"
  ),
  r(
    "ind_moong_chilla",
    "Stuffed Moong Dal Chilla (Paneer/Veg)",
    "Indian",
    "veg",
    "Breakfast",
    "15 mins",
    320,
    19,
    38,
    9,
    ["1 cup Soaked Moong Dal", "Ginger & Green Chilli", "Grated Paneer/Carrot", "Coriander"],
    [
      "Blend soaked yellow moong dal with ginger, green chilli, and a splash of water into a smooth batter.",
      "Spread a thin ladle onto a hot non-stick tawa and brush lightly with oil.",
      "Top with grated paneer, carrot, and chaat masala; fold once crisp and golden.",
    ],
    "Moong dal chilla high protein recipe"
  ),
  r(
    "ind_chana_masala",
    "Punjabi Chana Masala (Vegan)",
    "Indian",
    "vegan",
    "Lunch",
    "25 mins",
    360,
    16,
    56,
    8,
    ["1.5 cups Boiled Chickpeas", "Onion & Tomato Puree", "Chana Masala", "Ginger & Lemon"],
    [
      "Sauté cumin seeds, onions, and ginger-garlic paste in 1 tsp oil.",
      "Stir in tomato puree and chana masala; cook until thick.",
      "Add boiled chickpeas with a splash of cooking water and simmer 10 minutes.",
      "Garnish with fresh coriander and lemon juice.",
    ],
    "Healthy Punjabi chana masala vegan recipe"
  ),
  r(
    "ind_egg_bhurji",
    "Masala Egg Bhurji & 2 Multigrain Rotis",
    "Indian",
    "nonveg",
    "Breakfast",
    "15 mins",
    440,
    24,
    42,
    18,
    ["3 Whole Eggs", "Onion, Tomato & Green Chilli", "Turmeric & Pav Bhaji Masala", "2 Rotis"],
    [
      "Sauté chopped onions, green chillies, and tomatoes in 1 tsp oil/butter.",
      "Add turmeric, salt, and a pinch of garam masala.",
      "Crack in 3 eggs and scramble continuously on medium heat until soft and fluffy.",
      "Serve hot with 2 warm whole-wheat rotis.",
    ],
    "Indian street style egg bhurji recipe"
  ),

  // ================= KOREAN =================
  r(
    "kor_bibimbap_veg",
    "Korean Veg & Egg Bibimbap Bowl",
    "Korean",
    "veg",
    "Lunch",
    "25 mins",
    480,
    19,
    68,
    13,
    ["1 bowl Steamed Rice", "Spinach, Carrot & Zucchini", "Mushrooms", "1 Fried Egg", "Gochujang"],
    [
      "Lightly sauté julienned carrots, zucchini, spinach, and mushrooms separately with a pinch of sesame oil and garlic.",
      "Place hot steamed rice in a bowl and arrange veggies neatly in sections on top.",
      "Top with a sunny-side-up egg, toasted sesame seeds, and 1 tbsp gochujang sauce.",
      "Mix thoroughly right before eating.",
    ],
    "Korean Bibimbap easy home recipe"
  ),
  r(
    "kor_bulgogi_chk",
    "Korean Chicken Bulgogi & Rice",
    "Korean",
    "nonveg",
    "Dinner",
    "25 mins",
    510,
    40,
    52,
    13,
    ["200g Sliced Chicken", "Soy Sauce, Garlic & Ginger", "1 tsp Honey", "Sesame Oil", "Steamed Rice"],
    [
      "Marinate thinly sliced chicken in soy sauce, minced garlic, grated ginger, honey, and sesame oil for 15 minutes.",
      "Stir-fry on high heat with sliced onions and scallions until caramelized.",
      "Serve over hot rice garnished with sesame seeds and cucumber.",
    ],
    "Korean chicken bulgogi easy recipe"
  ),
  r(
    "kor_dubu_jorim",
    "Spicy Braised Tofu (Dubu Jorim)",
    "Korean",
    "vegan",
    "Dinner",
    "20 mins",
    330,
    22,
    24,
    15,
    ["200g Firm Tofu", "Soy Sauce", "Gochugaru / Chilli Flakes", "Garlic & Scallions", "Sesame Seeds"],
    [
      "Pat firm tofu dry, slice into slabs, and pan-fry in a non-stick pan until golden on both sides.",
      "Mix soy sauce, water, chilli flakes, minced garlic, and a dash of maple/sugar.",
      "Pour sauce over tofu and simmer 4 minutes until glazed; top with chopped scallions.",
    ],
    "Korean braised tofu Dubu Jorim vegan recipe"
  ),
  r(
    "kor_kimchi_rice",
    "Kimchi Fried Rice (Vegan / Egg Optional)",
    "Korean",
    "vegan",
    "Lunch",
    "15 mins",
    390,
    11,
    66,
    9,
    ["1.5 cups Day-Old Rice", "1/2 cup Vegan Kimchi", "1 tsp Gochujang", "Soy Sauce", "Sesame Oil"],
    [
      "Sauté chopped kimchi in 1 tsp oil for 2 minutes until fragrant.",
      "Add cold rice, kimchi juice, gochujang, and soy sauce; stir-fry on high heat 4 minutes.",
      "Drizzle with sesame oil and top with green onions and roasted seaweed.",
    ],
    "Korean kimchi fried rice easy recipe"
  ),

  // ================= WESTERN =================
  r(
    "west_grilled_chk",
    "Herb-Grilled Chicken, Sweet Potato & Broccoli",
    "Western",
    "nonveg",
    "Dinner",
    "25 mins",
    490,
    44,
    45,
    13,
    ["200g Chicken Breast", "1 Medium Sweet Potato", "1 cup Broccoli", "Olive Oil, Garlic & Herbs"],
    [
      "Season chicken breast with olive oil, garlic powder, paprika, oregano, salt, and pepper.",
      "Grill or pan-sear 5–6 minutes per side until cooked through and juicy.",
      "Roast or steam cubed sweet potato and broccoli florets; plate together with lemon.",
    ],
    "Healthy grilled chicken sweet potato broccoli meal prep"
  ),
  r(
    "west_avocado_toast",
    "High-Protein Avocado & Cottage Cheese Toast",
    "Western",
    "veg",
    "Breakfast",
    "10 mins",
    370,
    18,
    36,
    17,
    ["2 Slices Whole-Grain Bread", "1/2 Ripe Avocado", "80g Cottage Cheese / Paneer", "Chilli Flakes"],
    [
      "Toast whole-grain bread slices until crisp.",
      "Mash avocado with lemon juice, salt, and black pepper and spread evenly.",
      "Top with crumbled cottage cheese/paneer, cherry tomatoes, and red chilli flakes.",
    ],
    "High protein avocado toast healthy recipe"
  ),
  r(
    "west_overnight_oats",
    "Berry Peanut Butter Overnight Oats (Vegan)",
    "Western",
    "vegan",
    "Breakfast",
    "5 mins",
    410,
    16,
    58,
    12,
    ["50g Rolled Oats", "1 cup Soy / Almond Milk", "1 tbsp Chia Seeds", "1 tbsp Peanut Butter", "Berries"],
    [
      "Combine rolled oats, plant milk, chia seeds, and peanut butter in a jar.",
      "Stir well, cover, and refrigerate overnight (at least 4 hours).",
      "Top with fresh berries or sliced banana before eating.",
    ],
    "Vegan peanut butter overnight oats recipe"
  ),
  r(
    "west_turkey_wrap",
    "Grilled Chicken Caesar Whole-Wheat Wrap",
    "Western",
    "nonveg",
    "Lunch",
    "15 mins",
    450,
    35,
    40,
    15,
    ["1 Whole-Wheat Tortilla", "150g Grilled Chicken", "Romaine Lettuce", "Greek Yogurt Dressing"],
    [
      "Toss sliced grilled chicken and crisp lettuce with a light Greek yogurt, garlic, and lemon dressing.",
      "Pile onto a warm whole-wheat tortilla, fold the sides, and roll tightly.",
      "Toast seam-side down on a skillet for 1 minute and slice in half.",
    ],
    "Healthy grilled chicken wrap recipe"
  ),

  // ================= JAPANESE =================
  r(
    "jpn_teriyaki_salmon",
    "Teriyaki Glazed Salmon & Steamed Rice",
    "Japanese",
    "nonveg",
    "Dinner",
    "20 mins",
    530,
    36,
    48,
    20,
    ["160g Salmon / Fish Fillet", "Soy Sauce, Ginger & Honey", "Steamed Rice", "Steamed Edamame"],
    [
      "Pan-sear fish fillet skin-side down for 4 minutes, then flip.",
      "Pour in a quick mix of soy sauce, ginger, garlic, and 1 tsp honey until glossy.",
      "Serve over steamed rice with edamame and sesame seeds.",
    ],
    "Easy Japanese teriyaki salmon bowl recipe"
  ),
  r(
    "jpn_miso_tofu",
    "Japanese Miso Tofu & Soba Noodle Bowl",
    "Japanese",
    "vegan",
    "Lunch",
    "15 mins",
    380,
    20,
    54,
    9,
    ["80g Buckwheat Soba Noodles", "120g Tofu Cubes", "1.5 tbsp Miso Paste", "Bok Choy / Spinach"],
    [
      "Boil soba noodles for 4–5 minutes and rinse briefly.",
      "Simmer vegetable broth with greens and tofu cubes, then turn off heat and whisk in miso paste.",
      "Pour warm miso broth over soba noodles and garnish with scallions.",
    ],
    "Vegan Japanese miso soba noodle soup recipe"
  ),
  r(
    "jpn_tamago_bowl",
    "Japanese Tamagoyaki & Edamame Rice Bowl",
    "Japanese",
    "veg",
    "Breakfast",
    "15 mins",
    390,
    20,
    50,
    11,
    ["2 Eggs", "1 tsp Soy Sauce", "1 bowl Steamed Rice", "1/2 cup Boiled Edamame / Peas"],
    [
      "Whisk eggs with soy sauce and a pinch of sugar; cook in thin rolled layers in a lightly oiled pan.",
      "Slice the rolled omelette and serve over warm rice with boiled edamame.",
    ],
    "Japanese tamagoyaki rolled omelette easy recipe"
  ),

  // ================= MEDITERRANEAN =================
  r(
    "med_greek_bowl",
    "Mediterranean Chickpea & Feta Quinoa Bowl",
    "Mediterranean",
    "veg",
    "Lunch",
    "20 mins",
    440,
    18,
    52,
    17,
    ["1 cup Cooked Quinoa", "1/2 cup Chickpeas", "Cucumber & Cherry Tomatoes", "30g Feta", "Olive Oil"],
    [
      "Combine cooked quinoa, roasted chickpeas, diced cucumber, tomatoes, and olives.",
      "Whisk 1 tbsp olive oil, lemon juice, and dried oregano for dressing.",
      "Toss together and crumble feta cheese over the top.",
    ],
    "Mediterranean chickpea quinoa bowl recipe"
  ),
  r(
    "med_falafel_wrap",
    "Baked Falafel & Hummus Pita (Vegan)",
    "Mediterranean",
    "vegan",
    "Lunch",
    "25 mins",
    430,
    16,
    60,
    13,
    ["Chickpea Falafel Patties", "2 tbsp Hummus", "Whole-Wheat Pita", "Lettuce & Tomato"],
    [
      "Blend soaked chickpeas with parsley, garlic, cumin, and coriander; shape into small patties and bake/air-fry 18 mins.",
      "Spread hummus inside warm whole-wheat pita, stuff with crisp falafel and fresh veggies.",
    ],
    "Healthy baked vegan falafel wrap recipe"
  ),
  r(
    "med_chicken_souvlaki",
    "Greek Lemon-Herb Chicken Souvlaki & Tzatziki",
    "Mediterranean",
    "nonveg",
    "Dinner",
    "25 mins",
    460,
    42,
    30,
    18,
    ["200g Chicken Cubes", "Lemon, Oregano & Garlic", "Greek Yogurt & Cucumber", "1 Pita"],
    [
      "Marinate chicken cubes in lemon juice, olive oil, garlic, and oregano; grill until golden.",
      "Mix thick yogurt with grated cucumber, garlic, and dill for tzatziki.",
      "Serve skewers with warm pita and fresh salad.",
    ],
    "Greek chicken souvlaki healthy recipe"
  ),

  // ================= MEXICAN =================
  r(
    "mex_burrito_bowl",
    "Mexican Black Bean & Fajita Veggie Bowl",
    "Mexican",
    "vegan",
    "Lunch",
    "20 mins",
    450,
    17,
    68,
    11,
    ["1 cup Brown/White Rice", "1/2 cup Black/Kidney Beans", "Bell Peppers & Corn", "Salsa & Lime"],
    [
      "Sauté sliced bell peppers, onions, and sweet corn with cumin and paprika.",
      "Layer warm rice, seasoned black or kidney beans, fajita veggies, and fresh tomato salsa.",
      "Finish with lime juice and fresh cilantro.",
    ],
    "Healthy vegan Mexican burrito bowl recipe"
  ),
  r(
    "mex_chicken_tacos",
    "High-Protein Grilled Chicken Soft Tacos",
    "Mexican",
    "nonveg",
    "Dinner",
    "20 mins",
    460,
    38,
    42,
    14,
    ["180g Spiced Chicken", "2 Corn / Wheat Tortillas", "Pico de Gallo Salsa", "Greek Yogurt"],
    [
      "Season chicken strips with cumin, chilli powder, garlic, and lime; pan-sear until charred.",
      "Warm tortillas on a dry skillet and fill with chicken, fresh salsa, and a dollop of yogurt.",
    ],
    "Healthy high protein chicken tacos recipe"
  ),
  r(
    "mex_paneer_quesadilla",
    "Veggie & Cheese Whole-Wheat Quesadilla",
    "Mexican",
    "veg",
    "Snack",
    "15 mins",
    390,
    18,
    42,
    16,
    ["1 Large Whole-Wheat Tortilla", "Black Beans & Corn", "Capsicum", "40g Mozzarella / Paneer"],
    [
      "Spread beans, corn, diced peppers, and shredded cheese/paneer on half of a tortilla.",
      "Fold over and toast on a dry pan 2–3 minutes per side until crispy and melted.",
      "Slice into wedges and serve with salsa.",
    ],
    "Healthy veggie cheese quesadilla recipe"
  ),
];