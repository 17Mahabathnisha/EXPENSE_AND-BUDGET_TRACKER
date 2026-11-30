import React, { useRef, useState } from 'react';
import {
  Plus,
  ArrowUp,
  ArrowDown,
  Trash2,
  Edit3,
  Play,
  Download,
  Upload,
  Check,
  X,
} from 'lucide-react';
import {
  CORE_CATEGORIES,
  CategorizationRule,
  RuleMatchType,
} from '../types/finance';
import { sortRulesByPriority, validateRulesJson } from '../utils/categorization';

interface RulesViewProps {
  rules: CategorizationRule[];
  knownCategories: string[];
  uncategorizedCount: number;
  onChangeRules: (rules: CategorizationRule[]) => void;
  onApplyRules: (onlyUncategorized: boolean) => number;
}

export const RulesView: React.FC<RulesViewProps> = ({
  rules,
  knownCategories,
  uncategorizedCount,
  onChangeRules,
  onApplyRules,
}) => {
  const orderedRules = sortRulesByPriority(rules);
  const categories = Array.from(new Set([...CORE_CATEGORIES, ...knownCategories]));

  const [pattern, setPattern] = useState('');
  const [matchType, setMatchType] = useState<RuleMatchType>('contains');
  const [category, setCategory] = useState<string>(categories[0] || 'Groceries');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState<CategorizationRule | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const jsonInputRef = useRef<HTMLInputElement | null>(null);

  const handleAddRule = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!pattern.trim()) {
      setError('Pattern cannot be empty.');
      return;
    }
    if (matchType === 'regex') {
      try {
        new RegExp(pattern.trim(), 'i');
      } catch {
        setError('Invalid regular expression syntax.');
        return;
      }
    }
    const maxPriority = orderedRules.reduce((m, r) => Math.max(m, r.priority), 0);
    const newRule: CategorizationRule = {
      id: `rule-${Date.now()}`,
      pattern: pattern.trim(),
      matchType,
      category,
      priority: maxPriority + 1,
      enabled: true,
    };
    onChangeRules([...orderedRules, newRule]);
    setPattern('');
    setFeedback(`Added rule "${newRule.pattern}" -> ${newRule.category}.`);
  };

  const movePriority = (index: number, direction: -1 | 1) => {
    const targetIdx = index + direction;
    if (targetIdx < 0 || targetIdx >= orderedRules.length) return;
    const copy = [...orderedRules];
    const temp = copy[index];
    copy[index] = copy[targetIdx];
    copy[targetIdx] = temp;
    const reindexed = copy.map((r, idx) => ({ ...r, priority: idx + 1 }));
    onChangeRules(reindexed);
  };

  const toggleEnabled = (id: string) => {
    onChangeRules(
      orderedRules.map((r) => (r.id === id ? { ...r, enabled: !r.enabled } : r))
    );
  };

  const deleteRule = (id: string) => {
    const remaining = orderedRules
      .filter((r) => r.id !== id)
      .map((r, idx) => ({ ...r, priority: idx + 1 }));
    onChangeRules(remaining);
  };

  const saveEdit = () => {
    if (!editDraft || !editDraft.pattern.trim()) return;
    if (editDraft.matchType === 'regex') {
      try {
        new RegExp(editDraft.pattern.trim(), 'i');
      } catch {
        setError('Invalid regular expression in edited rule.');
        return;
      }
    }
    setError(null);
    onChangeRules(
      orderedRules.map((r) => (r.id === editDraft.id ? editDraft : r))
    );
    setEditingId(null);
    setEditDraft(null);
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(orderedRules, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'categorization_rules.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportJson = async (file: File) => {
    setError(null);
    setFeedback(null);
    const text = await file.text();
    const res = validateRulesJson(text);
    if (!res.valid || !res.rules) {
      setError(res.error || 'Failed to import rules JSON.');
      return;
    }
    onChangeRules(res.rules);
    setFeedback(`Imported ${res.rules.length} rules from "${file.name}".`);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display font-bold text-2xl text-slate-900 dark:text-slate-50 tracking-tight">
            Categorization Rules
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Priority-ordered matching rules ({uncategorizedCount} uncategorized rows in register).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              const count = onApplyRules(true);
              setFeedback(`Auto-categorized ${count} uncategorized transaction(s).`);
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-teal-700 hover:bg-teal-800 text-white text-sm font-medium transition-colors whitespace-nowrap"
          >
            <Play className="w-3.5 h-3.5" />
            <span>Apply to Uncategorized</span>
          </button>

          <button
            type="button"
            onClick={() => {
              const count = onApplyRules(false);
              setFeedback(`Re-applied rules across all register transactions (${count} updated).`);
            }}
            className="px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 text-sm font-medium transition-colors whitespace-nowrap"
          >
            Re-apply All Rules
          </button>

          <button
            type="button"
            onClick={handleExportJson}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 text-sm font-medium transition-colors whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export JSON</span>
          </button>

          <input
            ref={jsonInputRef}
            type="file"
            accept=".json,application/json"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) handleImportJson(f);
              e.target.value = '';
            }}
          />
          <button
            type="button"
            onClick={() => jsonInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 text-sm font-medium transition-colors whitespace-nowrap"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Import JSON</span>
          </button>
        </div>
      </div>

      {feedback && (
        <div className="text-sm text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 rounded-lg px-4 py-2.5">
          {feedback}
        </div>
      )}
      {error && (
        <div className="text-sm text-red-700 dark:text-red-400 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 rounded-lg px-4 py-2.5">
          {error}
        </div>
      )}

      {/* Add Rule Form */}
      <form
        onSubmit={handleAddRule}
        className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end"
      >
        <div className="lg:col-span-2">
          <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
            Pattern (matches Description or Merchant)
          </label>
          <input
            type="text"
            value={pattern}
            onChange={(e) => setPattern(e.target.value)}
            placeholder="e.g. Starbucks|Blue Tokai"
            className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
            Match Type
          </label>
          <select
            value={matchType}
            onChange={(e) => setMatchType(e.target.value as RuleMatchType)}
            className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100"
          >
            <option value="contains">Contains</option>
            <option value="startsWith">Starts With</option>
            <option value="regex">Regex (Case-Insensitive)</option>
          </select>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
            Target Category
          </label>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100"
          >
            {categories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>

        <button
          type="submit"
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-teal-700 hover:bg-teal-800 text-white text-sm font-medium transition-colors"
        >
          <Plus className="w-4 h-4" />
          <span>Add Rule</span>
        </button>
      </form>

      {/* Rules Table */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 text-xs font-medium text-slate-600 dark:text-slate-300">
                <th className="py-3 px-4 w-24">Priority</th>
                <th className="py-3 px-3">Match Type</th>
                <th className="py-3 px-3">Pattern</th>
                <th className="py-3 px-3">Category</th>
                <th className="py-3 px-3">State</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {orderedRules.map((rule, idx) => {
                const isEditing = editingId === rule.id && editDraft;
                return (
                  <tr key={rule.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30">
                    <td className="py-2.5 px-4 font-mono text-xs tabular-nums">
                      <div className="inline-flex items-center gap-1.5">
                        <span className="w-5 text-slate-700 dark:text-slate-200 font-semibold">
                          #{rule.priority}
                        </span>
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => movePriority(idx, -1)}
                          aria-label="Move rule up"
                          className="p-1 rounded border border-slate-200 dark:border-slate-700 disabled:opacity-30 hover:bg-slate-100 dark:hover:bg-slate-800"
                        >
                          <ArrowUp className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === orderedRules.length - 1}
                          onClick={() => movePriority(idx, 1)}
                          aria-label="Move rule down"
                          className="p-1 rounded border border-slate-200 dark:border-slate-700 disabled:opacity-30 hover:bg-slate-100 dark:hover:bg-slate-800"
                        >
                          <ArrowDown className="w-3 h-3" />
                        </button>
                      </div>
                    </td>

                    <td className="py-2.5 px-3 text-xs">
                      {isEditing ? (
                        <select
                          value={editDraft.matchType}
                          onChange={(e) =>
                            setEditDraft({
                              ...editDraft,
                              matchType: e.target.value as RuleMatchType,
                            })
                          }
                          className="px-2 py-1 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
                        >
                          <option value="contains">Contains</option>
                          <option value="startsWith">Starts With</option>
                          <option value="regex">Regex</option>
                        </select>
                      ) : (
                        <span className="font-mono text-slate-600 dark:text-slate-300">
                          {rule.matchType}
                        </span>
                      )}
                    </td>

                    <td className="py-2.5 px-3 font-mono text-xs text-slate-900 dark:text-slate-100">
                      {isEditing ? (
                        <input
                          type="text"
                          value={editDraft.pattern}
                          onChange={(e) =>
                            setEditDraft({ ...editDraft, pattern: e.target.value })
                          }
                          className="w-full px-2 py-1 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono text-xs"
                        />
                      ) : (
                        rule.pattern
                      )}
                    </td>

                    <td className="py-2.5 px-3 text-sm font-medium text-slate-800 dark:text-slate-200">
                      {isEditing ? (
                        <select
                          value={editDraft.category}
                          onChange={(e) =>
                            setEditDraft({ ...editDraft, category: e.target.value })
                          }
                          className="px-2 py-1 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
                        >
                          {categories.map((c) => (
                            <option key={c} value={c}>
                              {c}
                            </option>
                          ))}
                        </select>
                      ) : (
                        rule.category
                      )}
                    </td>

                    <td className="py-2.5 px-3">
                      <button
                        type="button"
                        onClick={() => toggleEnabled(rule.id)}
                        className={`text-xs font-medium ${
                          rule.enabled
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : 'text-slate-400 dark:text-slate-500'
                        }`}
                      >
                        {rule.enabled ? 'Enabled' : 'Disabled'}
                      </button>
                    </td>

                    <td className="py-2.5 px-4 text-right whitespace-nowrap">
                      {isEditing ? (
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={saveEdit}
                            className="p-1.5 rounded bg-teal-700 text-white"
                            aria-label="Save rule"
                          >
                            <Check className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingId(null);
                              setEditDraft(null);
                            }}
                            className="p-1.5 rounded border border-slate-200 dark:border-slate-700"
                            aria-label="Cancel edit"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ) : (
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingId(rule.id);
                              setEditDraft({ ...rule });
                            }}
                            className="p-1.5 rounded text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
                            aria-label="Edit rule"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteRule(rule.id)}
                            className="p-1.5 rounded text-slate-500 hover:text-red-600 dark:text-slate-400 dark:hover:text-red-400"
                            aria-label="Delete rule"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
