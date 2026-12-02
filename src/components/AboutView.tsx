import React, { useEffect, useState } from 'react';
import { Save, RotateCcw, ArrowRight, CheckCircle2, Info } from 'lucide-react';
import { ProjectMetadata } from '../types/finance';
import { DEFAULT_PROJECT_METADATA } from '../utils/storage';
import { BrandLogo } from './BrandLogo';

interface AboutViewProps {
  project: ProjectMetadata;
  onSaveProject: (project: ProjectMetadata) => void;
}

const AUTOMATION_STEPS = [
  'Load synthetic dataset',
  'Validate',
  'Auto-categorize by rules',
  'Summarize',
  'Compare with budget',
  'Flag anomalies',
  'Generate report',
];

const KEY_FEATURES = [
  'Automated row validation with read-only rejection reporting',
  'Configurable priority-ordered rules engine (contains, starts with, regex)',
  'Budget utilization tracking with Green, Amber, and Red status thresholds',
  'Duplicate transaction and statistical outlier (> mean + 2σ) detection',
  'Interactive dashboard charts (monthly trend, category share, budget vs actual, top merchants)',
  'Printable monthly report with multi-sheet Excel (.xlsx) and PDF export',
  'Automated financial reconciliation check across dataset, register, and summaries',
  'Built-in browser verification test suite',
];

export const AboutView: React.FC<AboutViewProps> = ({ project, onSaveProject }) => {
  const [draft, setDraft] = useState<ProjectMetadata>(project);
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    setDraft(project);
  }, [project]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveProject({
      projectId: draft.projectId.trim() || DEFAULT_PROJECT_METADATA.projectId,
      teamId: draft.teamId.trim() || DEFAULT_PROJECT_METADATA.teamId,
      company: draft.company.trim() || DEFAULT_PROJECT_METADATA.company,
      college: draft.college.trim() || DEFAULT_PROJECT_METADATA.college,
    });
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2500);
  };

  const handleReset = () => {
    setDraft(DEFAULT_PROJECT_METADATA);
    onSaveProject(DEFAULT_PROJECT_METADATA);
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="font-display font-bold text-2xl text-slate-900 dark:text-slate-50 tracking-tight">
          About Expense and Budget Tracker
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
          Project identity, system overview, and automated workflow architecture.
        </p>
      </div>

      {/* Identity Details Card */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
        <div className="flex items-center gap-4 pb-5 border-b border-slate-100 dark:border-slate-800">
          <BrandLogo size={46} className="shrink-0" />
          <div>
            <h2 className="font-display font-bold text-lg text-slate-900 dark:text-slate-50">
              Expense and Budget Tracker
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Automated client-side expense categorization, budgeting, and reporting system
            </p>
          </div>
        </div>

        <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-4 pt-5 text-sm">
          <div>
            <dt className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Project ID
            </dt>
            <dd className="font-mono text-slate-900 dark:text-slate-100 font-semibold mt-0.5">
              {project.projectId}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Team ID
            </dt>
            <dd className="font-mono text-slate-900 dark:text-slate-100 font-semibold mt-0.5">
              {project.teamId}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Company
            </dt>
            <dd className="text-slate-900 dark:text-slate-100 font-medium mt-0.5">
              {project.company}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-slate-500 dark:text-slate-400">
              College
            </dt>
            <dd className="text-slate-900 dark:text-slate-100 font-medium mt-0.5">
              {project.college}
            </dd>
          </div>
        </dl>
      </div>

      {/* Project Overview: Business Problem, Objectives, Automation Flow, Key Features, Note */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <h3 className="font-display font-semibold text-base text-slate-900 dark:text-slate-100">
              Business Problem
            </h3>
            <p className="text-sm text-slate-600 dark:text-slate-300 mt-1.5 leading-relaxed">
              Individuals and small teams struggle to categorize expenses and track spending against budgets.
            </p>
          </div>

          <div>
            <h3 className="font-display font-semibold text-base text-slate-900 dark:text-slate-100">
              Objectives
            </h3>
            <ul className="mt-1.5 space-y-1.5 text-sm text-slate-600 dark:text-slate-300 list-disc pl-5">
              <li>Automate expense categorization using defined rules.</li>
              <li>Compare actual spending with budget limits.</li>
              <li>Highlight unusual or uncategorized transactions.</li>
            </ul>
          </div>
        </div>

        <div className="pt-5 border-t border-slate-100 dark:border-slate-800">
          <h3 className="font-display font-semibold text-base text-slate-900 dark:text-slate-100 mb-3">
            How Automation Works
          </h3>
          <div className="flex flex-wrap items-center gap-2">
            {AUTOMATION_STEPS.map((step, idx) => (
              <React.Fragment key={step}>
                <div className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-xs font-medium text-slate-800 dark:text-slate-200">
                  {idx + 1}. {step}
                </div>
                {idx < AUTOMATION_STEPS.length - 1 && (
                  <ArrowRight className="w-3.5 h-3.5 text-slate-400 shrink-0" aria-hidden="true" />
                )}
              </React.Fragment>
            ))}
          </div>
        </div>

        <div className="pt-5 border-t border-slate-100 dark:border-slate-800">
          <h3 className="font-display font-semibold text-base text-slate-900 dark:text-slate-100 mb-3">
            Key Features
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {KEY_FEATURES.map((feature) => (
              <div
                key={feature}
                className="flex items-start gap-2 text-sm text-slate-600 dark:text-slate-300"
              >
                <CheckCircle2 className="w-4 h-4 text-teal-600 dark:text-teal-400 shrink-0 mt-0.5" />
                <span>{feature}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex items-start gap-2.5 text-sm text-slate-700 dark:text-slate-200">
          <Info className="w-4 h-4 text-teal-700 dark:text-teal-400 shrink-0 mt-0.5" />
          <p className="font-medium">
            Fully automated system. Transactions are loaded automatically from the built-in synthetic dataset, then validated, categorized by rules and reconciled. All data is synthetic.
          </p>
        </div>
      </div>

      {/* Customize Report & Cover Sheet Branding Form */}
      <form
        onSubmit={handleSubmit}
        className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4"
      >
        <div className="flex items-center justify-between">
          <h3 className="font-display font-semibold text-base text-slate-900 dark:text-slate-100">
            Customize Report &amp; Cover Sheet Branding
          </h3>
          {savedNotice && (
            <span className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
              Saved to localStorage
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label
              htmlFor="branding-project-id"
              className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1"
            >
              Project ID
            </label>
            <input
              id="branding-project-id"
              type="text"
              value={draft.projectId}
              onChange={(e) => setDraft({ ...draft, projectId: e.target.value })}
              className="w-full px-3 py-2 text-sm font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100"
            />
          </div>

          <div>
            <label
              htmlFor="branding-team-id"
              className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1"
            >
              Team ID
            </label>
            <input
              id="branding-team-id"
              type="text"
              value={draft.teamId}
              onChange={(e) => setDraft({ ...draft, teamId: e.target.value })}
              className="w-full px-3 py-2 text-sm font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100"
            />
          </div>

          <div>
            <label
              htmlFor="branding-company"
              className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1"
            >
              Company
            </label>
            <input
              id="branding-company"
              type="text"
              value={draft.company}
              onChange={(e) => setDraft({ ...draft, company: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100"
            />
          </div>

          <div>
            <label
              htmlFor="branding-college"
              className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1"
            >
              College
            </label>
            <input
              id="branding-college"
              type="text"
              value={draft.college}
              onChange={(e) => setDraft({ ...draft, college: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-2">
          <button
            type="submit"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-teal-700 hover:bg-teal-800 text-white text-sm font-medium transition-colors"
          >
            <Save className="w-4 h-4" />
            <span>Save Details</span>
          </button>
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 text-sm font-medium transition-colors"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Reset Defaults</span>
          </button>
        </div>
      </form>
    </div>
  );
};
