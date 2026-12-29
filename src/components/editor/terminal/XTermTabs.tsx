"use client";

import { Plus, X } from "lucide-react";

import { useTerminal } from "./TerminalContext";
import { useEditorTheme } from "../EditorTheme";

export default function XTermTabs() {
  const { tabs, activeTab, setActiveTab, createTab, closeTab } = useTerminal();
  const { darkMode } = useEditorTheme();

  return (
    <div
      className={`flex items-center border-b overflow-x-auto no-scrollbar ${
        darkMode
          ? "bg-[#0F1117] border-white/10"
          : "bg-gray-100 border-gray-300"
      }`}
    >
      {tabs.map((tab) => {
        const isActive = activeTab === tab.id;
        return (
          <div
            key={tab.id}
            role="tab"
            tabIndex={0}
            aria-selected={isActive}
            onClick={() => setActiveTab(tab.id)}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                setActiveTab(tab.id);
              }
            }}
            className={`flex items-center gap-2.5 px-4 py-2.5 text-xs font-semibold whitespace-nowrap cursor-pointer transition-colors shrink-0 border-r ${
              darkMode
                ? isActive
                  ? "bg-[#2A2D38] text-white border-white/10 border-b-2 border-b-cyan-400"
                  : "bg-[#1A1D26] text-slate-300 hover:text-white border-white/10"
                : isActive
                ? "bg-white text-gray-900 border-gray-300 border-b-2 border-b-blue-600"
                : "bg-gray-100 text-gray-600 hover:text-gray-900 border-gray-300"
            }`}
          >
            <span>{tab.name}</span>
            <button
              type="button"
              aria-label={`Close ${tab.name}`}
              onClick={(e) => {
                e.stopPropagation();
                closeTab(tab.id);
              }}
              className={`rounded p-0.5 transition-colors cursor-pointer ${
                darkMode
                  ? "text-slate-400 hover:text-white hover:bg-white/10"
                  : "text-gray-500 hover:text-gray-900 hover:bg-gray-200"
              }`}
            >
              <X size={13} aria-hidden="true" />
            </button>
          </div>
        );
      })}

      <button
        type="button"
        onClick={createTab}
        aria-label="New terminal tab"
        className={`px-3.5 py-2.5 flex items-center justify-center transition-colors cursor-pointer shrink-0 ${
          darkMode
            ? "text-slate-300 hover:text-white hover:bg-white/10"
            : "text-gray-600 hover:text-gray-900 hover:bg-gray-200"
        }`}
      >
        <Plus size={14} aria-hidden="true" />
      </button>
    </div>
  );
}
