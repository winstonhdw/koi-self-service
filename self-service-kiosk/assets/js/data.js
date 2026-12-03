/**
 * KOI Thé Self-Service Kiosk — Mock Catalog, Mood Engine & Customization Data
 * All data is self-contained with zero backend dependencies.
 */

window.KOI_DATA = (() => {
  const CURRENCY = {
    prefix: 'Rp ',
    format(amount) {
      return `Rp ${Number(amount).toLocaleString('id-ID')}`;
    }
  };

  const LOYALTY_EARN_STEP_AMOUNT = 10000;
  const LOYALTY_EARN_STEP_PEARLS = 10;

  /**
   * Calculate Golden Bubble Pearls earned from purchase total.
   * Every Rp 10.000 earns 10 pearls, rounded down (e.g., Rp 81.000 -> 80 pearls).
   */
  function calculateEarnedPearls(totalAmount) {
    const safeAmount = Math.max(0, Number(totalAmount) || 0);
    return Math.floor(safeAmount / LOYALTY_EARN_STEP_AMOUNT) * LOYALTY_EARN_STEP_PEARLS;
  }

  // Simulated KOI Thé Loyalty App bear companion profiles
  // Uses original, unmodified KOI Bear assets.
  const MOCK_LOYALTY_PROFILE = {
    memberId: 'KOI-8824-ANASTASIA',
    memberName: 'Anastasia',
    bearName: 'Mochi',
    bearStage: 'Teen Bear',
    bearAvatar: 'assets/image/anastasia-profile.png',
    pearls: 120,
    tier: 'Golden Boba Member'
  };

  const CATEGORIES = [
    { id: 'all', label: 'All Drinks' },
    { id: 'milk-tea', label: 'Milk Tea' },
    { id: 'tea', label: 'Tea' },
    { id: 'coffee', label: 'Coffee' },
    { id: 'fruit-tea', label: 'Fruit Tea' },
    { id: 'specialties', label: 'Specialties' }
  ];

  const SIZES = [
    { id: 'regular', label: 'Regular', badge: 'M • 500ml', priceAdd: 0 },
    { id: 'large', label: 'Large', badge: 'L • 700ml', priceAdd: 7000 }
  ];

  const SUGAR_LEVELS = [
    { id: '0%', label: '0%', hint: 'No Sugar' },
    { id: '25%', label: '25%', hint: 'Quarter' },
    { id: '50%', label: '50%', hint: 'Half Sweet' },
    { id: '75%', label: '75%', hint: 'Less Sweet' },
    { id: '100%', label: '100%', hint: 'Normal' }
  ];

  const ICE_LEVELS = [
    { id: 'no-ice', label: 'No Ice', hint: 'Chilled' },
    { id: 'less-ice', label: 'Less Ice', hint: 'Light chill' },
    { id: 'regular-ice', label: 'Regular Ice', hint: 'Classic' }
  ];

  const TOPPINGS = [
    { id: 'pearl', label: 'Pearl', price: 5000, tag: 'Classic' },
    { id: 'golden-pearl', label: 'Golden Pearl', price: 6000, tag: 'Signature' },
    { id: 'pudding', label: 'Pudding', price: 7000, tag: 'Silky' },
    { id: 'grass-jelly', label: 'Grass Jelly', price: 6000, tag: 'Herbal' },
    { id: 'aloe-vera', label: 'Aloe Vera', price: 6000, tag: 'Fresh' },
    { id: 'konjac-jelly', label: 'Konjac Jelly', price: 6000, tag: 'Chewy' }
  ];

  const DRINKS = [
    {
      id: 'golden-bubble-milk-tea',
      name: 'Golden Bubble Milk Tea',
      category: 'milk-tea',
      price: 28000,
      image: 'assets/image/drinks/boba-milktea.svg',
      badge: 'Best Seller',
      description: 'Silky KOI signature milk tea paired with chewy honey-glazed Golden Bubbles.',
      defaultToppings: ['golden-pearl'],
      bgTint: '#FBEBD6'
    },
    {
      id: 'brown-sugar-milk-tea',
      name: 'Brown Sugar Milk Tea',
      category: 'milk-tea',
      price: 31000,
      image: 'assets/image/drinks/brownsugar.svg',
      badge: 'Sweet Treat',
      description: 'Caramelized brown sugar swirls blended with velvety fresh milk and tea.',
      defaultToppings: ['pearl'],
      bgTint: '#F6E2CE'
    },
    {
      id: 'oolong-milk-tea',
      name: 'Oolong Milk Tea',
      category: 'milk-tea',
      price: 27000,
      image: 'assets/image/drinks/boba-milktea.svg',
      badge: null,
      description: 'Fragrant roasted oolong tea balanced with smooth, creamy milk.',
      defaultToppings: [],
      bgTint: '#F8E9D4'
    },
    {
      id: 'roasted-oolong-tea',
      name: 'Roasted Oolong Tea',
      category: 'tea',
      price: 22000,
      image: 'assets/image/drinks/oolong-tea.svg',
      badge: 'Calming',
      description: 'Slow-roasted Taiwanese oolong leaves with warm, toasty amber notes.',
      defaultToppings: [],
      bgTint: '#FBEBD2'
    },
    {
      id: 'jasmine-green-tea',
      name: 'Four Seasons Green Tea',
      category: 'tea',
      price: 21000,
      image: 'assets/image/drinks/matcha.svg',
      badge: 'Light & Crisp',
      description: 'Delicate floral green tea brewed fresh for a soothing, clean finish.',
      defaultToppings: [],
      bgTint: '#EDF3DE'
    },
    {
      id: 'black-tea-macchiato',
      name: 'Black Tea Macchiato',
      category: 'specialties',
      price: 29000,
      image: 'assets/image/drinks/macchiato.svg',
      badge: 'KOI Classic',
      description: 'Bold Assam black tea crowned with KOI’s signature velvety milk foam.',
      defaultToppings: [],
      bgTint: '#F6E7D6'
    },
    {
      id: 'matcha-latte',
      name: 'Uji Matcha Latte',
      category: 'specialties',
      price: 33000,
      image: 'assets/image/drinks/matcha.svg',
      badge: 'Bear’s Pick',
      description: 'Stone-ground Japanese matcha whisked over creamy chilled milk.',
      defaultToppings: [],
      bgTint: '#EBF2D8'
    },
    {
      id: 'strawberry-milk-tea',
      name: 'Strawberry Milk Tea',
      category: 'specialties',
      price: 32000,
      image: 'assets/image/drinks/strawberry.svg',
      badge: 'Fan Favorite',
      description: 'Sweet ruby strawberry puree layered with creamy milk tea.',
      defaultToppings: [],
      bgTint: '#FCE5E1'
    },
    {
      id: 'honey-lemon-fruit-tea',
      name: 'Honey Lemon Juice',
      category: 'fruit-tea',
      price: 26000,
      image: 'assets/image/drinks/fruittea.svg',
      badge: 'Refreshing',
      description: 'Zesty freshly squeezed lemon brightened with golden blossom honey.',
      defaultToppings: ['aloe-vera'],
      bgTint: '#FDECD0'
    },
    {
      id: 'passion-fruit-green-tea',
      name: 'Passion Fruit Green Tea',
      category: 'fruit-tea',
      price: 28000,
      image: 'assets/image/drinks/fruittea.svg',
      badge: 'Zesty',
      description: 'Tropical passion fruit pulp shaken over crisp jasmine green tea.',
      defaultToppings: ['konjac-jelly'],
      bgTint: '#FCE6C9'
    },
    {
      id: 'koi-cafe-latte',
      name: 'KOI Café Latte',
      category: 'coffee',
      price: 30000,
      image: 'assets/image/drinks/coffee.svg',
      badge: 'Energy Boost',
      description: 'Aromatic medium-roast espresso swirled with silky cold milk.',
      defaultToppings: [],
      bgTint: '#F2E3D5'
    },
    {
      id: 'caramel-macchiato-coffee',
      name: 'Caramel Coffee Macchiato',
      category: 'coffee',
      price: 34000,
      image: 'assets/image/drinks/coffee.svg',
      badge: 'Rich & Bold',
      description: 'Layered espresso, golden caramel drizzle, and rich cloud-like foam.',
      defaultToppings: ['pudding'],
      bgTint: '#F1DFCD'
    }
  ];

  // Mood-based drink recommendations
  const MOODS = [
    {
      id: 'happy',
      label: 'Happy',
      tagline: 'Keep the sunshine going',
      color: '#FFF2CC',
      accent: '#F5A623',
      speech: 'Something to keep that good mood going!',
      subcopy: 'Sweet, bubbly picks to celebrate your bright day.',
      drinkIds: ['golden-bubble-milk-tea', 'strawberry-milk-tea', 'passion-fruit-green-tea']
    },
    {
      id: 'sad',
      label: 'Sad',
      tagline: 'Need a cozy hug',
      color: '#F6E8DD',
      accent: '#B77B46',
      speech: 'Here’s a warm, creamy hug in a cup for you.',
      subcopy: 'Comforting, rich flavors to gently lift your spirits.',
      drinkIds: ['brown-sugar-milk-tea', 'golden-bubble-milk-tea', 'oolong-milk-tea']
    },
    {
      id: 'tired',
      label: 'Tired',
      tagline: 'Time for a pick-me-up',
      color: '#EFE3D4',
      accent: '#8D5830',
      speech: 'Need a gentle boost? Let’s recharge together!',
      subcopy: 'Smooth coffee and bold tea blends to wake you right up.',
      drinkIds: ['koi-cafe-latte', 'caramel-macchiato-coffee', 'black-tea-macchiato']
    },
    {
      id: 'energetic',
      label: 'Energetic',
      tagline: 'Ready to conquer the day',
      color: '#FFE9CE',
      accent: '#EB8C1E',
      speech: 'Match that awesome energy with something zesty!',
      subcopy: 'Vibrant, refreshing sips bursting with bright flavor.',
      drinkIds: ['passion-fruit-green-tea', 'honey-lemon-fruit-tea', 'strawberry-milk-tea']
    },
    {
      id: 'stressed',
      label: 'Stressed',
      tagline: 'Take a slow breath',
      color: '#ECF3E2',
      accent: '#6F8D54',
      speech: 'Take a deep breath — let’s sip away the stress.',
      subcopy: 'Soothing, fragrant teas for a calm moment of pause.',
      drinkIds: ['matcha-latte', 'roasted-oolong-tea', 'jasmine-green-tea']
    },
    {
      id: 'just-because',
      label: 'Just Because',
      tagline: 'Treat yourself anytime',
      color: '#FCE8D5',
      accent: '#D48A3B',
      speech: 'No reason needed! Here are my all-time favorites!',
      subcopy: 'Handpicked KOI Thé icons you can never go wrong with.',
      drinkIds: ['golden-bubble-milk-tea', 'black-tea-macchiato', 'matcha-latte']
    }
  ];

  const PAYMENT_METHODS = [
    {
      id: 'qris',
      name: 'QRIS',
      subtitle: 'Scan with any Indonesian bank or e-wallet app',
      badge: 'Most Popular',
      hint: 'A dynamic QRIS code will appear on the kiosk terminal to scan.',
      processingText: 'Confirming your QRIS payment...'
    },
    {
      id: 'ewallet',
      name: 'E-Wallet',
      subtitle: 'GoPay, OVO, Dana, ShopeePay',
      badge: 'Instant',
      hint: 'Hold your phone near the scanner or confirm in your e-wallet.',
      processingText: 'Connecting to your E-Wallet...'
    },
    {
      id: 'card',
      name: 'Card',
      subtitle: 'Debit / Credit Card (Tap, Chip, or Contactless)',
      badge: 'Visa / MC',
      hint: 'Tap or insert your card on the reader right below this screen.',
      processingText: 'Authorizing card transaction...'
    },
    {
      id: 'koi-pay',
      name: 'KOI Pay',
      subtitle: 'KOI Thé Loyalty App Wallet & Gift Balance',
      badge: 'Cashless',
      hint: 'Instant payment directly through your KOI Thé member balance.',
      processingText: 'Processing KOI Pay balance...'
    }
  ];

  function getDrinkById(id) {
    return DRINKS.find(d => d.id === id) || null;
  }

  function getMoodById(id) {
    return MOODS.find(m => m.id === id) || null;
  }

  function getToppingById(id) {
    return TOPPINGS.find(t => t.id === id) || null;
  }

  function getSizeById(id) {
    return SIZES.find(s => s.id === id) || SIZES[0];
  }

  function getIceById(id) {
    return ICE_LEVELS.find(i => i.id === id) || ICE_LEVELS[2];
  }

  function getPaymentMethodById(id) {
    return PAYMENT_METHODS.find(p => p.id === id) || PAYMENT_METHODS[0];
  }

  return {
    CURRENCY,
    LOYALTY_EARN_STEP_AMOUNT,
    LOYALTY_EARN_STEP_PEARLS,
    calculateEarnedPearls,
    MOCK_LOYALTY_PROFILE,
    CATEGORIES,
    SIZES,
    SUGAR_LEVELS,
    ICE_LEVELS,
    TOPPINGS,
    DRINKS,
    MOODS,
    PAYMENT_METHODS,
    getDrinkById,
    getMoodById,
    getToppingById,
    getSizeById,
    getIceById,
    getPaymentMethodById
  };
})();
