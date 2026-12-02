import {
  CategorizationRule,
  Transaction,
  UNCATEGORIZED,
} from '../types/finance';

export const DEFAULT_RULES: CategorizationRule[] = [
  { id: 'r-1', pattern: 'BigBasket|Blinkit|Zepto|DMart|Reliance Fresh|Grocery|Supermarket|Swiggy Instamart', matchType: 'regex', category: 'Groceries', priority: 1, enabled: true },
  { id: 'r-2', pattern: 'Rent|Landlord|Apartment|Housing Maintenance|Society Dues', matchType: 'regex', category: 'Rent', priority: 2, enabled: true },
  { id: 'r-3', pattern: 'BESCOM|Electricity|Water Bill|Gas|Broadband|Airtel|JioFiber|ACT Fibernet|MSEB', matchType: 'regex', category: 'Utilities', priority: 3, enabled: true },
  { id: 'r-4', pattern: 'Uber|Ola|Rapido|Metro|IRCTC|Petrol|IndianOil|HPCL|Shell|FASTag', matchType: 'regex', category: 'Transport', priority: 4, enabled: true },
  { id: 'r-5', pattern: 'Swiggy|Zomato|Starbucks|Cafe|Restaurant|Biryani|Dominos|McDonalds|Third Wave', matchType: 'regex', category: 'Dining', priority: 5, enabled: true },
  { id: 'r-6', pattern: 'BookMyShow|PVR|INOX|Bowling|Concert|Gaming|Steam', matchType: 'regex', category: 'Entertainment', priority: 6, enabled: true },
  { id: 'r-7', pattern: 'Apollo|PharmEasy|1mg|Practo|Hospital|Clinic|Dental|Diagnostic|Gym|Cult.fit', matchType: 'regex', category: 'Health', priority: 7, enabled: true },
  { id: 'r-8', pattern: 'Amazon|Flipkart|Myntra|Ajio|Croma|Decathlon|IKEA|Nykaa', matchType: 'regex', category: 'Shopping', priority: 8, enabled: true },
  { id: 'r-9', pattern: 'Netflix|Spotify|YouTube Premium|Apple|iCloud|Prime Video|Hotstar|Adobe|Notion', matchType: 'regex', category: 'Subscriptions', priority: 9, enabled: true },
];

export function sortRulesByPriority(rules: CategorizationRule[]): CategorizationRule[] {
  return [...rules].sort((a, b) => a.priority - b.priority);
}

export function testRuleMatch(
  rule: CategorizationRule,
  description: string,
  merchant = ''
): boolean {
  if (!rule.enabled) return false;
  const pattern = rule.pattern.trim();
  if (!pattern) return false;

  const targets = [description.trim(), merchant.trim()].filter(Boolean);

  if (rule.matchType === 'contains') {
    const needle = pattern.toLowerCase();
    return targets.some((t) => t.toLowerCase().includes(needle));
  }

  if (rule.matchType === 'startsWith') {
    const needle = pattern.toLowerCase();
    return targets.some((t) => t.toLowerCase().startsWith(needle));
  }

  if (rule.matchType === 'regex') {
    try {
      const re = new RegExp(pattern, 'i');
      return targets.some((t) => re.test(t));
    } catch {
      return false;
    }
  }

  return false;
}

export function categorizeDescription(
  description: string,
  merchant: string,
  rules: CategorizationRule[]
): string {
  const ordered = sortRulesByPriority(rules);
  for (const rule of ordered) {
    if (testRuleMatch(rule, description, merchant)) {
      return rule.category;
    }
  }
  return UNCATEGORIZED;
}

export function applyRulesToTransactions(
  transactions: Transaction[],
  rules: CategorizationRule[],
  onlyUncategorized = true
): { updated: Transaction[]; changedCount: number } {
  let changedCount = 0;
  const updated = transactions.map((tx) => {
    if (onlyUncategorized && tx.category !== UNCATEGORIZED) {
      return tx;
    }
    const matched = categorizeDescription(tx.description, tx.merchant, rules);
    if (matched !== tx.category) {
      changedCount++;
      return { ...tx, category: matched };
    }
    return tx;
  });

  return { updated, changedCount };
}
