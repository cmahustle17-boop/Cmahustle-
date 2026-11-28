import type { StudyLevel } from './syllabus';

export type RevisionCardCategory = 'Formula' | 'Law & Tax' | 'Concept';

export interface RevisionCardItem {
  id: string;
  level: StudyLevel;
  paperCode: string;
  subjectName: string;
  category: RevisionCardCategory;
  title: string;
  formulaOrRule: string;
  points: string[];
}

export const REVISION_CARDS: RevisionCardItem[] = [
  // FOUNDATION — PAPER 1 (Business Laws & Communication)
  {
    id: 'fnd-p1-contract-essentials',
    level: 'Foundation',
    paperCode: 'Paper 1',
    subjectName: 'Business Laws',
    category: 'Law & Tax',
    title: 'Essentials of a Valid Contract (Sec 10)',
    formulaOrRule: 'Valid Contract = Agreement (Offer + Acceptance) + Legal Enforceability',
    points: [
      'Free consent without coercion (Sec 15), undue influence (Sec 16), fraud (Sec 17), or misrepresentation (Sec 18).',
      'Competent parties: Major, sound mind, and not disqualified by law.',
      'Lawful consideration & lawful object (Sec 23); agreement not expressly declared void.',
    ],
  },
  {
    id: 'fnd-p1-sale-condition-warranty',
    level: 'Foundation',
    paperCode: 'Paper 1',
    subjectName: 'Business Laws',
    category: 'Law & Tax',
    title: 'Condition vs Warranty (Sale of Goods Act, Sec 12)',
    formulaOrRule: 'Condition -> Essential to main purpose | Warranty -> Collateral to main purpose',
    points: [
      'Breach of Condition: Buyer can repudiate the contract AND claim damages.',
      'Breach of Warranty: Buyer can ONLY claim damages, cannot reject the goods.',
      'Caveat Emptor ("Let the buyer beware") applies unless covered by implied conditions (Sec 16).',
    ],
  },
  {
    id: 'fnd-p1-ni-sec138',
    level: 'Foundation',
    paperCode: 'Paper 1',
    subjectName: 'Business Laws',
    category: 'Law & Tax',
    title: 'Dishonour of Cheque Timeline (NI Act, Sec 138)',
    formulaOrRule: 'Present within 3 months -> Notice in 30 days -> Drawer pays in 15 days -> Complaint in 1 month',
    points: [
      'Notice must be sent in writing within 30 days of receiving bank return memo.',
      'Drawer gets 15 days from receipt of notice to make payment.',
      'Punishment: Imprisonment up to 2 years or fine up to 2x cheque amount, or both.',
    ],
  },

  // FOUNDATION — PAPER 2 (Financial & Cost Accounting)
  {
    id: 'fnd-p2-golden-rules',
    level: 'Foundation',
    paperCode: 'Paper 2',
    subjectName: 'Financial Accounting',
    category: 'Concept',
    title: 'Golden Rules & Accounting Equation',
    formulaOrRule: 'Assets = Capital + Liabilities  |  Debit what comes in, Credit what goes out',
    points: [
      'Personal A/c: Debit the receiver, Credit the giver.',
      'Real A/c: Debit what comes in, Credit what goes out.',
      'Nominal A/c: Debit all expenses & losses, Credit all incomes & gains.',
    ],
  },
  {
    id: 'fnd-p2-depreciation',
    level: 'Foundation',
    paperCode: 'Paper 2',
    subjectName: 'Financial Accounting',
    category: 'Formula',
    title: 'Depreciation Formulas (SLM & WDV)',
    formulaOrRule: 'SLM = (Original Cost - Scrap Value) / Useful Life  |  WDV = Book Value × Rate%',
    points: [
      'SLM Rate % = (Annual Depreciation / Original Cost) × 100.',
      'WDV Rate % = [1 - (Scrap Value / Cost)^(1/n)] × 100.',
      'Under WDV, annual depreciation decreases every year and book value never reaches zero.',
    ],
  },
  {
    id: 'fnd-p2-cost-sheet',
    level: 'Foundation',
    paperCode: 'Paper 2',
    subjectName: 'Cost Accounting',
    category: 'Formula',
    title: 'Basic Cost Sheet Structure',
    formulaOrRule: 'Prime Cost = Direct Material + Direct Labour + Direct Expenses',
    points: [
      'Factory / Works Cost = Prime Cost + Factory Overheads + Opening WIP - Closing WIP.',
      'Cost of Production = Works Cost + Quality Control + Admin Overheads (production related).',
      'Cost of Sales = Cost of Goods Sold + Selling & Distribution Overheads.',
    ],
  },

  // FOUNDATION — PAPER 3 (Business Mathematics & Statistics)
  {
    id: 'fnd-p3-ci-annuity',
    level: 'Foundation',
    paperCode: 'Paper 3',
    subjectName: 'Business Mathematics',
    category: 'Formula',
    title: 'Compound Interest & Effective Rate',
    formulaOrRule: 'A = P(1 + r/k)^(n×k)   |   Effective Rate Re = (1 + r/k)^k - 1',
    points: [
      'Simple Interest: SI = (P × R × T) / 100.',
      'Future Value of Ordinary Annuity: FV = A × [((1 + i)^n - 1) / i].',
      'Present Value of Perpetuity: PV = A / i (where i = r / 100).',
    ],
  },
  {
    id: 'fnd-p3-ap-gp',
    level: 'Foundation',
    paperCode: 'Paper 3',
    subjectName: 'Business Mathematics',
    category: 'Formula',
    title: 'Arithmetic & Geometric Progression (AP & GP)',
    formulaOrRule: 'AP: Tn = a + (n-1)d, Sn = (n/2)[2a + (n-1)d]   |   GP: Tn = a·r^(n-1)',
    points: [
      'GP Sum (r > 1): Sn = a(r^n - 1) / (r - 1); Infinite GP (|r| < 1): S∞ = a / (1 - r).',
      'Relation between Means for two positive numbers: AM ≥ GM ≥ HM and GM² = AM × HM.',
      'Sum of first n natural numbers = n(n + 1)/2; sum of squares = n(n + 1)(2n + 1)/6.',
    ],
  },
  {
    id: 'fnd-p3-sd-cv',
    level: 'Foundation',
    paperCode: 'Paper 3',
    subjectName: 'Business Statistics',
    category: 'Formula',
    title: 'Standard Deviation & Coefficient of Variation',
    formulaOrRule: 'σ = √[(Σx² / N) - (x̄)²]   |   CV = (σ / x̄) × 100',
    points: [
      'Lower CV indicates higher consistency and lower relative dispersion.',
      'SD is independent of change of origin (±c) but affected by change of scale (× or ÷).',
      'Empirical relation (moderately skewed): Mean - Mode = 3(Mean - Median).',
    ],
  },
  {
    id: 'fnd-p3-correlation-regression',
    level: 'Foundation',
    paperCode: 'Paper 3',
    subjectName: 'Business Statistics',
    category: 'Formula',
    title: 'Correlation (r) & Regression Coefficients',
    formulaOrRule: 'r = Cov(X,Y) / (σx · σy)   |   r = ±√(bxy · byx)   |   -1 ≤ r ≤ +1',
    points: [
      'Both regression coefficients (bxy and byx) must carry the exact same sign as r.',
      'Both regression lines always intersect at their arithmetic means (x̄, ȳ).',
      'Spearman Rank Correlation: R = 1 - [6 Σd² / (n(n² - 1))].',
    ],
  },

  // FOUNDATION — PAPER 4 (Business Economics & Management)
  {
    id: 'fnd-p4-elasticity',
    level: 'Foundation',
    paperCode: 'Paper 4',
    subjectName: 'Business Economics',
    category: 'Formula',
    title: 'Price Elasticity of Demand (Ed)',
    formulaOrRule: 'Ed = (% Change in Qty Demanded) / (% Change in Price) = (ΔQ / ΔP) × (P / Q)',
    points: [
      'Ed > 1: Elastic (luxuries); Ed < 1: Inelastic (necessaries); Ed = 1: Unitary elastic.',
      'Total Outlay Method: Price falls & expenditure rises -> Ed > 1.',
      'Cross Elasticity: Positive for substitutes (Tea/Coffee); Negative for complements (Car/Fuel).',
    ],
  },
  {
    id: 'fnd-p4-management-principles',
    level: 'Foundation',
    paperCode: 'Paper 4',
    subjectName: 'Management',
    category: 'Concept',
    title: 'Fayol 14 Principles & Planning/Control Functions',
    formulaOrRule: 'POSDCORB: Planning, Organising, Staffing, Directing, Coordinating, Reporting, Budgeting',
    points: [
      'Unity of Command: One subordinate receives orders from one superior only.',
      'Scalar Chain vs Gang Plank: Direct horizontal communication allowed in emergencies.',
      'Maslow Need Hierarchy (bottom to top): Physiological -> Safety -> Social -> Esteem -> Self-Actualisation.',
    ],
  },

  // INTERMEDIATE — PAPER 5 (Business Laws & Ethics)
  {
    id: 'int-p5-companies-meetings',
    level: 'Intermediate',
    paperCode: 'Paper 5',
    subjectName: 'Business Laws',
    category: 'Law & Tax',
    title: 'Companies Act 2013 — AGM & Meeting Quorum',
    formulaOrRule: 'AGM (Sec 96): Max gap 15 months & within 6 months of FY close | Public Quorum (Sec 103): 5 / 15 / 30',
    points: [
      'Public Company Quorum: 5 (≤ 1,000 members), 15 (1,001–5,000 members), 30 (> 5,000 members); Private: 2 personally present.',
      'First AGM must be held within 9 months from the close of the first financial year.',
      'Board Meetings (Sec 173): Minimum 4 per year with max gap of 120 days between two meetings.',
    ],
  },
  {
    id: 'int-p5-gratuity-bonus',
    level: 'Intermediate',
    paperCode: 'Paper 5',
    subjectName: 'Business Laws',
    category: 'Law & Tax',
    title: 'Payment of Gratuity & Bonus Quick Rules',
    formulaOrRule: 'Gratuity = (15 / 26) × Last Drawn Wages × Completed Years of Service',
    points: [
      'Continuous service of 5 years is required for Gratuity (waived on death or disablement).',
      'Service > 6 months in the last year is rounded up to 1 full year.',
      'Payment of Bonus Act: Applies to establishments with ≥ 20 employees; min bonus 8.33%, max 20%.',
    ],
  },

  // INTERMEDIATE — PAPER 6 & 10 (Accounting Standards & Auditing)
  {
    id: 'int-p6-as2-inventory',
    level: 'Intermediate',
    paperCode: 'Paper 6',
    subjectName: 'Financial Accounting',
    category: 'Concept',
    title: 'AS-2 Inventory Valuation & NRV Rule',
    formulaOrRule: 'Inventory Value = Lower of Cost or Net Realisable Value (NRV)',
    points: [
      'NRV = Estimated Selling Price - Estimated Cost of Completion - Estimated Selling Costs.',
      'Excluded from Inventory Cost: Abnormal wastage, storage costs (unless necessary), admin & selling overheads.',
      'Permitted Cost Formulas: FIFO or Weighted Average Cost (LIFO is NOT allowed under AS-2).',
    ],
  },
  {
    id: 'int-p10-eps-auditor',
    level: 'Intermediate',
    paperCode: 'Paper 10',
    subjectName: 'Corporate Accounting & Auditing',
    category: 'Formula',
    title: 'AS-20 Basic EPS & Auditor Rotation (Sec 139)',
    formulaOrRule: 'Basic EPS = Net Profit Attributable to Equity Shareholders / Weighted Avg Equity Shares',
    points: [
      'Preference dividend is deducted for cumulative preference shares even if not declared.',
      'Auditor Tenure (Listed/Specified Cos): Individual 1 term of 5 yrs; Audit Firm 2 terms of 5 consecutive yrs.',
      'Casual vacancy of auditor (other than resignation) filled by Board within 30 days.',
    ],
  },

  // INTERMEDIATE — PAPER 7 (Direct & Indirect Taxation)
  {
    id: 'int-p7-residential-status',
    level: 'Intermediate',
    paperCode: 'Paper 7',
    subjectName: 'Direct Taxation',
    category: 'Law & Tax',
    title: 'Individual Residential Status (Income Tax Sec 6)',
    formulaOrRule: 'Resident = ≥ 182 days in PY  OR  (≥ 60 days in PY + ≥ 365 days in 4 preceding PYs)',
    points: [
      'Exception (60 days becomes 182 days): Indian citizen leaving for employment/crew or Indian citizen/PIO visiting India (unless total Indian income > ₹15 lakh -> 120 days).',
      'ROR requires meeting BOTH additional conditions: Resident in ≥ 2 of 10 preceding PYs AND stay ≥ 730 days in 7 preceding PYs.',
      'Sec 80C max aggregate deduction cap (with 80CCC & 80CCD(1)) = ₹1,50,000 (Old Regime).',
    ],
  },
  {
    id: 'int-p7-gst-itc',
    level: 'Intermediate',
    paperCode: 'Paper 7',
    subjectName: 'Indirect Taxation',
    category: 'Law & Tax',
    title: 'GST Time of Supply & Blocked ITC (Sec 17(5))',
    formulaOrRule: 'TOS Goods (Sec 12) = Earlier of Date of Invoice or Last Date to Issue Invoice (Sec 31)',
    points: [
      'Taxable Goods Invoice must be issued before or at the time of removal (where movement involved).',
      'Blocked Credit u/s 17(5): Motor vehicles (≤ 13 persons incl. driver), food/beverages, club/health memberships, goods lost/stolen/destroyed/free samples.',
      'Composition Scheme (Sec 10): Turnover limit ₹1.5 Cr (₹75 Lakh for special category states); tax rate 1% (traders/manufacturers), 5% (restaurants).',
    ],
  },

  // INTERMEDIATE — PAPER 8 & 12 (Cost & Management Accounting)
  {
    id: 'int-p8-eoq-stock-levels',
    level: 'Intermediate',
    paperCode: 'Paper 8',
    subjectName: 'Cost Accounting',
    category: 'Formula',
    title: 'EOQ & Inventory Stock Control Levels',
    formulaOrRule: 'EOQ = √[(2 × A × O) / C]   |   Re-Order Level = Max Consumption × Max Lead Time',
    points: [
      'A = Annual demand (units), O = Ordering cost per order, C = Carrying cost per unit per annum.',
      'Minimum Level = Re-Order Level - (Normal Consumption × Normal Lead Time).',
      'Maximum Level = ROL + ROQ - (Min Consumption × Min Lead Time).',
    ],
  },
  {
    id: 'int-p12-marginal-costing',
    level: 'Intermediate',
    paperCode: 'Paper 12',
    subjectName: 'Management Accounting',
    category: 'Formula',
    title: 'Marginal Costing, Break-Even & Margin of Safety',
    formulaOrRule: 'P/V Ratio = (Contribution / Sales) × 100   |   BEP (₹) = Fixed Cost / (P/V Ratio)',
    points: [
      'Contribution = Sales - Variable Cost = Fixed Cost + Profit.',
      'BEP (Units) = Fixed Cost / Contribution per unit.',
      'Margin of Safety = Actual Sales - BEP Sales = Profit / (P/V Ratio).',
    ],
  },
  {
    id: 'int-p12-variances',
    level: 'Intermediate',
    paperCode: 'Paper 12',
    subjectName: 'Management Accounting',
    category: 'Formula',
    title: 'Material & Labour Standard Cost Variances',
    formulaOrRule: 'MCV = (SQ × SP) - (AQ × AP)  |  MPV = (SP - AP) × AQ  |  MUV = (SQ - AQ) × SP',
    points: [
      'SQ = Standard Quantity strictly for ACTUAL output produced.',
      'Labour Rate Variance (LRV) = (SR - AR) × AH paid.',
      'Labour Efficiency Variance (LEV) = (SH - AH worked) × SR; Idle Time Variance = Idle Hours × SR (always Adverse).',
    ],
  },

  // INTERMEDIATE — PAPER 9 & 11 (OM/SM & FM/BDA)
  {
    id: 'int-p9-om-sm-matrices',
    level: 'Intermediate',
    paperCode: 'Paper 9',
    subjectName: 'Operations & Strategic Management',
    category: 'Concept',
    title: 'BCG Matrix, Ansoff Matrix & PERT Expected Time',
    formulaOrRule: 'PERT Expected Time (te) = (to + 4tm + tp) / 6   |   Variance σ² = [(tp - to) / 6]²',
    points: [
      'BCG Portfolio: Stars (High Growth/High Share), Cash Cows (Low Growth/High Share), Question Marks, Dogs.',
      'Ansoff Growth Strategies: Market Penetration, Market Development, Product Development, Diversification.',
      'Porter Five Forces: Buyers, Suppliers, New Entrants, Substitutes, and Industry Rivalry.',
    ],
  },
  {
    id: 'int-p11-wacc-capm',
    level: 'Intermediate',
    paperCode: 'Paper 11',
    subjectName: 'Financial Management',
    category: 'Formula',
    title: 'Cost of Debt, Equity (CAPM) & WACC',
    formulaOrRule: 'Kd (Irredeemable) = [I(1 - t)] / NP   |   Ke (CAPM) = Rf + β(Rm - Rf)',
    points: [
      'Dividend Growth Model: Ke = (D1 / P0) + g.',
      'WACC (Ko) = (Ke × We) + (Kp × Wp) + (Kd × Wd) + (Kr × Wr).',
      'NPV = PV of Cash Inflows - Initial Investment; Accept project when NPV > 0 or IRR > Cost of Capital.',
    ],
  },
  {
    id: 'int-p11-leverages',
    level: 'Intermediate',
    paperCode: 'Paper 11',
    subjectName: 'Financial Management',
    category: 'Formula',
    title: 'Operating, Financial & Combined Leverage',
    formulaOrRule: 'DOL = Contribution / EBIT   |   DFL = EBIT / EBT   |   DCL = DOL × DFL = Contribution / EBT',
    points: [
      'Operating Leverage measures business risk arising from Fixed Operating Costs.',
      'Financial Leverage measures financial risk arising from Fixed Interest & Preference Dividend.',
      'If preference dividend (Dp) exists: DFL = EBIT / [EBIT - Interest - (Dp / (1 - t))].',
    ],
  },
];
