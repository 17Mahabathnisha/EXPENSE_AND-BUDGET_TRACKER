# Expense and Budget Tracker

**Project ID:** DIT-P12 | **Team ID:** T12
**Company:** Define InfoTech Pvt Ltd
**College:** Kalaignar Karunanidhi Government Arts College for Women (Autonomous)
**Live Demo:** (add link after deployment)

A fully automated, browser-based expense processing system. Transactions are imported from
CSV/XLSX files, validated, categorized by configurable rules, compared with budgets, and
reported. There is no manual transaction entry. All data is synthetic.

## Business Problem
Individuals and small teams struggle to categorize expenses and track spending against budgets.

## Objectives
- Automate expense categorization using defined rules.
- Compare actual spending with budget limits.
- Highlight unusual or uncategorized transactions.

## Automation Pipeline
Import -> Validate -> Auto-categorize by rules -> Summarize -> Compare with budget ->
Flag anomalies -> Generate report -> Reconcile

## Features
- CSV/XLSX import and synthetic sample data generator
- Validation of date, amount and category with a read-only Validation Report
- Configurable rules engine (contains / starts with / regex) with priority and JSON import/export
- Read-only Expense Register with search, sort and filters
- Summaries by category and period, plus pivot table
- Budget utilization with Green (<80%), Amber (80-100%), Red (>100%) status
- Flags for overspending, uncategorized entries, duplicates and outliers (mean + 2 SD)
- Dashboard with KPI cards and charts
- Monthly report with Excel export and Print/PDF
- Reconciliation checks (Imported = Valid + Rejected; Category Summary = Register total)
- Built-in automated test page

## Tech Stack
React, TypeScript, Tailwind CSS, Recharts, SheetJS (xlsx), localStorage. No backend.

## Run Locally
```bash
git clone https://github.com/17Mahabathnisha/EXPENSE_AND_BUDGET_TRACKER.git
cd EXPENSE_AND_BUDGET_TRACKER
npm install
npm run dev
```
Open the URL shown in the terminal, then click **Load Synthetic Sample Data** on the Import page.

## Test Cases
Open the **Tests** page in the app. It covers date validation, negative amount rejection, rule
priority, uncategorized detection, budget breach (105% = Red), outlier detection,
reconciliation totals and the automated-only pipeline.

## Success Criteria
- Totals reconcile with input transactions.
- Configured budget breaches are identified correctly.
- Synthetic financial data only.

© 2026 Define InfoTech Pvt Ltd
