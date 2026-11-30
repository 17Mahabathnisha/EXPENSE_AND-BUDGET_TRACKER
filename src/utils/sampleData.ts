import { RawRowInput } from './validation';

/**
 * Generates ~200 synthetic transactions spanning 6 months (2026-06 to 2026-11)
 * including deliberate validation errors, duplicates, outliers, and uncategorized items.
 */
export function generateSyntheticDataset(): RawRowInput[] {
  const rows: RawRowInput[] = [];
  let rowNum = 1;

  const months = [
    '2026-06',
    '2026-07',
    '2026-08',
    '2026-09',
    '2026-10',
    '2026-11',
  ];

  const templates: {
    desc: string;
    merchant: string;
    category?: string;
    min: number;
    max: number;
    perMonth: number;
  }[] = [
    { desc: 'BigBasket Weekly Groceries', merchant: 'BigBasket', min: 850, max: 2400, perMonth: 4 },
    { desc: 'Blinkit Quick Fresh Order', merchant: 'Blinkit', min: 280, max: 950, perMonth: 3 },
    { desc: 'Apartment Monthly Rent', merchant: 'Prestige Estates', min: 26500, max: 26500, perMonth: 1 },
    { desc: 'BESCOM Electricity Bill', merchant: 'BESCOM', min: 1450, max: 2850, perMonth: 1 },
    { desc: 'Airtel Xstream Fiber Broadband', merchant: 'Airtel', min: 1179, max: 1179, perMonth: 1 },
    { desc: 'Uber Airport & Office Rides', merchant: 'Uber', min: 240, max: 890, perMonth: 4 },
    { desc: 'IndianOil Petrol Refill', merchant: 'IndianOil', min: 1100, max: 2200, perMonth: 2 },
    { desc: 'Swiggy Dinner Delivery', merchant: 'Swiggy', min: 320, max: 1150, perMonth: 4 },
    { desc: 'Zomato Weekend Lunch', merchant: 'Zomato', min: 420, max: 1380, perMonth: 3 },
    { desc: 'Third Wave Coffee', merchant: 'Third Wave', min: 260, max: 520, perMonth: 2 },
    { desc: 'BookMyShow PVR IMAX Tickets', merchant: 'BookMyShow', min: 480, max: 1450, perMonth: 1 },
    { desc: 'Apollo Pharmacy Medicines', merchant: 'Apollo Pharmacy', min: 340, max: 1650, perMonth: 2 },
    { desc: 'Amazon India Household Order', merchant: 'Amazon India', min: 690, max: 3400, perMonth: 2 },
    { desc: 'Myntra Apparel Purchase', merchant: 'Myntra', min: 1200, max: 3900, perMonth: 1 },
    { desc: 'Netflix Standard Plan', merchant: 'Netflix', min: 649, max: 649, perMonth: 1 },
    { desc: 'Spotify Duo Subscription', merchant: 'Spotify', min: 149, max: 149, perMonth: 1 },
  ];

  // Deterministic pseudo-random generator so sample data is consistent and realistic
  let seed = 4219;
  const nextRand = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };

  for (const month of months) {
    for (const tpl of templates) {
      for (let k = 0; k < tpl.perMonth; k++) {
        const day =
          tpl.desc.includes('Rent')
            ? 2
            : tpl.desc.includes('Netflix')
            ? 5
            : tpl.desc.includes('Spotify')
            ? 12
            : Math.min(28, Math.max(1, Math.floor(nextRand() * 28) + 1));

        const amount =
          tpl.min === tpl.max
            ? tpl.min
            : Math.round(tpl.min + nextRand() * (tpl.max - tpl.min));

        rows.push({
          rowNumber: rowNum++,
          date: `${month}-${String(day).padStart(2, '0')}`,
          description: tpl.desc,
          amount,
          category: '', // Leave empty so rule engine categorizes them automatically!
          merchant: tpl.merchant,
        });
      }
    }
  }

  // Add deliberate uncategorized rows (valid date & amount, no matching rule)
  const uncategorizedSamples = [
    { date: '2026-11-04', desc: 'Kaveri Handicrafts Cash Memo', merchant: 'Kaveri Crafts', amount: 1850 },
    { date: '2026-11-09', desc: 'Local Tailor Alteration Fee', merchant: 'Sri Lakshmi Tailors', amount: 650 },
    { date: '2026-10-18', desc: 'Civic Charity Fund Transfer', merchant: 'Civic Trust', amount: 2500 },
    { date: '2026-09-22', desc: 'Neighborhood Hardware Depot', merchant: 'Balaji Hardware', amount: 940 },
    { date: '2026-11-19', desc: 'Misc Courier Parcel Dispatch', merchant: 'BlueLine Courier', amount: 420 },
  ];
  for (const u of uncategorizedSamples) {
    rows.push({
      rowNumber: rowNum++,
      date: u.date,
      description: u.desc,
      amount: u.amount,
      category: '',
      merchant: u.merchant,
    });
  }

  // Add deliberate duplicates (exact same date, description, amount)
  rows.push({
    rowNumber: rowNum++,
    date: '2026-11-05',
    description: 'Netflix Standard Plan',
    amount: 649,
    category: '',
    merchant: 'Netflix',
  });
  rows.push({
    rowNumber: rowNum++,
    date: '2026-11-14',
    description: 'Swiggy Dinner Delivery',
    amount: 845,
    category: '',
    merchant: 'Swiggy',
  });
  rows.push({
    rowNumber: rowNum++,
    date: '2026-11-14',
    description: 'Swiggy Dinner Delivery',
    amount: 845,
    category: '',
    merchant: 'Swiggy',
  });

  // Add deliberate statistical outliers (> mean + 2 stdDev in category) + push Dining/Shopping over budget in 2026-11
  rows.push({
    rowNumber: rowNum++,
    date: '2026-11-16',
    description: 'BigBasket Bulk Festival Pantry',
    amount: 16800,
    category: 'Groceries',
    merchant: 'BigBasket',
  });
  rows.push({
    rowNumber: rowNum++,
    date: '2026-11-21',
    description: 'Swiggy Team Celebration Catering',
    amount: 9850,
    category: 'Dining',
    merchant: 'Swiggy',
  });
  rows.push({
    rowNumber: rowNum++,
    date: '2026-11-23',
    description: 'Amazon India 4K Monitor Upgrade',
    amount: 24990,
    category: 'Shopping',
    merchant: 'Amazon India',
  });

  // Add deliberate validation errors (invalid dates, negative/zero/non-numeric amounts, unknown categories)
  const deliberateErrors: Omit<RawRowInput, 'rowNumber'>[] = [
    { date: '2026-13-45', description: 'BigBasket Fresh Produce', amount: 1120, category: 'Groceries', merchant: 'BigBasket' },
    { date: 'not-a-date', description: 'Uber Ride Indiranagar', amount: 480, category: 'Transport', merchant: 'Uber' },
    { date: '', description: 'Apollo Pharmacy Refill', amount: 760, category: 'Health', merchant: 'Apollo Pharmacy' },
    { date: '2026-11-11', description: 'Zomato Order Refund Error', amount: -450, category: 'Dining', merchant: 'Zomato' },
    { date: '2026-11-12', description: 'Airtel Zero Charge Glitched Row', amount: 0, category: 'Utilities', merchant: 'Airtel' },
    { date: '2026-11-15', description: 'BookMyShow Ticket Non-Numeric', amount: 'N/A', category: 'Entertainment', merchant: 'BookMyShow' },
    { date: '2026-11-17', description: 'Unknown Vendor Expense', amount: 'abc', category: 'Shopping', merchant: 'Flipkart' },
    { date: '2026-11-18', description: 'Weekend Mystery Purchase', amount: 1950, category: 'MysterySpend', merchant: 'Unknown Plaza' },
    { date: '2026-10-29', description: 'Unlisted Token Topup', amount: 2400, category: 'CryptoTokens', merchant: 'CoinDesk' },
    { date: '2026-11-20', description: '', amount: 550, category: 'Dining', merchant: 'Cafe Mocha' },
  ];

  for (const err of deliberateErrors) {
    rows.push({
      rowNumber: rowNum++,
      ...err,
    });
  }

  return rows;
}
